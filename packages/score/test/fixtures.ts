import type { Landmark } from "../src/types";

export interface FaceOptions {
  /** EAR souhaité pour les deux yeux. */
  ear?: number;
  /** MAR souhaité. */
  mar?: number;
  /** Décalage du nez vers la droite de l'image (fraction de demi-largeur du visage, -1..1). */
  noseShift?: number;
  /** Décalage vertical du nez (positif = vers le bas). */
  noseDrop?: number;
  /** Décalage de l'iris, -1..1. */
  gazeX?: number;
  gazeY?: number;
}

/** Génère un visage synthétique de 478 points avec des signaux contrôlés (rapport 1:1). */
export function makeFace(o: FaceOptions = {}): Landmark[] {
  const ear = o.ear ?? 0.3;
  const mar = o.mar ?? 0.05;
  const pts: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
  const set = (i: number, x: number, y: number) => {
    pts[i] = { x, y, z: 0 };
  };
  const eyeW = 0.08;
  const h = (ear * 2 * eyeW) / 4; // demi-hauteur pour obtenir l'EAR voulu
  const eyeY = 0.4;

  // Œil droit (côté gauche de l'image)
  set(33, 0.36, eyeY);
  set(133, 0.44, eyeY);
  set(160, 0.387, eyeY - h);
  set(158, 0.413, eyeY - h);
  set(153, 0.413, eyeY + h);
  set(144, 0.387, eyeY + h);
  set(159, 0.4, eyeY - h);
  set(145, 0.4, eyeY + h);
  set(468, 0.4 + (o.gazeX ?? 0) * (eyeW / 2), eyeY + (o.gazeY ?? 0) * h);

  // Œil gauche (côté droit de l'image)
  set(362, 0.56, eyeY);
  set(263, 0.64, eyeY);
  set(385, 0.587, eyeY - h);
  set(387, 0.613, eyeY - h);
  set(373, 0.613, eyeY + h);
  set(380, 0.587, eyeY + h);
  set(386, 0.6, eyeY - h);
  set(374, 0.6, eyeY + h);
  set(473, 0.6 + (o.gazeX ?? 0) * (eyeW / 2), eyeY + (o.gazeY ?? 0) * h);

  // Bouche
  const mouthW = 0.1;
  const m = (mar * mouthW) / 2;
  set(61, 0.45, 0.7);
  set(291, 0.55, 0.7);
  set(81, 0.48, 0.7 - m);
  set(178, 0.48, 0.7 + m);
  set(13, 0.5, 0.7 - m);
  set(14, 0.5, 0.7 + m);
  set(311, 0.52, 0.7 - m);
  set(402, 0.52, 0.7 + m);

  // Visage
  set(10, 0.5, 0.2);
  set(152, 0.5, 0.8);
  set(234, 0.3, 0.5);
  set(454, 0.7, 0.5);
  set(1, 0.5 + (o.noseShift ?? 0) * 0.2, 0.53 + (o.noseDrop ?? 0));
  return pts;
}

/** Fait avancer un tracker pendant `durationMs` à `fps` images/s. */
export function feed(
  tracker: { update: (f: { timestamp: number; landmarks: Landmark[] | null; aspectRatio?: number }) => unknown },
  startMs: number,
  durationMs: number,
  landmarks: Landmark[] | null,
  fps = 30,
): number {
  const step = 1000 / fps;
  let t = startMs;
  for (; t < startMs + durationMs; t += step) {
    tracker.update({ timestamp: t, landmarks, aspectRatio: 1 });
  }
  return t;
}
