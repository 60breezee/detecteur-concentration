/** Point normalisé renvoyé par MediaPipe (x, y dans [0,1], z relatif). */
export interface Landmark {
  x: number;
  y: number;
  z?: number;
}

export interface HeadPose {
  /** Rotation gauche/droite en degrés (positif = tête tournée vers la droite de l'image). */
  yaw: number;
  /** Rotation haut/bas en degrés (positif = tête vers le bas). */
  pitch: number;
  /** Inclinaison latérale en degrés. */
  roll: number;
}

export interface Gaze {
  /** Décalage horizontal de l'iris, -1 (gauche) à 1 (droite), 0 = centre. */
  x: number;
  /** Décalage vertical de l'iris, -1 (haut) à 1 (bas), 0 = centre. */
  y: number;
}

export interface FrameInput {
  /** Horodatage en millisecondes (performance.now() ou Date.now()). */
  timestamp: number;
  /** Points du visage (478 avec l'iris) ou null si aucun visage détecté. */
  landmarks: Landmark[] | null | undefined;
  /** Matrice de transformation 4x4 (column-major) fournie par MediaPipe, optionnelle. */
  transformationMatrix?: ArrayLike<number> | null;
  /** Rapport largeur / hauteur de l'image, pour corriger les distances. Défaut : 4/3. */
  aspectRatio?: number;
}

export type ConcentrationLevel = "focused" | "neutral" | "distracted" | "absent";

export type AlertReason =
  | "face_absent"
  | "eyes_closed"
  | "looking_away"
  | "yawning"
  | "low_score";

export interface Signals {
  faceDetected: boolean;
  /** Eye Aspect Ratio moyen des deux yeux. */
  ear: number | null;
  /** Mouth Aspect Ratio. */
  mar: number | null;
  headPose: HeadPose | null;
  gaze: Gaze | null;
  eyesClosed: boolean;
  /** Durée (s) pendant laquelle les yeux sont fermés en continu. */
  eyesClosedFor: number;
  yawning: boolean;
  lookingAway: boolean;
  gazeAway: boolean;
  /** Clignements par minute (fenêtre glissante). */
  blinkRate: number;
  blinkCount: number;
  yawnCount: number;
  /** Durée (s) d'absence du visage en continu. */
  faceAbsentFor: number;
}

export interface Penalties {
  faceAbsent: number;
  eyesClosed: number;
  drowsy: number;
  headPose: number;
  gaze: number;
  yawn: number;
  blinkRate: number;
}

export interface ConcentrationState {
  timestamp: number;
  /** Score lissé de 0 à 100. */
  score: number;
  /** Score instantané (non lissé) de 0 à 100. */
  rawScore: number;
  level: ConcentrationLevel;
  signals: Signals;
  penalties: Penalties;
  alert: { active: boolean; reason: AlertReason | null; since: number | null };
}

export interface TimelinePoint {
  /** Secondes depuis le début de la session. */
  t: number;
  score: number;
}

export interface SessionSummary {
  startedAt: string;
  endedAt: string;
  durationSec: number;
  averageScore: number;
  minScore: number;
  maxScore: number;
  /** Part du temps (0-1) avec un score >= seuil "concentré". */
  focusedRatio: number;
  blinkCount: number;
  averageBlinkRate: number;
  yawnCount: number;
  distractionCount: number;
  faceAbsentSec: number;
  lookingAwaySec: number;
  eyesClosedSec: number;
  timeline: TimelinePoint[];
}
