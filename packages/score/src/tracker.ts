import { resolveConfig, type ScoreConfig } from "./config";
import { computePenalties, levelFor, scoreFromPenalties, smooth } from "./scoring";
import { averageEAR, estimateHeadPose, gazeDirection, headPoseFromMatrix, mouthAspectRatio } from "./signals";
import type {
  AlertReason,
  ConcentrationState,
  FrameInput,
  HeadPose,
  SessionSummary,
  Signals,
  TimelinePoint,
} from "./types";

/**
 * Suit une session image par image : détecte clignements, bâillements,
 * regard détourné, absence, et calcule un score de concentration lissé.
 */
export class ConcentrationTracker {
  readonly config: ScoreConfig;

  private startTs: number | null = null;
  private lastTs: number | null = null;
  private smoothed = 100;

  // Yeux / clignements
  private eyesClosedSince: number | null = null;
  private blinkTimes: number[] = [];
  private blinkCount = 0;

  // Bouche / bâillements
  private mouthOpenSince: number | null = null;
  private yawnCounted = false;
  private yawnTimes: number[] = [];

  // Absence
  private faceAbsentSince: number | null = null;

  // Alerte
  private problemSince: number | null = null;
  private problemReason: AlertReason | null = null;
  private alertActive = false;
  private alertSince: number | null = null;

  // Statistiques de session
  private stats = {
    weightedScore: 0,
    totalMs: 0,
    focusedMs: 0,
    minScore: 100,
    maxScore: 0,
    faceAbsentMs: 0,
    lookingAwayMs: 0,
    eyesClosedMs: 0,
    distractionCount: 0,
  };
  private timeline: TimelinePoint[] = [];
  private nextTimelineTs = 0;
  private startedAt: Date | null = null;

  constructor(config?: Partial<ScoreConfig>) {
    this.config = resolveConfig(config);
  }

  reset(): void {
    Object.assign(this, new ConcentrationTracker(this.config));
  }

