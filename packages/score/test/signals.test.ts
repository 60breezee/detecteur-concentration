import { describe, expect, it } from "vitest";
import {
  averageEAR,
  estimateHeadPose,
  gazeDirection,
  headPoseFromMatrix,
  mouthAspectRatio,
} from "../src";
import { makeFace } from "./fixtures";

describe("signaux", () => {
  it("calcule l'EAR d'yeux ouverts et fermés", () => {
    expect(averageEAR(makeFace({ ear: 0.3 }))).toBeCloseTo(0.3, 3);
    expect(averageEAR(makeFace({ ear: 0.1 }))).toBeCloseTo(0.1, 3);
  });

  it("calcule le MAR", () => {
    expect(mouthAspectRatio(makeFace({ mar: 0.05 }))).toBeCloseTo(0.05, 3);
    expect(mouthAspectRatio(makeFace({ mar: 0.8 }))).toBeCloseTo(0.8, 3);
  });

  it("estime une tête de face puis tournée", () => {
    const front = estimateHeadPose(makeFace());
    expect(Math.abs(front.yaw)).toBeLessThan(2);
    expect(Math.abs(front.pitch)).toBeLessThan(2);
    const turned = estimateHeadPose(makeFace({ noseShift: 0.6 }));
    expect(turned.yaw).toBeGreaterThan(25);
    const down = estimateHeadPose(makeFace({ noseDrop: 0.12 }));
    expect(down.pitch).toBeGreaterThan(20);
  });

  it("lit l'orientation depuis une matrice de transformation", () => {
    const yaw = (30 * Math.PI) / 180;
    // Rotation autour de Y, column-major
    const m = [
      Math.cos(yaw), 0, -Math.sin(yaw), 0,
      0, 1, 0, 0,
      Math.sin(yaw), 0, Math.cos(yaw), 0,
      0, 0, 0, 1,
    ];
    const pose = headPoseFromMatrix(m);
    expect(pose.yaw).toBeCloseTo(30, 1);
    expect(pose.pitch).toBeCloseTo(0, 1);
    expect(pose.roll).toBeCloseTo(0, 1);
  });

  it("détecte la direction du regard", () => {
    const center = gazeDirection(makeFace())!;
    expect(Math.abs(center.x)).toBeLessThan(0.01);
    const right = gazeDirection(makeFace({ gazeX: 0.9 }))!;
    expect(right.x).toBeGreaterThan(0.8);
  });

  it("renvoie null pour le regard sans points d'iris", () => {
    expect(gazeDirection(makeFace().slice(0, 468))).toBeNull();
  });
});
