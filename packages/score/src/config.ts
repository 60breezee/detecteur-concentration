export interface ScoreConfig {
  /** EAR en dessous duquel l'œil est considéré fermé. */
  earClosed: number;
  /** EAR en dessous duquel les yeux sont "mi-clos" (somnolence). */
  earDrowsy: number;
  /** Durée max (ms) d'une fermeture comptée comme clignement. */
  blinkMaxMs: number;
  /** Durée (ms) de fermeture continue considérée comme "yeux fermés". */
  eyesClosedMs: number;
  /** MAR au-dessus duquel la bouche est grande ouverte. */
  marYawn: number;
  /** Durée (ms) d'ouverture de bouche pour compter un bâillement. */
  yawnMinMs: number;
  /** Seuils d'orientation de la tête (degrés) : début / pénalité max. */
  yawSoft: number;
  yawHard: number;
  pitchSoft: number;
  pitchHard: number;
  /** Seuils de décalage du regard (0-1) : début / pénalité max. */
  gazeSoft: number;
  gazeHard: number;
  /** Fenêtre (ms) pour le calcul du rythme de clignement. */
  blinkWindowMs: number;
  /** Rythme de clignement (par minute) au-delà duquel on pénalise. */
  blinkRateHigh: number;
  /** Fenêtre (ms) pendant laquelle un bâillement récent pénalise encore. */
  yawnMemoryMs: number;
  /** Délai (ms) avant de considérer le visage absent. */
  faceAbsentGraceMs: number;
  /** Constante de temps (ms) du lissage exponentiel du score. */
  smoothingTauMs: number;
  /** Seuils de niveau. */
  focusedThreshold: number;
  distractedThreshold: number;
  /** Durée (ms) d'une situation problématique avant de lever une alerte. */
  alertDelayMs: number;
  /** Pas (ms) d'échantillonnage de la chronologie du résumé de session. */
  timelineStepMs: number;
  /** Pénalités maximales (points retirés sur 100). */
  weights: {
    faceAbsent: number;
    eyesClosed: number;
    drowsy: number;
    headPose: number;
    gaze: number;
    yawn: number;
    recentYawn: number;
    blinkRate: number;
  };
}

export const DEFAULT_CONFIG: ScoreConfig = {
  earClosed: 0.2,
  earDrowsy: 0.23,
  blinkMaxMs: 400,
  eyesClosedMs: 1000,
  marYawn: 0.6,
  yawnMinMs: 1200,
  yawSoft: 15,
  yawHard: 40,
  pitchSoft: 15,
  pitchHard: 35,
  gazeSoft: 0.35,
  gazeHard: 0.8,
  blinkWindowMs: 60_000,
  blinkRateHigh: 25,
  yawnMemoryMs: 120_000,
  faceAbsentGraceMs: 800,
  smoothingTauMs: 1500,
  focusedThreshold: 70,
  distractedThreshold: 40,
  alertDelayMs: 3000,
  timelineStepMs: 5000,
  weights: {
    faceAbsent: 100,
    eyesClosed: 70,
    drowsy: 20,
    headPose: 50,
    gaze: 25,
    yawn: 25,
    recentYawn: 10,
    blinkRate: 15,
  },
};

export function resolveConfig(partial?: Partial<ScoreConfig>): ScoreConfig {
  return {
    ...DEFAULT_CONFIG,
    ...partial,
    weights: { ...DEFAULT_CONFIG.weights, ...(partial?.weights ?? {}) },
  };
}
