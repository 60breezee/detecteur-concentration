"use client";

import { motion } from "motion/react";

export type SignalStatus = "ok" | "warn" | "bad" | "idle";

const STATUS_STYLE: Record<SignalStatus, { dot: string; ring: string }> = {
  ok: { dot: "bg-emerald-400", ring: "border-emerald-400/20" },
  warn: { dot: "bg-amber-400", ring: "border-amber-400/30" },
  bad: { dot: "bg-rose-400", ring: "border-rose-400/40" },
  idle: { dot: "bg-slate-600", ring: "border-white/5" },
};

export function SignalCard({
  label,
  value,
  detail,
  status,
  progress,
}: {
  label: string;
  value: string;
  detail?: string;
  status: SignalStatus;
  /** 0-1, barre de progression optionnelle. */
  progress?: number;
}) {
  const s = STATUS_STYLE[status];
  return (
    <motion.div layout className={`glass rounded-2xl border p-4 ${s.ring}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        <motion.span
          className={`h-2 w-2 rounded-full ${s.dot}`}
          animate={status === "bad" ? { scale: [1, 1.6, 1], opacity: [1, 0.5, 1] } : { scale: 1, opacity: 1 }}
          transition={status === "bad" ? { repeat: Infinity, duration: 1 } : { duration: 0.2 }}
        />
      </div>
      <div className="mt-2 text-xl font-semibold tabular-nums">{value}</div>
      {detail && <div className="mt-0.5 text-xs text-slate-500">{detail}</div>}
      {progress !== undefined && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/5">
          <motion.div
            className={`h-full rounded-full ${s.dot}`}
            animate={{ width: `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
      )}
    </motion.div>
  );
}
