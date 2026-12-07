"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConcentrationTracker, type ConcentrationState, type SessionSummary } from "@detecteur/score";
import type { FaceLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { loadFaceLandmarker } from "@/lib/faceLandmarker";
import { sendSession } from "@/lib/api";
import { formatClock } from "@/lib/labels";
import { ScoreMeter } from "./ScoreMeter";
import { SignalRow, type SignalStatus } from "./SignalRow";
import { AlertBanner } from "./AlertBanner";
import { SessionSummaryCard, type ApiStatus } from "./SessionSummaryCard";

type Phase = "idle" | "loading" | "running" | "error";

/** Fréquence de mise à jour de l'interface (le calcul tourne à chaque image). */
const UI_INTERVAL_MS = 100;

/** Fréquence de mise à jour du bridge React Native (score). */
const RN_SCORE_INTERVAL_MS = 250;

interface ReactNativeWebViewMessage {
  type: "score" | "alert" | "alert-end" | "session-summary";
  score?: number;
  summary?: SessionSummary;
}

export function Detector() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const trackerRef = useRef<ConcentrationTracker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiRef = useRef(0);
  const lastRnScoreRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const overlayRef = useRef(true);
  const lastAlertRef = useRef(false);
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
  const isInReactNativeWebView = typeof window !== "undefined" && typeof (window as any).ReactNativeWebView !== "undefined";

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
    ctx.fillStyle = alert ? "rgba(220,122,98,0.8)" : "rgba(200,174,127,0.75)";
    for (let i = 0; i < landmarks.length; i += 2) {
      const p = landmarks[i]!;
      ctx.fillRect(p.x * w - 0.75, p.y * h - 0.75, 1.5, 1.5);
    }
    // Iris
    ctx.fillStyle = "rgba(236,231,220,0.95)";
    for (const i of [468, 473]) {
      const p = landmarks[i];
      if (!p) continue;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, 3, 0, Math.PI * 2);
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

      // Bridge React Native: throttle score, edge-trigger alert
      if (isInReactNativeWebView && typeof (window as any).ReactNativeWebView !== "undefined") {
        const rnWebView = (window as any).ReactNativeWebView as { postMessage(msg: string): void };
        
        // Score update (4 times per second)
        if (now - lastRnScoreRef.current >= RN_SCORE_INTERVAL_MS) {
          lastRnScoreRef.current = now;
          const msg: ReactNativeWebViewMessage = { type: "score", score: next.score };
          rnWebView.postMessage(JSON.stringify(msg));
        }

        // Alert: edge-trigger (only when state changes)
        if (next.alert.active !== lastAlertRef.current) {
          lastAlertRef.current = next.alert.active;
          const msg: ReactNativeWebViewMessage = { type: next.alert.active ? "alert" : "alert-end" };
          rnWebView.postMessage(JSON.stringify(msg));
        }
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
        throw new Error("Ce navigateur ne donne pas accès à la caméra (connexion HTTPS requise).");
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
          ? "L’accès à la caméra est refusé. Autorisez-la dans votre navigateur, puis réessayez."
          : err.name === "NotFoundError"
            ? "Aucune caméra n’a été trouvée sur cet appareil."
            : `Démarrage impossible : ${err.message}`,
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
    
    // Bridge React Native: session summary
    if (isInReactNativeWebView && typeof (window as any).ReactNativeWebView !== "undefined") {
      const rnWebView = (window as any).ReactNativeWebView as { postMessage(msg: string): void };
      const msg: ReactNativeWebViewMessage = { type: "session-summary", summary: s };
      rnWebView.postMessage(JSON.stringify(msg));
    }
    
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
  const fr = (n: number, d = 2) => n.toFixed(d).replace(".", ",");
  const alertReason = running ? (state?.alert.reason ?? null) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex flex-col">
        <div className="grid gap-x-16 gap-y-10 [grid-template-areas:'intro'_'video'_'score'] lg:grid-cols-12 lg:[grid-template-areas:'intro_video'_'score_video']">
          {/* Introduction */}
          <div className="rise max-w-xl [grid-area:intro] lg:col-span-5 lg:pt-6" style={{ "--i": 1 } as React.CSSProperties}>
            <h1 className="font-serif text-[clamp(2.75rem,5.4vw,4.75rem)] leading-[0.98] tracking-[-0.03em] text-balance">
              Votre concentration, mesurée en direct.
            </h1>
            <p className="mt-6 max-w-[44ch] text-[17px] leading-relaxed text-muted text-pretty">
              La caméra reste sur votre appareil : aucune image n’est envoyée. À la fin de la session,
              seul un bilan chiffré est enregistré.
            </p>
          </div>

          {/* Vidéo */}
          <section
            aria-label="Caméra"
            className="rise flex [grid-area:video] lg:col-span-7"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            <div
              className="flex w-full flex-col overflow-hidden rounded-[14px] border bg-surface transition-colors duration-200"
              style={{ borderColor: alertReason ? "var(--color-alert)" : "var(--color-line)" }}
            >
              <div className="relative aspect-[4/3] w-full lg:aspect-auto lg:min-h-[26rem] lg:flex-1">
                <video ref={videoRef} playsInline muted aria-hidden className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
                <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover" />

                <AnimatePresence>
                  {!running && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: { duration: 0.15 } }}
                      transition={{ duration: 0.2 }}
                      className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center"
                    >
                      <p className="font-serif text-2xl italic text-fg">
                        {phase === "loading" ? "Préparation de la caméra…" : "La caméra est éteinte."}
                      </p>
                      <p className="max-w-xs text-[14px] text-muted">
                        {phase === "loading"
                          ? "Chargement du modèle de détection. Cela ne prend que quelques secondes."
                          : "Commencez une session pour afficher votre score en direct."}
                      </p>
                      {error && (
                        <p role="alert" className="mt-2 max-w-md border-l-2 border-alert pl-4 text-left text-[14px] text-fg">
                          {error}
                        </p>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {running && (
                  <p className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-bg/70 px-3 py-1.5 text-[12px] tabular-nums text-fg backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-alert" aria-hidden />
                    En direct · {formatClock(elapsed)} · {fps}{"\u00a0"}i/s
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4">
                {!running ? (
                  <motion.button
                    data-testid="start"
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    onClick={start}
                    disabled={phase === "loading"}
                    className="h-12 rounded-full bg-fg px-8 text-[15px] font-medium text-bg transition-opacity duration-150 hover:opacity-90 disabled:opacity-50 [@media(hover:none)]:hover:opacity-100"
                  >
                    {phase === "loading" ? "Préparation…" : "Commencer la session"}
                  </motion.button>
                ) : (
                  <motion.button
                    data-testid="stop"
                    whileTap={{ scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    onClick={stop}
                    className="h-12 rounded-full border border-fg/30 px-8 text-[15px] font-medium text-fg transition-colors duration-150 hover:border-fg/60"
                  >
                    Terminer la session
                  </motion.button>
                )}

                <div className="flex items-center gap-3 text-[14px] text-muted">
                  <span id="maillage-label">Maillage du visage</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={overlay}
                    aria-labelledby="maillage-label"
                    onClick={() => setOverlay((v) => !v)}
                    className="relative h-6 w-10 rounded-full border border-line transition-colors duration-150"
                    style={{ backgroundColor: overlay ? "var(--color-accent)" : "transparent" }}
                  >
                    <span
                      className="absolute left-0.5 top-0.5 h-[18px] w-[18px] rounded-full transition-transform duration-150 ease-out"
                      style={{
                        transform: overlay ? "translateX(16px)" : "none",
                        backgroundColor: overlay ? "var(--color-bg)" : "var(--color-muted)",
                      }}
                    />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Score */}
          <section
            aria-label="Score"
            className="rise [grid-area:score] lg:col-span-5 lg:self-end"
            style={{ "--i": 3 } as React.CSSProperties}
          >
            <ScoreMeter score={state?.score ?? 0} level={state?.level ?? null} active={running && !!state} />
            <div className="mt-8">
              <AlertBanner reason={alertReason} />
            </div>
          </section>
        </div>

        {/* Signaux */}
        <section aria-labelledby="signaux" className="mt-24 lg:mt-32">
          <div className="grid gap-x-16 gap-y-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 id="signaux" className="font-serif text-4xl leading-none tracking-tight">
                Ce que la caméra observe
              </h2>
              <p className="mt-4 max-w-[40ch] text-[15px] text-muted text-pretty">
                Six signaux, mis à jour plusieurs fois par seconde. Une alerte apparaît si une distraction dure plus de trois secondes.
              </p>
            </div>
            <dl className="grid gap-x-12 border-t border-line sm:grid-cols-2 lg:col-span-7">
              <SignalRow
                label="Présence"
                value={!sig ? "–" : sig.faceDetected ? "Oui" : "Non"}
                detail={sig && !sig.faceDetected ? `Absent depuis ${fr(sig.faceAbsentFor, 1)}\u00a0s` : "Visage devant l’écran"}
                status={status({ bad: sig ? !sig.faceDetected : false })}
              />
              <SignalRow
                label="Yeux"
                value={sig?.ear != null ? fr(sig.ear) : "–"}
                detail={sig?.eyesClosed ? `Fermés depuis ${fr(sig.eyesClosedFor, 1)}\u00a0s` : "Ouverture (EAR)"}
                status={status({ bad: sig?.eyesClosed, warn: sig?.ear != null && sig.ear < 0.23 })}
                progress={sig?.ear != null ? sig.ear / 0.4 : undefined}
              />
              <SignalRow
                label="Clignements"
                value={sig ? `${Math.round(sig.blinkRate)}` : "–"}
                detail={sig ? `par minute · ${sig.blinkCount} au total` : "Rythme par minute"}
                status={status({ warn: sig ? sig.blinkRate > 25 : false })}
              />
              <SignalRow
                label="Bouche"
                value={sig?.mar != null ? fr(sig.mar) : "–"}
                detail={sig ? (sig.yawning ? "Bâillement en cours" : `${sig.yawnCount} bâillement${sig.yawnCount > 1 ? "s" : ""}`) : "Ouverture (MAR)"}
                status={status({ bad: sig?.yawning, warn: sig ? sig.yawnCount > 0 : false })}
                progress={sig?.mar != null ? sig.mar / 0.8 : undefined}
              />
              <SignalRow
                label="Tête"
                value={sig?.headPose ? `${Math.round(yaw)}°` : "–"}
                detail={sig?.headPose ? `Gauche-droite · haut-bas ${Math.round(pitch)}°` : "Gauche-droite · haut-bas"}
                status={status({ bad: sig?.lookingAway, warn: Math.abs(yaw) > 15 || Math.abs(pitch) > 15 })}
              />
              <SignalRow
                label="Regard"
                value={sig?.gaze ? (gazeOff > 0.35 ? "Décalé" : "Centré") : "–"}
                detail={sig?.gaze ? `Iris · x\u00a0${fr(sig.gaze.x)} · y\u00a0${fr(sig.gaze.y)}` : "Position de l’iris"}
                status={status({ bad: sig?.gazeAway, warn: gazeOff > 0.35 })}
                progress={sig?.gaze ? 1 - gazeOff : undefined}
              />
            </dl>
          </div>
        </section>

        <AnimatePresence>
          {summary && <SessionSummaryCard summary={summary} api={api} onClose={() => setSummary(null)} />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
