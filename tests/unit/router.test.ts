import { describe, expect, it } from "vitest";
import { hashFor, parseHash, routesEqual } from "../../src/app/router";

describe("router", () => {
  it("parses the exhibition routes", () => {
    expect(parseHash("")).toEqual({ view: "home" });
    expect(parseHash("#/")).toEqual({ view: "home" });
    expect(parseHash("#/about")).toEqual({ view: "about" });
    expect(parseHash("#/projects/")).toEqual({ view: "projects" });
    expect(parseHash("#/museum")).toEqual({ view: "museum" });
    expect(parseHash("#/project/fig")).toEqual({ view: "project", id: "fig" });
    expect(parseHash("#/nope")).toEqual({ view: "home" });
  });

  it("round-trips hashes", () => {
    const route = { view: "project" as const, id: "notey" };
    expect(parseHash(hashFor(route))).toEqual(route);
    expect(routesEqual(parseHash("#/about"), { view: "about" })).toBe(true);
    expect(routesEqual({ view: "project", id: "fig" }, { view: "project", id: "notey" })).toBe(false);
  });
});
