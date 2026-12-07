import type { Landmark } from "./types";

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Distance euclidienne 2D, avec correction du rapport largeur/hauteur. */
export function distance(a: Landmark, b: Landmark, aspectRatio = 1): number {
  const dx = (a.x - b.x) * aspectRatio;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function lerpRatio(value: number, start: number, end: number): number {
  if (end === start) return value >= end ? 1 : 0;
  return clamp((value - start) / (end - start), 0, 1);
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

export const RAD_TO_DEG = 180 / Math.PI;
