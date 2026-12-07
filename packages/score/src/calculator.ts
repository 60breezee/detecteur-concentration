import type { FaceLandmarks, DetectionSignals, ConcentrationScore } from './types';

function euclideanDistance(p1: { x: number; y: number }, p2: { x: number; y: number }): number {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

export function calculateEAR(landmarks: FaceLandmarks): number {
  const leftEAR = calculateEyeAspectRatio(landmarks.leftEye);
  const rightEAR = calculateEyeAspectRatio(landmarks.rightEye);
  return (leftEAR + rightEAR) / 2;
}

function calculateEyeAspectRatio(eyePoints: { x: number; y: number }[]): number {
  if (eyePoints.length < 6) return 0.3;
  
  const vertical1 = euclideanDistance(eyePoints[1], eyePoints[5]);
  const vertical2 = euclideanDistance(eyePoints[2], eyePoints[4]);
  const horizontal = euclideanDistance(eyePoints[0], eyePoints[3]);
  
  return (vertical1 + vertical2) / (2.0 * horizontal);
}

export function calculateMAR(landmarks: FaceLandmarks): number {
  if (landmarks.mouth.length < 20) return 0;
  
  const vertical1 = euclideanDistance(landmarks.mouth[13], landmarks.mouth[19]);
  const vertical2 = euclideanDistance(landmarks.mouth[14], landmarks.mouth[18]);
  const vertical3 = euclideanDistance(landmarks.mouth[15], landmarks.mouth[17]);
  const horizontal = euclideanDistance(landmarks.mouth[0], landmarks.mouth[6]);
  
  return (vertical1 + vertical2 + vertical3) / (3.0 * horizontal);
}

export function calculateGazeDeviation(landmarks: FaceLandmarks): number {
  const leftIrisX = landmarks.leftIris.x;
  const rightIrisX = landmarks.rightIris.x;
  
  const leftEyeCenterX = landmarks.leftEye.reduce((sum, p) => sum + p.x, 0) / landmarks.leftEye.length;
  const rightEyeCenterX = landmarks.rightEye.reduce((sum, p) => sum + p.x, 0) / landmarks.rightEye.length;
  
  const leftDeviation = Math.abs(leftIrisX - leftEyeCenterX);
  const rightDeviation = Math.abs(rightIrisX - rightEyeCenterX);
  
  return (leftDeviation + rightDeviation) / 2;
}

export class ConcentrationCalculator {
  private history: ConcentrationScore[] = [];
  private readonly historySize = 30;
  private readonly smoothingWindow = 5;
  private alertStartTime: number | null = null;
  private readonly alertThreshold = 3000;
  private blinkCount = 0;
  private lastEAR = 0.3;
  
  calculate(signals: DetectionSignals): ConcentrationScore {
    let rawScore = 100;
    
    if (!signals.facePresent) {
      rawScore = 0;
    } else {
      if (signals.ear < 0.2) rawScore -= 30;
      else if (signals.ear < 0.25) rawScore -= 15;
      
      if (signals.mar > 0.6) rawScore -= 25;
      else if (signals.mar > 0.4) rawScore -= 10;
      
      if (Math.abs(signals.yaw) > 25) rawScore -= 20;
      else if (Math.abs(signals.yaw) > 15) rawScore -= 10;
      
      if (Math.abs(signals.pitch) > 20) rawScore -= 15;
      else if (Math.abs(signals.pitch) > 10) rawScore -= 7;
      
      if (signals.gazeDeviation > 0.15) rawScore -= 15;
      else if (signals.gazeDeviation > 0.1) rawScore -= 7;
    }
    
    rawScore = Math.max(0, Math.min(100, rawScore));
    
    if (this.lastEAR > 0.25 && signals.ear < 0.2) {
      this.blinkCount++;
    }
    this.lastEAR = signals.ear;
    
    const smoothedScore = this.smoothScore(rawScore);
    
    const isDistracted = smoothedScore < 70;
    let alert = false;
    let alertDuration = 0;
    
    if (isDistracted) {
      if (this.alertStartTime === null) {
        this.alertStartTime = Date.now();
      }
      alertDuration = Date.now() - this.alertStartTime;
      alert = alertDuration > this.alertThreshold;
    } else {
      this.alertStartTime = null;
      alertDuration = 0;
    }
    
    const result: ConcentrationScore = {
      score: smoothedScore,
      signals,
      alert,
      alertDuration
    };
    
    this.history.push(result);
    if (this.history.length > this.historySize) {
      this.history.shift();
    }
    
    return result;
  }
  
  private smoothScore(newScore: number): number {
    const recentScores = this.history
      .slice(-this.smoothingWindow)
      .map(h => h.score);
    recentScores.push(newScore);
    
    return recentScores.reduce((sum, s) => sum + s, 0) / recentScores.length;
  }
  
  getHistory(): ConcentrationScore[] {
    return [...this.history];
  }
  
  getBlinkCount(): number {
    return this.blinkCount;
  }
  
  reset(): void {
    this.history = [];
    this.alertStartTime = null;
    this.blinkCount = 0;
    this.lastEAR = 0.3;
  }
}
