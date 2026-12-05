"use client";

import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";
import type { ConcentrationLevel } from "@detecteur/score";
import { LEVEL_COLOR, LEVEL_LABEL, scoreColor } from "@/lib/labels";

const SIZE = 220;
const STROKE = 16;
const R = (SIZE - STROKE) / 2;
const ARC = 0.75; // 270°
const CIRC = 2 * Math.PI * R;

export function ScoreGauge({ score, level, active }: { score: number; level: ConcentrationLevel | null; active: boolean }) {
  const value = useMotionValue(0);
  const spring = useSpring(value, { stiffness: 80, damping: 20 });
  const dashOffset = useTransform(spring, (v) => CIRC * ARC * (1 - v / 100));
  const display = useTransform(spring, (v) => Math.round(v).toString());
  const color = useMotionValue(scoreColor(score));

  useEffect(() => {
    value.set(active ? score : 0);
    animate(color, active ? scoreColor(score) : "#475569", { duration: 0.6 });
  }, [score, active, value, color]);

  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="rotate-[135deg]">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke="rgb(255 255 255 / 0.07)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${CIRC * ARC} ${CIRC}`}
        />
        <motion.circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${CIRC * ARC} ${CIRC}`}
          style={{ strokeDashoffset: dashOffset, stroke: color, filter: "drop-shadow(0 0 10px rgb(56 189 248 / 0.25))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span className="text-6xl font-semibold tabular-nums tracking-tight">{display}</motion.span>
        <span className="text-xs uppercase tracking-[0.2em] text-slate-500">/ 100</span>
        <motion.span
          key={active ? (level ?? "idle") : "idle"}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 rounded-full px-3 py-1 text-xs font-medium"
          style={{
            color: active && level ? LEVEL_COLOR[level] : "#94a3b8",
            backgroundColor: `${active && level ? LEVEL_COLOR[level] : "#94a3b8"}1a`,
          }}
        >
          {active && level ? LEVEL_LABEL[level] : "En attente"}
        </motion.span>
      </div>
    </div>
  );
}