  update(frame: FrameInput): ConcentrationState {
    const cfg = this.config;
    const ts = frame.timestamp;
    if (this.startTs === null) {
      this.startTs = ts;
      this.nextTimelineTs = ts;
      this.startedAt = new Date();
    }
    const dt = this.lastTs === null ? 0 : Math.max(0, ts - this.lastTs);
    this.lastTs = ts;

    const landmarks = frame.landmarks && frame.landmarks.length >= 468 ? frame.landmarks : null;
    const aspect = frame.aspectRatio ?? 4 / 3;

    let ear: number | null = null;
    let mar: number | null = null;
    let headPose: HeadPose | null = null;
    let gaze = null as Signals["gaze"];

    if (landmarks) {
      this.faceAbsentSince = null;
      ear = averageEAR(landmarks, aspect);
      mar = mouthAspectRatio(landmarks, aspect);
      headPose =
        frame.transformationMatrix && frame.transformationMatrix.length >= 16
          ? headPoseFromMatrix(frame.transformationMatrix)
          : estimateHeadPose(landmarks, aspect);
      gaze = gazeDirection(landmarks);
    } else if (this.faceAbsentSince === null) {
      this.faceAbsentSince = ts;
    }

    // --- Clignements et yeux fermés ---
    let eyesClosedFor = 0;
    if (ear !== null && ear < cfg.earClosed) {
      if (this.eyesClosedSince === null) this.eyesClosedSince = ts;
      eyesClosedFor = ts - this.eyesClosedSince;
    } else if (ear !== null && this.eyesClosedSince !== null) {
      const closedMs = ts - this.eyesClosedSince;
      if (closedMs > 0 && closedMs <= cfg.blinkMaxMs) {
        this.blinkTimes.push(ts);
        this.blinkCount += 1;
      }
      this.eyesClosedSince = null;
    }
    this.blinkTimes = this.blinkTimes.filter((t) => ts - t <= cfg.blinkWindowMs);
    const elapsed = ts - this.startTs;
    const windowMs = Math.min(cfg.blinkWindowMs, Math.max(elapsed, 10_000));
    const blinkRate = (this.blinkTimes.length * 60_000) / windowMs;
    const eyesClosed = eyesClosedFor >= cfg.eyesClosedMs;

    // --- Bâillements ---
    let yawning = false;
    if (mar !== null && mar > cfg.marYawn) {
      if (this.mouthOpenSince === null) this.mouthOpenSince = ts;
      if (ts - this.mouthOpenSince >= cfg.yawnMinMs) {
        yawning = true;
        if (!this.yawnCounted) {
          this.yawnCounted = true;
          this.yawnTimes.push(ts);
        }
      }
    } else if (mar !== null) {
      this.mouthOpenSince = null;
      this.yawnCounted = false;
    }
    const recentYawns = this.yawnTimes.filter((t) => ts - t <= cfg.yawnMemoryMs).length;

    // --- Orientation / regard ---
    const lookingAway =
      headPose !== null &&
      (Math.abs(headPose.yaw) > cfg.yawSoft + (cfg.yawHard - cfg.yawSoft) / 2 ||
        Math.abs(headPose.pitch) > cfg.pitchSoft + (cfg.pitchHard - cfg.pitchSoft) / 2);
    const gazeAway =
      gaze !== null && !eyesClosed && Math.max(Math.abs(gaze.x), Math.abs(gaze.y)) > cfg.gazeHard;

    const faceAbsentFor = this.faceAbsentSince === null ? 0 : ts - this.faceAbsentSince;

    const signals: Signals = {
      faceDetected: landmarks !== null,
      ear,
      mar,
      headPose,
      gaze,
      eyesClosed,
      eyesClosedFor: eyesClosedFor / 1000,
      yawning,
      lookingAway,
      gazeAway,
      blinkRate,
      blinkCount: this.blinkCount,
      yawnCount: this.yawnTimes.length,
      faceAbsentFor: faceAbsentFor / 1000,
    };

    // --- Score ---
    const penalties = computePenalties(signals, cfg, recentYawns);
    const rawScore = scoreFromPenalties(penalties);
    this.smoothed = dt === 0 && elapsed === 0 ? rawScore : smooth(this.smoothed, rawScore, dt, cfg.smoothingTauMs);
    const score = Math.round(this.smoothed * 10) / 10;
    // Une brève perte du visage (< délai de grâce) n'affiche pas "absent".
    const level = levelFor(score, signals.faceDetected || faceAbsentFor < cfg.faceAbsentGraceMs, cfg);

    // --- Alerte de distraction ---
    const reason = this.currentProblem(signals, score);
    if (reason) {
      if (this.problemSince === null || this.problemReason !== reason) {
        // Garder le début du problème si l'on passe d'une raison à l'autre.
        this.problemSince ??= ts;
        this.problemReason = reason;
      }
      if (!this.alertActive && ts - this.problemSince >= cfg.alertDelayMs) {
        this.alertActive = true;
        this.alertSince = ts;
        this.stats.distractionCount += 1;
      }
    } else {
      this.problemSince = null;
      this.problemReason = null;
      this.alertActive = false;
      this.alertSince = null;
    }

    // --- Statistiques ---
    if (dt > 0) {
      const s = this.stats;
      s.totalMs += dt;
      s.weightedScore += score * dt;
      if (score >= cfg.focusedThreshold) s.focusedMs += dt;
      if (!signals.faceDetected) s.faceAbsentMs += dt;
      if (lookingAway) s.lookingAwayMs += dt;
      if (eyesClosed) s.eyesClosedMs += dt;
    }
    this.stats.minScore = Math.min(this.stats.minScore, score);
    this.stats.maxScore = Math.max(this.stats.maxScore, score);
    while (ts >= this.nextTimelineTs) {
      this.timeline.push({ t: Math.round((this.nextTimelineTs - this.startTs) / 1000), score: Math.round(score) });
      this.nextTimelineTs += cfg.timelineStepMs;
    }

    return {
      timestamp: ts,
      score,
      rawScore,
      level,
      signals,
      penalties,
      alert: {
        active: this.alertActive,
        reason: this.alertActive ? this.problemReason : null,
        since: this.alertSince,
      },
    };
  }

  private currentProblem(s: Signals, score: number): AlertReason | null {
    if (!s.faceDetected) return "face_absent";
    if (s.eyesClosed) return "eyes_closed";
    if (s.lookingAway || s.gazeAway) return "looking_away";
    if (s.yawning) return "yawning";
    if (score < this.config.distractedThreshold) return "low_score";
    return null;
  }

  /** Résumé de la session, prêt à être envoyé à l'API. */
  summary(endedAt: Date = new Date()): SessionSummary {
    const s = this.stats;
    const totalSec = s.totalMs / 1000;
    const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;
    const started = this.startedAt ?? endedAt;
    return {
      startedAt: started.toISOString(),
      endedAt: endedAt.toISOString(),
      durationSec: round(totalSec),
      averageScore: s.totalMs > 0 ? round(s.weightedScore / s.totalMs) : 0,
      minScore: s.totalMs > 0 ? round(s.minScore) : 0,
      maxScore: s.totalMs > 0 ? round(s.maxScore) : 0,
      focusedRatio: s.totalMs > 0 ? round(s.focusedMs / s.totalMs, 3) : 0,
      blinkCount: this.blinkCount,
      averageBlinkRate: totalSec > 0 ? round((this.blinkCount * 60) / totalSec) : 0,
      yawnCount: this.yawnTimes.length,
      distractionCount: s.distractionCount,
      faceAbsentSec: round(s.faceAbsentMs / 1000),
      lookingAwaySec: round(s.lookingAwayMs / 1000),
      eyesClosedSec: round(s.eyesClosedMs / 1000),
      timeline: this.timeline.slice(0, 2000),
    };
  }
}
