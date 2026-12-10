import { describe, expect, it } from "vitest";
import {
  aggregateResults,
  canonicalThemeProposal,
  proposalKey,
  removeProposal,
  setInitialThemeApproval,
  sortThemeAggregates,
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

describe("aggregate results", () => {
  const partialThemes = [
    { id: "forest", image: "/forest.svg", sortOrder: 10 },
    { id: "ocean", image: "/ocean.svg", sortOrder: 20 },
  ];

  it("counts exact approval and inclusive-superset compatibility", () => {
    const results = aggregateResults(partialThemes, [
      {
        identity: { kind: "name", identifier: "Alex" },
        proposals: [["forest"], ["forest", "ocean"]],
        completed: true,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        identity: { kind: "name", identifier: "Blair" },
        proposals: [["forest", "ocean"]],
        completed: true,
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    ]);

    expect(results.completedResponseCount).toBe(2);
    expect(results.themes).toContainEqual({
      theme: ["forest"],
      approvalCount: 1,
      compatibilityCount: 2,
    });
    expect(results.themes).toContainEqual({
      theme: ["ocean"],
      approvalCount: 0,
      compatibilityCount: 2,
    });
    expect(results.themes).toContainEqual({
      theme: ["forest", "ocean"],
      approvalCount: 2,
      compatibilityCount: 2,
    });
  });

  it("excludes incomplete responses from aggregate counts", () => {
    const results = aggregateResults(partialThemes, [
      {
        identity: { kind: "name", identifier: "Alex" },
        proposals: [["forest"]],
        completed: false,
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ]);

    expect(results.responseCount).toBe(1);
    expect(results.completedResponseCount).toBe(0);
    expect(results.themes).toEqual([
      { theme: ["forest"], approvalCount: 0, compatibilityCount: 0 },
      { theme: ["ocean"], approvalCount: 0, compatibilityCount: 0 },
    ]);
  });

  it("sorts themes descending by the selected metric with a stable tie break", () => {
    const themes = [
      { theme: ["forest"], approvalCount: 2, compatibilityCount: 3 },
      { theme: ["ocean"], approvalCount: 4, compatibilityCount: 1 },
      { theme: ["cosmos"], approvalCount: 2, compatibilityCount: 3 },
    ] as const;

    expect(sortThemeAggregates(themes, "approval").map((item) => item.theme)).toEqual([
      ["ocean"],
      ["cosmos"],
      ["forest"],
    ]);
    expect(sortThemeAggregates(themes, "compatibility").map((item) => item.theme)).toEqual([
      ["cosmos"],
      ["forest"],
      ["ocean"],
    ]);
  });
});
