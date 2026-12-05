/**
 * Indices des points MediaPipe Face Mesh (478 points avec l'iris).
 * "Droit" / "gauche" désignent les côtés du visage de la personne.
 */
export const RIGHT_EYE = {
  /** p1..p6 dans l'ordre de la formule EAR (Soukupová & Čech, 2016). */
  ear: [33, 160, 158, 133, 153, 144] as const,
  outer: 33,
  inner: 133,
  top: 159,
  bottom: 145,
  iris: 468,
};

export const LEFT_EYE = {
  ear: [362, 385, 387, 263, 373, 380] as const,
  outer: 263,
  inner: 362,
  top: 386,
  bottom: 374,
  iris: 473,
};

export const MOUTH = {
  left: 61,
  right: 291,
  /** Paires (haut, bas) de la lèvre intérieure. */
  vertical: [
    [81, 178],
    [13, 14],
    [311, 402],
  ] as const,
};

export const FACE = {
  noseTip: 1,
  forehead: 10,
  chin: 152,
  rightCheek: 234,
  leftCheek: 454,
};

/** Nombre minimal de points attendus pour calculer l'iris. */
export const LANDMARKS_WITH_IRIS = 478;
