import { describe, expect, it } from "vitest";
import {
  EXHIBITS,
  SPAWN,
  VIEWPOINTS,
  VIEW_DISTANCE,
  collisionBoxes,
  projectExhibits,
} from "../../src/museum/gallery-layout";
import { blocked, canReach, viewPoseFor } from "../../src/museum/motion";
import { projects } from "../../src/projects/project-data";

describe("gallery layout", () => {
  it("places every project once inside one connected gallery", () => {
    const placed = projectExhibits().map((exhibit) => exhibit.id);
    expect(placed.sort()).toEqual(projects.map((project) => project.id).sort());
    expect(new Set(placed).size).toBe(placed.length);
  });

  it("keeps the entrance, viewpoints and artwork approaches walkable", () => {
    const boxes = collisionBoxes();
    expect(blocked(SPAWN.x, SPAWN.z, 0.32, boxes)).toBe(false);
    for (const viewpoint of VIEWPOINTS) {
      expect(blocked(viewpoint.pose.x, viewpoint.pose.z, 0.32, boxes)).toBe(false);
      expect(canReach(SPAWN, viewpoint.pose, boxes)).toBe(true);
    }
    for (const exhibit of EXHIBITS.filter((item) => item.kind === "project" || item.kind === "hidden")) {
      const approach = viewPoseFor(
        { id: exhibit.id, x: exhibit.x, y: exhibit.y, z: exhibit.z, yaw: exhibit.yaw },
        VIEW_DISTANCE,
      );
      expect(blocked(approach.x, approach.z, 0.32, boxes), exhibit.id).toBe(false);
      expect(canReach(SPAWN, approach, boxes), exhibit.id).toBe(true);
    }
  });
});
