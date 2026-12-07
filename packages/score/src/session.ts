import type { ConcentrationScore, SessionSummary } from './types';

export class SessionTracker {
  private startTime: number;
  private scores: number[] = [];
  private alertCount = 0;
  private totalAlertDuration = 0;
  private wasInAlert = false;
  
  constructor() {
    this.startTime = Date.now();
  }
  
  update(result: ConcentrationScore): void {
    this.scores.push(result.score);
    
    if (result.alert && !this.wasInAlert) {
      this.alertCount++;
      this.wasInAlert = true;
    } else if (!result.alert) {
      this.wasInAlert = false;
    }
    
    if (result.alert) {
      this.totalAlertDuration += 100;
    }
  }
  
  getSummary(blinks: number): SessionSummary {
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    
    const averageScore = this.scores.length > 0
      ? this.scores.reduce((sum, s) => sum + s, 0) / this.scores.length
      : 0;
    
    const minScore = this.scores.length > 0 ? Math.min(...this.scores) : 0;
    const maxScore = this.scores.length > 0 ? Math.max(...this.scores) : 0;
    
    return {
      startTime: this.startTime,
      endTime,
      duration,
      averageScore: Math.round(averageScore),
      minScore: Math.round(minScore),
      maxScore: Math.round(maxScore),
      alertCount: this.alertCount,
      totalAlertDuration: this.totalAlertDuration,
      blinks
    };
  }
}
