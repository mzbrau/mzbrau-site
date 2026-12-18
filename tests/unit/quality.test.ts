import { describe, expect, it } from "vitest";
import { detectQuality, resolveQuality, scalingFor } from "../../src/museum/quality";

describe("graphics quality", () => {
  it("uses a lighter path on constrained phones", () => {
    expect(detectQuality({ mobile: true, cores: 4, memory: 2, dpr: 3 })).toBe("low");
    expect(detectQuality({ mobile: true, cores: 4, memory: 8, dpr: 3 })).toBe("medium");
    expect(detectQuality({ mobile: true, cores: 8, memory: 6, dpr: 3 })).toBe("medium");
    expect(detectQuality({ mobile: false, cores: 8, memory: 8, dpr: 1 })).toBe("high");
  });

  it("keeps manual settings and lowers resolution as quality drops", () => {
    const signals = { mobile: false, cores: 8, memory: 16, dpr: 2 };
    expect(resolveQuality("low", signals)).toBe("low");
    expect(resolveQuality("auto", signals)).toBe("high");
    expect(scalingFor("high", 1)).toBe(1);
    expect(1 / scalingFor("low", 3)).toBeLessThan(1 / scalingFor("medium", 3));
    expect(1 / scalingFor("medium", 3)).toBeLessThan(1 / scalingFor("high", 3));
  });
});
