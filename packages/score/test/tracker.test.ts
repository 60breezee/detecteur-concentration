import { describe, expect, it } from "vitest";
import { ConcentrationTracker, computePenalties, DEFAULT_CONFIG, scoreFromPenalties, smooth } from "../src";
import { feed, makeFace } from "./fixtures";

describe("ConcentrationTracker", () => {
  it("donne un score élevé à un visage attentif", () => {
    const t = new ConcentrationTracker();
    feed(t, 0, 5000, makeFace());
    const s = t.update({ timestamp: 5000, landmarks: makeFace(), aspectRatio: 1 });
    expect(s.score).toBeGreaterThan(90);
    expect(s.level).toBe("focused");
    expect(s.alert.active).toBe(false);
  });

  it("compte les clignements courts", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 1000, makeFace());
    for (let i = 0; i < 5; i++) {
      ts = feed(t, ts, 150, makeFace({ ear: 0.1 }));
      ts = feed(t, ts, 1500, makeFace());
    }
    const s = t.update({ timestamp: ts, landmarks: makeFace(), aspectRatio: 1 });
    expect(s.signals.blinkCount).toBe(5);
    expect(s.signals.blinkRate).toBeGreaterThan(0);
  });

  it("détecte des yeux fermés longtemps et lève une alerte", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 2000, makeFace());
    ts = feed(t, ts, 6000, makeFace({ ear: 0.1 }));
    const s = t.update({ timestamp: ts, landmarks: makeFace({ ear: 0.1 }), aspectRatio: 1 });
    expect(s.signals.eyesClosed).toBe(true);
    expect(s.signals.blinkCount).toBe(0);
    expect(s.score).toBeLessThan(40);
    expect(s.alert.active).toBe(true);
    expect(s.alert.reason).toBe("eyes_closed");
  });

  it("compte un bâillement prolongé", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 1000, makeFace());
    ts = feed(t, ts, 2500, makeFace({ mar: 0.9 }));
    const yawning = t.update({ timestamp: ts, landmarks: makeFace({ mar: 0.9 }), aspectRatio: 1 });
    expect(yawning.signals.yawning).toBe(true);
    ts = feed(t, ts, 1000, makeFace());
    const after = t.update({ timestamp: ts, landmarks: makeFace(), aspectRatio: 1 });
    expect(after.signals.yawnCount).toBe(1);
    expect(after.signals.yawning).toBe(false);
  });

  it("pénalise une tête tournée", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 1000, makeFace());
    ts = feed(t, ts, 5000, makeFace({ noseShift: 0.8 }));
    const s = t.update({ timestamp: ts, landmarks: makeFace({ noseShift: 0.8 }), aspectRatio: 1 });
    expect(s.signals.lookingAway).toBe(true);
    expect(s.score).toBeLessThan(60);
    expect(s.alert.reason).toBe("looking_away");
  });

  it("gère l'absence du visage", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 1000, makeFace());
    ts = feed(t, ts, 5000, null);
    const s = t.update({ timestamp: ts, landmarks: null });
    expect(s.signals.faceDetected).toBe(false);
    expect(s.level).toBe("absent");
    expect(s.score).toBeLessThan(10);
    expect(s.alert.reason).toBe("face_absent");
  });

  it("lisse le score au lieu de sauter instantanément", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 2000, makeFace());
    ts = feed(t, ts, 200, null);
    const s = t.update({ timestamp: ts, landmarks: null });
    // 200 ms d'absence (< délai de grâce) : le score reste haut.
    expect(s.score).toBeGreaterThan(80);
    expect(s.level).toBe("focused");
  });

  it("produit un résumé de session cohérent", () => {
    const t = new ConcentrationTracker();
    let ts = feed(t, 0, 10_000, makeFace());
    ts = feed(t, ts, 10_000, null);
    feed(t, ts, 10_000, makeFace());
    const sum = t.summary();
    expect(sum.durationSec).toBeGreaterThan(29);
    expect(sum.durationSec).toBeLessThan(31);
    expect(sum.faceAbsentSec).toBeGreaterThan(9);
    expect(sum.averageScore).toBeGreaterThan(40);
    expect(sum.averageScore).toBeLessThan(90);
    expect(sum.focusedRatio).toBeGreaterThan(0.5);
    expect(sum.distractionCount).toBe(1);
    expect(sum.timeline.length).toBeGreaterThanOrEqual(6);
    expect(sum.minScore).toBeLessThanOrEqual(sum.maxScore);
  });

  it("se réinitialise", () => {
    const t = new ConcentrationTracker();
    feed(t, 0, 5000, null);
    t.reset();
    const s = t.update({ timestamp: 10_000, landmarks: makeFace(), aspectRatio: 1 });
    expect(s.score).toBe(100);
    expect(t.summary().distractionCount).toBe(0);
  });
});

describe("règles de score", () => {
  it("borne le score entre 0 et 100", () => {
    const p = { faceAbsent: 100, eyesClosed: 70, drowsy: 0, headPose: 0, gaze: 0, yawn: 0, blinkRate: 0 };
    expect(scoreFromPenalties(p)).toBe(0);
  });

  it("ne pénalise pas l'absence pendant le délai de grâce", () => {
    const p = computePenalties(
      {
        faceDetected: false, ear: null, mar: null, headPose: null, gaze: null,
        eyesClosed: false, eyesClosedFor: 0, yawning: false, lookingAway: false, gazeAway: false,
        blinkRate: 0, blinkCount: 0, yawnCount: 0, faceAbsentFor: 0.2,
      },
      DEFAULT_CONFIG,
      0,
    );
    expect(p.faceAbsent).toBe(0);
  });

  it("lisse de manière exponentielle selon le temps", () => {
    expect(smooth(100, 0, 0, 1500)).toBe(100);
    const half = smooth(100, 0, 1500 * Math.LN2, 1500);
    expect(half).toBeCloseTo(50, 5);
  });
});
