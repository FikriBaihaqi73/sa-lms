import { describe, expect, it } from "vitest";
import { formatScore } from "./formatScore";

describe("formatScore", () => {
  it("formats null and zero without losing zero", () => {
    expect(formatScore(null)).toBe("-");
    expect(formatScore(0)).toBe("0");
  });
  it("formats numbers with at most two id-ID decimals", () => {
    expect(formatScore(85.5)).toBe("85,5");
    expect(formatScore(85.555)).toBe("85,56");
  });
});
