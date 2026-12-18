import { describe, expect, it } from "vitest";
import { terminalResponse } from "../../src/easter-eggs/terminal-commands";
import { projects } from "../../src/projects/project-data";

const catalogue = projects.map((project) => ({ name: project.name, subtitle: project.subtitle }));

describe("terminal", () => {
  it("answers the exhibition commands", () => {
    expect(terminalResponse("help", catalogue)).toContain("projects");
    expect(terminalResponse("projects", catalogue)).toContain("Fig");
    expect(terminalResponse("about", catalogue)).toContain("mzbrau");
    expect(terminalResponse("secret", catalogue)).toContain("bronze");
    expect(terminalResponse("exit", catalogue)).toBe("exit");
    expect(terminalResponse("clear", catalogue)).toBe("clear");
    expect(terminalResponse("nope", catalogue)).toContain("help");
  });
});
