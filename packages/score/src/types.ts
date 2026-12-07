export interface FaceLandmarks {
  leftEye: { x: number; y: number }[];
  rightEye: { x: number; y: number }[];
  mouth: { x: number; y: number }[];
  nose: { x: number; y: number };
  leftIris: { x: number; y: number };
  rightIris: { x: number; y: number };
}

export interface HeadPose {
  yaw: number;
  pitch: number;
  roll: number;
}

export interface DetectionSignals {
  facePresent: boolean;
  ear: number;
  mar: number;
  yaw: number;
  pitch: number;
  gazeDeviation: number;
  timestamp: number;
}

export interface ConcentrationScore {
  score: number;
  signals: DetectionSignals;
  alert: boolean;
  alertDuration: number;
}

export interface SessionSummary {
  startTime: number;
  endTime: number;
  duration: number;
  averageScore: number;
  minScore: number;
  maxScore: number;
  alertCount: number;
  totalAlertDuration: number;
  blinks: number;
}
