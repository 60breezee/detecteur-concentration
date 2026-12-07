"use client";

import type { ConcentrationLevel } from "@detecteur/score";
import { LEVEL_LABEL } from "@/lib/labels";

const TICKS = 51; // un repère tous les 2 points, de 0 à 100

/**
 * Score en grand chiffre serif + règle graduée (comme un cadran) :
 * les repères atteints par le score passent à l'accent.
 */
export function ScoreMeter({ score, level, active }: { score: number; level: ConcentrationLevel | null; active: boolean }) {
  const shown = active ? Math.round(score) : null;
  const lit = active ? Math.round(score / 2) : -1;
  const label = active && level ? LEVEL_LABEL[level] : "En attente";
  const warn = active && (level === "distracted" || level === "absent");

  return (
    <div>
      <div
        role="meter"
        aria-label="Score de concentration"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={shown ?? 0}
        aria-valuetext={shown === null ? "En attente" : `${shown} sur 100`}
        className="flex items-baseline gap-3"
      >
        <span
          className="font-serif text-[clamp(7rem,13vw,11.5rem)] leading-[0.82] tracking-[-0.04em] tabular-nums transition-colors duration-200"
          style={{ color: shown === null ? "var(--color-faint)" : "var(--color-fg)" }}
        >
          {shown ?? "00"}
        </span>
        <span className="text-sm text-muted">/ 100</span>
      </div>

      <p
        className="mt-5 font-serif text-3xl italic leading-none transition-colors duration-200"
        style={{ color: warn ? "var(--color-alert)" : "var(--color-fg)" }}
      >
        {label}
      </p>
      {/* Annonce lecteur d'écran : uniquement quand le niveau change. */}
      <p className="sr-only" aria-live="polite">
        {active && level ? `Niveau : ${label}` : ""}
      </p>

      <div className="mt-8" aria-hidden>
        <div className="flex h-5 items-end justify-between">
          {Array.from({ length: TICKS }, (_, i) => (
            <span
              key={i}
              className="w-px transition-colors duration-150"
              style={{
                height: i % 5 === 0 ? 20 : 10,
                backgroundColor: i <= lit ? "var(--color-accent)" : "var(--color-line)",
              }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] tabular-nums text-faint">
          <span>0</span>
          <span>50</span>
          <span>100</span>
        </div>
      </div>
    </div>
  );
}
