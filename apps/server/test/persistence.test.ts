import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { setInitialThemeApproval } from "@theme-voting/shared";
import { configurationStatus, loadThemeConfiguration } from "../src/config.js";
import { ResponseStore } from "../src/persistence.js";

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("response persistence", () => {
  it("stores and reloads one editable response per identity", () => {
    const directory = mkdtempSync(join(tmpdir(), "theme-votes-"));
    directories.push(directory);
    const store = new ResponseStore(join(directory, "votes.sqlite"));

    const saved = store.save(
      { kind: "name", identifier: "Alex" },
      [["forest"], ["forest", "ocean"]],
      true,
    );
    expect(saved.completed).toBe(true);
    expect(store.get({ kind: "name", identifier: "Alex" })).toEqual(saved);
    store.close();
  });

  it("rejects empty proposals", () => {
    const directory = mkdtempSync(join(tmpdir(), "theme-votes-"));
    directories.push(directory);
    const store = new ResponseStore(join(directory, "votes.sqlite"));

    expect(() =>
      store.save({ kind: "name", identifier: "Alex" }, [[]]),
    ).toThrow("A theme proposal must contain at least one partial theme");
    store.close();
  });

  it("preserves multi-part proposals when initial approval changes", () => {
    const proposals = setInitialThemeApproval(
      [["forest"], ["forest", "ocean"]],
      "forest",
      false,
    );
    expect(proposals).toEqual([["forest", "ocean"]]);
  });
});

describe("configuration compatibility", () => {
  it("loads and validates the theme configuration", () => {
    const configuration = loadThemeConfiguration();
    expect(configuration.partialThemes.map((theme) => theme.id)).toEqual([
      "forest",
      "ocean",
      "cosmos",
    ]);
  });

  it("reports removed themes without deleting saved response data", () => {
    const configuration = loadThemeConfiguration();
    const responses = [{
      identity: { kind: "name" as const, identifier: "Alex" },
      proposals: [["forest"], ["old-theme"]] as const,
      completed: true,
      updatedAt: "2026-01-01T00:00:00.000Z",
    }];

    const status = configurationStatus(configuration, responses);
    expect(status.warnings).toHaveLength(1);
    expect(status.warnings[0]?.removedThemeIds).toEqual(["old-theme"]);
  });
});
