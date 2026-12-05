import type { AlertReason, ConcentrationLevel } from "@detecteur/score";

export const LEVEL_LABEL: Record<ConcentrationLevel, string> = {
  focused: "Concentré",
  neutral: "Attention moyenne",
  distracted: "Distrait",
  absent: "Absent",
};

export const ALERT_LABEL: Record<AlertReason, { title: string; hint: string }> = {
  face_absent: { title: "Visage non détecté", hint: "Revenez devant la caméra." },
  eyes_closed: { title: "Yeux fermés", hint: "Une courte pause vous fera du bien." },
  looking_away: { title: "Regard détourné", hint: "Recentrez-vous sur l’écran." },
  yawning: { title: "Bâillement", hint: "Hydratez-vous ou bougez un peu." },
  low_score: { title: "Attention en baisse", hint: "Respirez, puis reprenez votre tâche." },
};

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}\u00a0min ${s.toString().padStart(2, "0")}\u00a0s` : `${s}\u00a0s`;
}

export function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
