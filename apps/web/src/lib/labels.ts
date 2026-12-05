import type { AlertReason, ConcentrationLevel } from "@detecteur/score";

export const LEVEL_LABEL: Record<ConcentrationLevel, string> = {
  focused: "Concentré",
  neutral: "Attention moyenne",
  distracted: "Distrait",
  absent: "Absent",
};

export const LEVEL_COLOR: Record<ConcentrationLevel, string> = {
  focused: "#34d399",
  neutral: "#fbbf24",
  distracted: "#fb7185",
  absent: "#94a3b8",
};

export const ALERT_LABEL: Record<AlertReason, { title: string; hint: string }> = {
  face_absent: { title: "Visage non détecté", hint: "Revenez devant la caméra." },
  eyes_closed: { title: "Yeux fermés", hint: "Fatigue ? Faites une courte pause." },
  looking_away: { title: "Regard détourné", hint: "Recentrez-vous sur l'écran." },
  yawning: { title: "Bâillement", hint: "Pensez à vous hydrater ou à bouger un peu." },
  low_score: { title: "Concentration en baisse", hint: "Respirez, puis reprenez votre tâche." },
};

export function scoreColor(score: number): string {
  if (score >= 70) return LEVEL_COLOR.focused;
  if (score >= 40) return LEVEL_COLOR.neutral;
  return LEVEL_COLOR.distracted;
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m} min ${s.toString().padStart(2, "0")} s` : `${s} s`;
}
