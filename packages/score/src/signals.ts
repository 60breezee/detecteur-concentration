import { clamp, distance, mean, RAD_TO_DEG } from "./geometry";
import { FACE, LANDMARKS_WITH_IRIS, LEFT_EYE, MOUTH, RIGHT_EYE } from "./landmarks";
import type { Gaze, HeadPose, Landmark } from "./types";

function pt(landmarks: Landmark[], i: number): Landmark {
  const p = landmarks[i];
  if (!p) throw new Error(`Point ${i} manquant`);
  return p;
}

/**
 * Eye Aspect Ratio : (|p2-p6| + |p3-p5|) / (2 |p1-p4|).
 * ~0.25-0.35 œil ouvert, < 0.2 œil fermé.
 */
export function eyeAspectRatio(
  landmarks: Landmark[],
  indices: readonly number[],
  aspectRatio = 1,
): number {
  const [p1, p2, p3, p4, p5, p6] = indices.map((i) => pt(landmarks, i)) as [
    Landmark, Landmark, Landmark, Landmark, Landmark, Landmark,
  ];
  const horizontal = distance(p1, p4, aspectRatio);
  if (horizontal === 0) return 0;
  return (distance(p2, p6, aspectRatio) + distance(p3, p5, aspectRatio)) / (2 * horizontal);
}

export function averageEAR(landmarks: Landmark[], aspectRatio = 1): number {
  return (
    (eyeAspectRatio(landmarks, RIGHT_EYE.ear, aspectRatio) +
      eyeAspectRatio(landmarks, LEFT_EYE.ear, aspectRatio)) /
    2
  );
}

/**
 * Mouth Aspect Ratio : moyenne des ouvertures verticales / largeur de la bouche.
 * ~0-0.1 bouche fermée, > 0.6 bâillement.
 */
export function mouthAspectRatio(landmarks: Landmark[], aspectRatio = 1): number {
  const width = distance(pt(landmarks, MOUTH.left), pt(landmarks, MOUTH.right), aspectRatio);
  if (width === 0) return 0;
  const openings = MOUTH.vertical.map(([a, b]) =>
    distance(pt(landmarks, a), pt(landmarks, b), aspectRatio),
  );
  return mean(openings) / width;
}

/**
 * Orientation de la tête à partir de la matrice 4x4 (column-major) de MediaPipe.
 */
export function headPoseFromMatrix(m: ArrayLike<number>): HeadPose {
  // Rotation R (column-major) : r[row][col] = m[col * 4 + row]
  const r00 = m[0]!, r10 = m[1]!, r20 = m[2]!;
  const r21 = m[6]!, r22 = m[10]!;
  const r11 = m[5]!;
  const sy = Math.hypot(r00, r10);
  let pitch: number, yaw: number, roll: number;
  if (sy > 1e-6) {
    pitch = Math.atan2(r21, r22);
    yaw = Math.atan2(-r20, sy);
    roll = Math.atan2(r10, r00);
  } else {
    pitch = Math.atan2(-m[9]!, r11);
    yaw = Math.atan2(-r20, sy);
    roll = 0;
  }
  return {
    yaw: yaw * RAD_TO_DEG,
    pitch: pitch * RAD_TO_DEG,
    roll: roll * RAD_TO_DEG,
  };
}

/**
 * Estimation géométrique (sans matrice) de l'orientation de la tête,
 * à partir de la position du nez par rapport aux joues, au front et au menton.
 */
export function estimateHeadPose(landmarks: Landmark[], aspectRatio = 1): HeadPose {
  const nose = pt(landmarks, FACE.noseTip);
  const right = pt(landmarks, FACE.rightCheek);
  const left = pt(landmarks, FACE.leftCheek);
  const top = pt(landmarks, FACE.forehead);
  const bottom = pt(landmarks, FACE.chin);

  // Horizontal : 0.5 = nez centré entre les joues.
  const dRight = distance(nose, right, aspectRatio);
  const dLeft = distance(nose, left, aspectRatio);
  const hRatio = dRight + dLeft === 0 ? 0.5 : dRight / (dRight + dLeft);
  const yaw = Math.asin(clamp((hRatio - 0.5) * 2, -1, 1)) * RAD_TO_DEG;

  // Vertical : au repos le bout du nez est à ~55 % entre front et menton.
  const faceHeight = bottom.y - top.y;
  const vRatio = faceHeight === 0 ? 0.55 : (nose.y - top.y) / faceHeight;
  const pitch = Math.asin(clamp((vRatio - 0.55) * 2.5, -1, 1)) * RAD_TO_DEG;

  const roll =
    Math.atan2((left.y - right.y), (left.x - right.x) * aspectRatio) * RAD_TO_DEG;
  return { yaw, pitch, roll };
}

function irisOffset(
  landmarks: Landmark[],
  eye: typeof RIGHT_EYE | typeof LEFT_EYE,
): Gaze {
  const iris = pt(landmarks, eye.iris);
  const outer = pt(landmarks, eye.outer);
  const inner = pt(landmarks, eye.inner);
  const top = pt(landmarks, eye.top);
  const bottom = pt(landmarks, eye.bottom);
  const minX = Math.min(outer.x, inner.x);
  const maxX = Math.max(outer.x, inner.x);
  const w = maxX - minX;
  const h = bottom.y - top.y;
  const hx = w === 0 ? 0.5 : (iris.x - minX) / w;
  const hy = h === 0 ? 0.5 : (iris.y - top.y) / h;
  return { x: clamp((hx - 0.5) * 2, -1, 1), y: clamp((hy - 0.5) * 2, -1, 1) };
}

/** Direction du regard à partir de la position des iris dans les yeux. */
export function gazeDirection(landmarks: Landmark[]): Gaze | null {
  if (landmarks.length < LANDMARKS_WITH_IRIS) return null;
  const r = irisOffset(landmarks, RIGHT_EYE);
  const l = irisOffset(landmarks, LEFT_EYE);
  return { x: (r.x + l.x) / 2, y: (r.y + l.y) / 2 };
}
