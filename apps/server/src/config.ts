import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  ConfigurationMismatchWarning,
  ConfigurationStatus,
  ThemeConfiguration,
  ThemeId,
  VoterResponse,
} from "@theme-voting/shared";

export function loadThemeConfiguration(
  path =
    process.env.THEME_CONFIG_PATH ??
    resolve(fileURLToPath(new URL(".", import.meta.url)), "../../../config/themes.json"),
): ThemeConfiguration {
  const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Theme configuration must be a JSON object");
  }

  const value = parsed as {
    partialThemes?: unknown;
    strings?: unknown;
  };
  if (!Array.isArray(value.partialThemes)) {
    throw new Error("Theme configuration partialThemes must be an array");
  }

  const ids = new Set<ThemeId>();
  const partialThemes = value.partialThemes.map((theme) => {
    if (!theme || typeof theme !== "object") {
      throw new Error("Each partial theme must be an object");
    }
    const candidate = theme as Record<string, unknown>;
    if (typeof candidate.id !== "string" || candidate.id.trim() === "") {
      throw new Error("Partial theme IDs must be non-empty strings");
    }
    if (ids.has(candidate.id)) {
      throw new Error(`Duplicate partial theme ID: ${candidate.id}`);
    }
    ids.add(candidate.id);
    if (typeof candidate.image !== "string" || candidate.image.trim() === "") {
      throw new Error(`Partial theme ${candidate.id} must have an image`);
    }
    if (typeof candidate.sortOrder !== "number" || !Number.isFinite(candidate.sortOrder)) {
      throw new Error(`Partial theme ${candidate.id} must have a numeric sortOrder`);
    }
    return {
      id: candidate.id,
      image: candidate.image,
      sortOrder: candidate.sortOrder,
    };
  }).sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  if (!value.strings || typeof value.strings !== "object") {
    throw new Error("Theme configuration strings must be an object");
  }
  const strings = value.strings as Record<string, unknown>;
  const requiredStrings = [
    "introTitle",
    "introBody",
    "startButton",
    "nameTitle",
    "namePlaceholder",
    "nameNotice",
    "nextButton",
  ] as const;
  for (const key of requiredStrings) {
    if (typeof strings[key] !== "string" || strings[key].trim() === "") {
      throw new Error(`Theme configuration string ${key} must be non-empty`);
    }
  }

  return {
    partialThemes,
    strings: {
      introTitle: strings.introTitle as string,
      introBody: strings.introBody as string,
      startButton: strings.startButton as string,
      nameTitle: strings.nameTitle as string,
      namePlaceholder: strings.namePlaceholder as string,
      nameNotice: strings.nameNotice as string,
      nextButton: strings.nextButton as string,
    },
  };
}

export function configurationStatus(
  configuration: ThemeConfiguration,
  responses: readonly VoterResponse[],
): ConfigurationStatus {
  const activeIds = new Set(configuration.partialThemes.map((theme) => theme.id));
  const removedIds = new Set<ThemeId>();
  const affectedVoters = new Set<string>();

  for (const response of responses) {
    for (const proposal of response.proposals) {
      for (const themeId of proposal) {
        if (!activeIds.has(themeId)) {
          removedIds.add(themeId);
          affectedVoters.add(
            `${response.identity.kind}\u001f${response.identity.identifier}`,
          );
        }
      }
    }
  }

  const warnings: ConfigurationMismatchWarning[] = [];
  if (removedIds.size > 0) {
    const removedThemeIds = [...removedIds].sort();
    warnings.push({
      type: "removed-themes",
      removedThemeIds,
      affectedVoterCount: affectedVoters.size,
      message:
        "Some saved responses contain partial themes that are no longer in the configuration. " +
        "They are preserved, but hidden from new votes and the theme builder.",
    });
  }

  return { configuration, warnings };
}
