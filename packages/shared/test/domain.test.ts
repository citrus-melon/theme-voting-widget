import { describe, expect, it } from "vitest";
import {
  canonicalThemeProposal,
  proposalKey,
  removeProposal,
  setInitialThemeApproval,
  validateThemeProposal,
} from "../src/index.js";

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

  it("adds and removes a single-part approval without deleting multi-part proposals", () => {
    const original = [
      ["forest"],
      ["forest", "ocean"],
    ] as const;

    expect(setInitialThemeApproval(original, "forest", false)).toEqual([
      ["forest", "ocean"],
    ]);
    expect(setInitialThemeApproval(original, "ocean", true)).toEqual([
      ["forest"],
      ["forest", "ocean"],
      ["ocean"],
    ]);
  });

  it("treats editing or removing single-part proposals as approval changes", () => {
    expect(removeProposal([["forest"], ["forest", "ocean"]], ["forest"])).toEqual([
      ["forest", "ocean"],
    ]);
  });

  it("rejects empty proposal IDs", () => {
    expect(() => validateThemeProposal([""])).toThrow(
      "Theme proposal IDs must be non-empty strings",
    );
  });
});
