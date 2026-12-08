import { describe, expect, it } from "vitest";
import { canonicalThemeProposal, proposalKey } from "../src/index.js";

describe("theme proposals", () => {
  it("rejects empty proposals", () => {
    expect(() => canonicalThemeProposal([])).toThrow(
      "A theme proposal must contain at least one partial theme",
    );
  });

  it("canonicalizes duplicates and ordering", () => {
    expect(canonicalThemeProposal(["ocean", "forest", "ocean"])).toEqual([
      "forest",
      "ocean",
    ]);
  });

  it("uses the same key for equivalent proposals", () => {
    expect(proposalKey(["ocean", "forest"])).toBe(
      proposalKey(["forest", "ocean", "forest"]),
    );
  });
});
