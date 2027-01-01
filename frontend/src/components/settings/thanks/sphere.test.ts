import { describe, expect, it } from "vitest";
import { buildSpherePoints, nearestIndex, projectSphere } from "./sphere";

const OPTIONS = { radius: 205, spreadX: 1.14, fov: 3.4 };

describe("buildSpherePoints", () => {
  it("keeps every point off the rotation poles", () => {
    const points = buildSpherePoints(9);

    expect(points).toHaveLength(9);
    for (const point of points) {
      // 极点位于绕 Y 轴旋转的轴上，只做水平旋转时永远到不了镜头前。
      expect(Math.abs(point.y)).toBeLessThan(0.95);
      expect(Math.hypot(point.x, point.y, point.z)).toBeCloseTo(1, 5);
    }
  });
});

describe("projectSphere", () => {
  it("maps every point into a valid depth and scale range", () => {
    const projected = projectSphere(buildSpherePoints(9), {
      ...OPTIONS,
      yaw: 0.5,
      pitch: -0.1,
    });

    expect(projected).toHaveLength(9);
    for (const point of projected) {
      expect(point.depth).toBeGreaterThanOrEqual(0);
      expect(point.depth).toBeLessThanOrEqual(1);
      expect(point.scale).toBeGreaterThan(0);
      expect(point.opacity).toBeGreaterThan(0);
    }
  });

  it("lets every point become the nearest one over a tumble cycle", () => {
    const points = buildSpherePoints(9);
    const seen = new Set<number>();

    // 与 ThanksSphere 相同的角速度：自动旋转 + 俯仰摆动。
    // 回归保护：曾因为卡片落在南北极，个别卡片永远转不到最前面。
    for (let time = 0; time < 240; time += 0.05) {
      const yaw = 0.55 + 0.144 * time;
      const pitch = -0.12 + Math.sin(0.168 * time) * 0.7;
      seen.add(nearestIndex(projectSphere(points, { ...OPTIONS, yaw, pitch })));
    }

    expect(seen.size).toBe(points.length);
  });
});

describe("nearestIndex", () => {
  it("returns -1 for an empty projection", () => {
    expect(nearestIndex([])).toBe(-1);
  });
});
