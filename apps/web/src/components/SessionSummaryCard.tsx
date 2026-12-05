"use client";

import { motion } from "motion/react";
import type { SessionSummary } from "@detecteur/score";
import { formatDuration, scoreColor } from "@/lib/labels";

export type ApiStatus =
  | { state: "sending" }
  | { state: "sent"; id: string; feedback: string }
  | { state: "error"; message: string };

function Sparkline({ points }: { points: SessionSummary["timeline"] }) {
  if (points.length < 2) return null;
  const w = 600;
  const h = 120;
  const maxT = points[points.length - 1]!.t || 1;
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${((p.t / maxT) * w).toFixed(1)},${(h - (p.score / 100) * h).toFixed(1)}`)
    .join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-28 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="spark" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="0" x2={w} y1={h * 0.3} y2={h * 0.3} stroke="rgb(52 211 153 / 0.25)" strokeDasharray="4 6" />
      <line x1="0" x2={w} y1={h * 0.6} y2={h * 0.6} stroke="rgb(251 113 133 / 0.25)" strokeDasharray="4 6" />
      <motion.path
        d={`${d} L${w},${h} L0,${h} Z`}
        fill="url(#spark)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      />
      <motion.path
        d={d}
        fill="none"
        stroke="#38bdf8"
        strokeWidth={2.5}
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
    </svg>
  );
}

export function SessionSummaryCard({ summary, api, onClose }: { summary: SessionSummary; api: ApiStatus; onClose: () => void }) {
  const stats = [
    { label: "Durée", value: formatDuration(summary.durationSec) },
    { label: "Temps concentré", value: `${Math.round(summary.focusedRatio * 100)} %` },
    { label: "Distractions", value: summary.distractionCount.toString() },
    { label: "Clignements / min", value: summary.averageBlinkRate.toFixed(1) },
    { label: "Bâillements", value: summary.yawnCount.toString() },
    { label: "Hors caméra", value: formatDuration(summary.faceAbsentSec) },
    { label: "Regard détourné", value: formatDuration(summary.lookingAwaySec) },
    { label: "Yeux fermés", value: formatDuration(summary.eyesClosedSec) },
  ];
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ type: "spring", stiffness: 200, damping: 26 }}
      className="glass rounded-3xl p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Résumé de la session</h2>
          <p className="text-sm text-slate-400">
            {new Date(summary.startedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} →{" "}
            {new Date(summary.endedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-semibold tabular-nums" style={{ color: scoreColor(summary.averageScore) }}>
            {Math.round(summary.averageScore)}
          </div>
          <div className="text-xs text-slate-500">score moyen (min {Math.round(summary.minScore)} · max {Math.round(summary.maxScore)})</div>
        </div>
      </div>

      <div className="mt-4">
        <Sparkline points={summary.timeline} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i }}
            className="rounded-xl bg-white/[0.03] p-3"
          >
            <div className="text-xs text-slate-500">{s.label}</div>
            <div className="mt-1 font-semibold tabular-nums">{s.value}</div>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-4 text-sm">
        <div>
          {api.state === "sending" && <span className="text-slate-400">Envoi du résumé à l&apos;API Python…</span>}
          {api.state === "sent" && (
            <span className="text-emerald-300">
              ✓ Résumé reçu par l&apos;API (id {api.id.slice(0, 8)}) · {api.feedback}
            </span>
          )}
          {api.state === "error" && <span className="text-rose-300">Échec de l&apos;envoi : {api.message}</span>}
        </div>
        <button onClick={onClose} className="rounded-full px-4 py-1.5 text-slate-300 transition hover:bg-white/5">
          Fermer
        </button>
      </div>
    </motion.section>
  );
}
