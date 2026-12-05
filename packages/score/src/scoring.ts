import type { ScoreConfig } from "./config";
import { clamp, lerpRatio } from "./geometry";
import type { ConcentrationLevel, Penalties, Signals } from "./types";

/**
 * Règles pondérées simples : on part de 100 et on retire des points selon les signaux.
 */
export function computePenalties(s: Signals, cfg: ScoreConfig, recentYawns: number): Penalties {
  const w = cfg.weights;
  const p: Penalties = {
    faceAbsent: 0,
    eyesClosed: 0,
    drowsy: 0,
    headPose: 0,
    gaze: 0,
    yawn: 0,
    blinkRate: 0,
  };

  if (!s.faceDetected) {
    p.faceAbsent = s.faceAbsentFor * 1000 >= cfg.faceAbsentGraceMs ? w.faceAbsent : 0;
    return p;
  }

  if (s.eyesClosed) {
    p.eyesClosed = w.eyesClosed;
  } else if (s.ear !== null) {
    // Yeux mi-clos : plus l'EAR approche du seuil de fermeture, plus la pénalité augmente.
    p.drowsy = w.drowsy * (1 - lerpRatio(s.ear, cfg.earClosed, cfg.earDrowsy));
    if (s.ear >= cfg.earDrowsy) p.drowsy = 0;
  }

  if (s.headPose) {
    const yaw = lerpRatio(Math.abs(s.headPose.yaw), cfg.yawSoft, cfg.yawHard);
    const pitch = lerpRatio(Math.abs(s.headPose.pitch), cfg.pitchSoft, cfg.pitchHard);
    p.headPose = w.headPose * Math.max(yaw, pitch);
  }

  // Le regard n'est pertinent que si les yeux sont ouverts.
  if (s.gaze && !s.eyesClosed) {
    const off = Math.max(Math.abs(s.gaze.x), Math.abs(s.gaze.y));
    p.gaze = w.gaze * lerpRatio(off, cfg.gazeSoft, cfg.gazeHard);
  }

  p.yawn = (s.yawning ? w.yawn : 0) + Math.min(recentYawns, 3) * (w.recentYawn / 3);

  if (s.blinkRate > cfg.blinkRateHigh) {
    p.blinkRate = w.blinkRate * lerpRatio(s.blinkRate, cfg.blinkRateHigh, cfg.blinkRateHigh * 2);
  }

  return p;
}

export function scoreFromPenalties(p: Penalties): number {
  const total =
    p.faceAbsent + p.eyesClosed + p.drowsy + p.headPose + p.gaze + p.yawn + p.blinkRate;
  return clamp(100 - total, 0, 100);
}

/** Lissage exponentiel dépendant du temps écoulé (robuste aux variations de FPS). */
export function smooth(previous: number, next: number, dtMs: number, tauMs: number): number {
  if (dtMs <= 0) return previous;
  const alpha = 1 - Math.exp(-dtMs / tauMs);
  return previous + alpha * (next - previous);
}

export function levelFor(score: number, faceDetected: boolean, cfg: ScoreConfig): ConcentrationLevel {
  if (!faceDetected) return "absent";
  if (score >= cfg.focusedThreshold) return "focused";
  if (score < cfg.distractedThreshold) return "distracted";
  return "neutral";
}
