"use client";

import { motion } from "motion/react";
import type { SessionSummary } from "@detecteur/score";
import { formatDuration } from "@/lib/labels";

export type ApiStatus =
  | { state: "sending" }
  | { state: "sent"; id: string; feedback: string }
  | { state: "error"; message: string };

function Timeline({ points, duration }: { points: SessionSummary["timeline"]; duration: number }) {
  if (points.length < 2) return null;
  const w = 800;
  const h = 160;
  const maxT = points[points.length - 1]!.t || 1;
  const x = (t: number) => ((t / maxT) * w).toFixed(1);
  const y = (s: number) => (h - (s / 100) * h).toFixed(1);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t)},${y(p.score)}`).join(" ");
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full" preserveAspectRatio="none" role="img" aria-label="Évolution du score pendant la session">
        {[0, 50, 100].map((v) => (
          <line key={v} x1="0" x2={w} y1={y(v)} y2={y(v)} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1="0" x2={w} y1={y(70)} y2={y(70)} stroke="var(--color-accent)" strokeOpacity="0.45" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        <path d={d} fill="none" stroke="var(--color-fg)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="mt-2 flex justify-between text-[11px] tabular-nums text-faint">
        <span>0</span>
        <span>Seuil de concentration · 70</span>
        <span>{formatDuration(duration)}</span>
      </figcaption>
    </figure>
  );
}

export function SessionSummaryCard({ summary, api, onClose }: { summary: SessionSummary; api: ApiStatus; onClose: () => void }) {
  const stats: [string, string][] = [
    ["Durée", formatDuration(summary.durationSec)],
    ["Temps concentré", `${Math.round(summary.focusedRatio * 100)}\u00a0%`],
    ["Distractions", summary.distractionCount.toString()],
    ["Clignements par minute", summary.averageBlinkRate.toFixed(1).replace(".", ",")],
    ["Bâillements", summary.yawnCount.toString()],
    ["Hors caméra", formatDuration(summary.faceAbsentSec)],
    ["Regard détourné", formatDuration(summary.lookingAwaySec)],
    ["Yeux fermés", formatDuration(summary.eyesClosedSec)],
  ];
  const time = (iso: string) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

  return (
    <motion.section
      aria-labelledby="bilan"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      className="mt-24 border-t border-line pt-10"
    >
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="bilan" className="font-serif text-4xl leading-none tracking-tight">
            Bilan de la session
          </h2>
          <p className="mt-3 text-[13px] text-muted">
            {time(summary.startedAt)} – {time(summary.endedAt)}
          </p>
          <p className="mt-10 font-serif text-[7rem] leading-[0.82] tracking-[-0.04em] tabular-nums">
            {Math.round(summary.averageScore)}
          </p>
          <p className="mt-4 text-[13px] text-muted">
            Score moyen · minimum {Math.round(summary.minScore)} · maximum {Math.round(summary.maxScore)}
          </p>
        </div>

        <div className="lg:col-span-8">
          <Timeline points={summary.timeline} duration={summary.durationSec} />
          <dl className="mt-10 grid gap-x-12 sm:grid-cols-2">
            {stats.map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between border-b border-line py-3.5">
                <dt className="text-[14px] text-muted">{label}</dt>
                <dd className="text-[15px] font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 text-[13px]" aria-live="polite">
        <p className={api.state === "error" ? "text-alert" : "text-muted"}>
          {api.state === "sending" && "Enregistrement du bilan…"}
          {api.state === "sent" && `Bilan enregistré (réf. ${api.id.slice(0, 8)}) — ${api.feedback}`}
          {api.state === "error" && `Le bilan n’a pas pu être envoyé : ${api.message}`}
        </p>
        <button
          onClick={onClose}
          className="rounded-full px-4 py-2 text-muted transition-colors duration-150 hover:text-fg"
        >
          Fermer le bilan
        </button>
      </div>
    </motion.section>
  );
}
