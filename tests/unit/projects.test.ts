import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { projectById, projects } from "../../src/projects/project-data";

const root = path.resolve("src/assets");

describe("project catalogue", () => {
  it("lists the six exhibition works", () => {
    expect(projects.map((project) => project.id)).toEqual([
      "fig",
      "timetrove",
      "gitdelta",
      "actions-insights",
      "listpilot",
      "notey",
    ]);
  });

  it("uses unique ids and complete fields", () => {
    const ids = new Set(projects.map((project) => project.id));
    expect(ids.size).toBe(projects.length);
    for (const project of projects) {
      expect(project.name.length).toBeGreaterThan(1);
      expect(project.subtitle.length).toBeGreaterThan(8);
      expect(project.synopsis.length).toBeGreaterThan(40);
      expect(project.whyItExists.length).toBeGreaterThan(40);
      expect(project.features.length).toBeGreaterThanOrEqual(3);
      expect(project.website).toMatch(/^https:\/\/.+/);
      expect(project.github ?? "https://github.com/mzbrau").toMatch(/^https:\/\/github\.com\/mzbrau\/.+/);
      expect(project.screenshots.length).toBeGreaterThanOrEqual(2);
      expect(project.screenshots.length).toBeLessThanOrEqual(4);
      for (const shot of project.screenshots) {
        expect(shot.alt.length).toBeGreaterThan(3);
        expect(existsSync(path.join(root, "screenshots", shot.file))).toBe(true);
        expect(existsSync(path.join(root, "thumbs", shot.file))).toBe(true);
      }
      expect(existsSync(path.join(root, "artwork", project.artwork))).toBe(true);
      expect(projectById(project.id)?.name).toBe(project.name);
    }
  });

  it("points at the real project sites", () => {
    expect(projects.find((project) => project.id === "fig")?.website).toBe("https://www.figsettings.com/");
    expect(projects.find((project) => project.id === "fig")?.github).toBe("https://github.com/mzbrau/fig");
    expect(projects.find((project) => project.id === "timetrove")?.website).toBe("https://www.timetrove.dev/");
    expect(projects.find((project) => project.id === "gitdelta")?.website).toBe("https://www.gitdelta.com/");
    expect(projects.find((project) => project.id === "actions-insights")?.website).toBe(
      "https://www.ghactionsinsights.com/",
    );
    expect(projects.find((project) => project.id === "listpilot")?.website).toBe("https://www.listpilotapp.com/");
    expect(projects.find((project) => project.id === "notey")?.website).toBe("https://www.notey-notes.com/");
  });
});
