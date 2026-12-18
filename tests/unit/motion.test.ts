import { describe, expect, it } from "vitest";
import {
  EYE_HEIGHT,
  PITCH_LIMIT,
  WALK_SPEED,
  blocked,
  exhibitsInView,
  integrate,
  planarForward,
  viewPoseFor,
  type Aabb,
  type Pose,
} from "../../src/museum/motion";

const wall: Aabb = { minX: -1, maxX: 1, minZ: 4, maxZ: 4.4 };
const pose = (partial: Partial<Pose> = {}): Pose => ({
  x: 0,
  y: EYE_HEIGHT,
  z: 0,
  yaw: 0,
  pitch: 0,
  ...partial,
});

describe("movement", () => {
  it("walks forward along the view direction", () => {
    const next = integrate(pose(), { forward: 1, strafe: 0, lookX: 0, lookY: 0, sprint: false }, 0.5, []);
    expect(next.z).toBeCloseTo(WALK_SPEED * 0.05, 5);
    expect(next.x).toBeCloseTo(0, 5);
    expect(next.y).toBe(EYE_HEIGHT);
  });

  it("does not go faster on a diagonal", () => {
    const straight = integrate(pose(), { forward: 1, strafe: 0, lookX: 0, lookY: 0, sprint: false }, 1, []);
    const diagonal = integrate(pose(), { forward: 1, strafe: 1, lookX: 0, lookY: 0, sprint: false }, 1, []);
    const straightDistance = Math.hypot(straight.x, straight.z);
    const diagonalDistance = Math.hypot(diagonal.x, diagonal.z);
    expect(diagonalDistance).toBeCloseTo(straightDistance, 5);
  });

  it("slides along a wall instead of passing through it", () => {
    let next = pose({ z: 3.4 });
    for (let step = 0; step < 20; step += 1) {
      next = integrate(next, { forward: 1, strafe: 0.4, lookX: 0, lookY: 0, sprint: false }, 0.05, [wall]);
    }
    expect(blocked(next.x, next.z, 0.32, [wall])).toBe(false);
    expect(next.z).toBeLessThan(4);
    expect(Math.abs(next.x)).toBeGreaterThan(0.2);
  });

  it("clamps pitch and keeps eye height", () => {
    const next = integrate(pose(), { forward: 0, strafe: 0, lookX: 0, lookY: 4, sprint: false }, 1, []);
    expect(next.pitch).toBe(PITCH_LIMIT);
    expect(next.y).toBe(EYE_HEIGHT);
  });

  it("ignores a painting on the far side of a wall", () => {
    const visitor = pose({ z: -2.7 });
    const visible = exhibitsInView(
      visitor,
      [
        { id: "gitdelta", x: 0, y: 1.72, z: 2.02, yaw: Math.PI },
        { id: "listpilot", x: 0, y: 1.72, z: 2.58, yaw: 0 },
      ],
      9,
      0.45,
    );
    expect(visible.map((item) => item.id)).toEqual(["gitdelta"]);
  });

  it("turns left toward negative x", () => {
    expect(planarForward(Math.PI / 2).x).toBeCloseTo(-1, 5);
    const ahead = viewPoseFor({ id: "fig", x: 0, y: 1.7, z: 5, yaw: Math.PI }, 2);
    expect(ahead.z).toBeCloseTo(3, 5);
    expect(ahead.yaw).toBeCloseTo(0, 5);
  });
});
