"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConcentrationTracker, type ConcentrationState, type SessionSummary } from "@detecteur/score";
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { loadFaceLandmarker } from "@/lib/faceLandmarker";
import { sendSession } from "@/lib/api";
import { formatDuration } from "@/lib/labels";
import { ScoreGauge } from "./ScoreGauge";
import { SignalCard, type SignalStatus } from "./SignalCard";
import { AlertBanner } from "./AlertBanner";
import { SessionSummaryCard, type ApiStatus } from "./SessionSummaryCard";

type Phase = "idle" | "loading" | "running" | "error";

/** Fréquence de mise à jour de l'interface (le calcul tourne à chaque image). */
const UI_INTERVAL_MS = 100;

export function Detector() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const trackerRef = useRef<ConcentrationTracker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const overlayRef = useRef(true);
  const fpsRef = useRef({ frames: 0, since: 0, value: 0 });

  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<ConcentrationState | null>(null);
  const [overlay, setOverlay] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [fps, setFps] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [api, setApi] = useState<ApiStatus>({ state: "sending" });
  const startRef = useRef(0);

  useEffect(() => {
    overlayRef.current = overlay;
    if (!overlay) {
      const c = canvasRef.current;
      c?.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    }
  }, [overlay]);

  const drawOverlay = useCallback((landmarks: NormalizedLandmark[] | undefined, alert: boolean) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!landmarks || !overlayRef.current) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = alert ? "rgba(251,113,133,0.75)" : "rgba(56,189,248,0.7)";
    for (let i = 0; i < landmarks.length; i += 2) {
      const p = landmarks[i]!;
      ctx.fillRect(p.x * w - 1, p.y * h - 1, 2, 2);
    }
    // Iris
    ctx.fillStyle = "rgba(167,139,250,0.95)";
    for (const i of [468, 473]) {
      const p = landmarks[i];
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }, []);

  const loop = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    const tracker = trackerRef.current;
    if (!video || !landmarker || !tracker) return;

    if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      const now = performance.now();
      const result = landmarker.detectForVideo(video, now);
      const landmarks = result.faceLandmarks[0];
      const matrix = result.facialTransformationMatrixes?.[0]?.data;
      const next = tracker.update({
        timestamp: now,
        landmarks: landmarks ?? null,
        transformationMatrix: matrix ?? null,
        aspectRatio: video.videoWidth / Math.max(1, video.videoHeight),
      });
      drawOverlay(landmarks, next.alert.active);

      const f = fpsRef.current;
      f.frames += 1;
      if (now - f.since >= 1000) {
        f.value = (f.frames * 1000) / (now - f.since);
        f.frames = 0;
        f.since = now;
      }
      if (now - lastUiRef.current >= UI_INTERVAL_MS) {
        lastUiRef.current = now;
        setState(next);
        setElapsed((now - startRef.current) / 1000);
        setFps(Math.round(f.value));
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [drawOverlay]);

  const stopStream = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stopStream, [stopStream]);

  const start = useCallback(async () => {
    setError(null);
    setSummary(null);
    setState(null);
    setPhase("loading");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Votre navigateur ne permet pas l'accès à la caméra (HTTPS requis).");
      }
      const [stream, landmarker] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: false,
        }),
        loadFaceLandmarker(),
      ]);
      streamRef.current = stream;
      landmarkerRef.current = landmarker;
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play();
      trackerRef.current = new ConcentrationTracker();
      startRef.current = performance.now();
      fpsRef.current = { frames: 0, since: performance.now(), value: 0 };
      lastVideoTimeRef.current = -1;
      setPhase("running");
      rafRef.current = requestAnimationFrame(loop);
    } catch (e) {
      stopStream();
      const err = e as Error & { name?: string };
      setError(
        err.name === "NotAllowedError"
          ? "Accès à la caméra refusé. Autorisez la caméra dans votre navigateur puis réessayez."
          : err.name === "NotFoundError"
            ? "Aucune caméra trouvée sur cet appareil."
            : `Impossible de démarrer : ${err.message}`,
      );
      setPhase("error");
    }
  }, [loop, stopStream]);

  const stop = useCallback(async () => {
    const tracker = trackerRef.current;
    stopStream();
    canvasRef.current?.getContext("2d")?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    setPhase("idle");
    if (!tracker) return;
    const s = tracker.summary();
    trackerRef.current = null;
    setSummary(s);
    setApi({ state: "sending" });
    try {
      const res = await sendSession(s);
      setApi({ state: "sent", id: res.id, feedback: res.feedback });
    } catch (e) {
      setApi({ state: "error", message: (e as Error).message });
    }
  }, [stopStream]);

  const running = phase === "running";
  // Les indicateurs ne s'affichent que pendant une session.
  const sig = running ? state?.signals : undefined;

  const status = (cond: { bad?: boolean; warn?: boolean }): SignalStatus =>
    !running || !sig ? "idle" : cond.bad ? "bad" : cond.warn ? "warn" : "ok";

  const yaw = sig?.headPose?.yaw ?? 0;
  const pitch = sig?.headPose?.pitch ?? 0;
  const gazeOff = sig?.gaze ? Math.max(Math.abs(sig.gaze.x), Math.abs(sig.gaze.y)) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Vidéo */}
        <section className="glass relative overflow-hidden rounded-3xl">
          <div className="relative aspect-video w-full bg-ink-900">
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
            />
            <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover" />

            <AnimatePresence>
              {!running && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center"
                >
                  <motion.div
                    className="flex h-20 w-20 items-center justify-center rounded-full border border-sky-400/30 bg-sky-400/10"
                    animate={phase === "loading" ? { rotate: 360 } : { scale: [1, 1.06, 1] }}
                    transition={phase === "loading" ? { repeat: Infinity, duration: 1.2, ease: "linear" } : { repeat: Infinity, duration: 2.4 }}
                  >
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#7dd3fc" strokeWidth="1.6" aria-hidden>
                      {phase === "loading" ? (
                        <path d="M12 3a9 9 0 1 0 9 9" strokeLinecap="round" />
                      ) : (
                        <>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                          <circle cx="12" cy="12" r="3" />
                        </>
                      )}
                    </svg>
                  </motion.div>
                  <div className="max-w-sm text-sm text-slate-400">
                    {phase === "loading"
                      ? "Chargement du modèle et de la caméra…"
                      : "Démarrez une session pour analyser votre concentration en direct."}
                  </div>
                  {error && <div className="max-w-md rounded-xl bg-rose-500/10 px-4 py-2 text-sm text-rose-300">{error}</div>}
                </motion.div>
              )}
            </AnimatePresence>

            {running && (
              <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs backdrop-blur">
                <motion.span
                  className="h-2 w-2 rounded-full bg-rose-500"
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ repeat: Infinity, duration: 1.4 }}
                />
                EN DIRECT · {formatDuration(elapsed)} · {fps} img/s
              </div>
            )}
            <div className="absolute inset-x-3 top-14 sm:inset-x-auto sm:right-3 sm:top-3 sm:w-80">
              <AlertBanner reason={running ? (state?.alert.reason ?? null) : null} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              {!running ? (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={start}
                  disabled={phase === "loading"}
                  className="rounded-full bg-gradient-to-r from-sky-400 to-violet-400 px-6 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-sky-500/20 disabled:opacity-60"
                >
                  {phase === "loading" ? "Démarrage…" : "Démarrer la caméra"}
                </motion.button>
              ) : (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={stop}
                  className="rounded-full bg-rose-500/90 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/20"
                >
                  Arrêter la session
                </motion.button>
              )}
            </div>
            <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-slate-400">
              <span>Points du visage</span>
              <button
                type="button"
                role="switch"
                aria-checked={overlay}
                onClick={() => setOverlay((v) => !v)}
                className={`relative h-6 w-11 rounded-full transition ${overlay ? "bg-sky-500/80" : "bg-white/10"}`}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="absolute top-1 h-4 w-4 rounded-full bg-white"
                  style={{ left: overlay ? 24 : 4 }}
                />
              </button>
            </label>
          </div>
        </section>

        {/* Score */}
        <section className="glass flex flex-col items-center justify-center gap-4 rounded-3xl p-6">
          <h2 className="text-sm font-medium uppercase tracking-[0.2em] text-slate-400">Score de concentration</h2>
          <ScoreGauge score={state?.score ?? 0} level={state?.level ?? null} active={running && !!state} />
          <p className="text-center text-xs text-slate-500">
            Score lissé sur ~1,5 s. Une alerte apparaît si la distraction dure plus de 3 s.
          </p>
        </section>
      </div>

      {/* Indicateurs */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <SignalCard
          label="Visage"
          value={!running || !sig ? "—" : sig.faceDetected ? "Détecté" : "Absent"}
          detail={sig && !sig.faceDetected ? `depuis ${sig.faceAbsentFor.toFixed(1)} s` : "présence devant l'écran"}
          status={status({ bad: sig ? !sig.faceDetected : false })}
        />
        <SignalCard
          label="Yeux (EAR)"
          value={sig?.ear != null ? sig.ear.toFixed(2) : "—"}
          detail={sig?.eyesClosed ? `fermés ${sig.eyesClosedFor.toFixed(1)} s` : "ouverture des yeux"}
          status={status({ bad: sig?.eyesClosed, warn: sig?.ear != null && sig.ear < 0.23 })}
          progress={sig?.ear != null ? sig.ear / 0.4 : undefined}
        />
        <SignalCard
          label="Clignements"
          value={sig ? `${Math.round(sig.blinkRate)} /min` : "—"}
          detail={sig ? `${sig.blinkCount} au total` : "rythme de clignement"}
          status={status({ warn: sig ? sig.blinkRate > 25 : false })}
        />
        <SignalCard
          label="Bouche (MAR)"
          value={sig?.mar != null ? sig.mar.toFixed(2) : "—"}
          detail={sig ? (sig.yawning ? "bâillement en cours" : `${sig.yawnCount} bâillement(s)`) : "détection des bâillements"}
          status={status({ bad: sig?.yawning, warn: sig ? sig.yawnCount > 0 : false })}
          progress={sig?.mar != null ? sig.mar / 0.8 : undefined}
        />
        <SignalCard
          label="Tête"
          value={sig?.headPose ? `${Math.round(yaw)}° / ${Math.round(pitch)}°` : "—"}
          detail="gauche-droite / haut-bas"
          status={status({ bad: sig?.lookingAway, warn: Math.abs(yaw) > 15 || Math.abs(pitch) > 15 })}
        />
        <SignalCard
          label="Regard"
          value={sig?.gaze ? (gazeOff > 0.35 ? "Décalé" : "Centré") : "—"}
          detail={sig?.gaze ? `x ${sig.gaze.x.toFixed(2)} · y ${sig.gaze.y.toFixed(2)}` : "position de l'iris"}
          status={status({ bad: sig?.gazeAway, warn: gazeOff > 0.35 })}
          progress={sig?.gaze ? 1 - gazeOff : undefined}
        />
      </section>

      <AnimatePresence>
        {summary && <SessionSummaryCard summary={summary} api={api} onClose={() => setSummary(null)} />}
      </AnimatePresence>

      <p className="text-center text-xs text-slate-500">
        🔒 La vidéo n&apos;est jamais envoyée : la détection tourne entièrement dans votre navigateur.
      </p>
    </div>
  );
}
