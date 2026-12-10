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
    "nameInputLabel",
    "nextButton",
    "backButton",
    "thanksBackButton",
    "approvalNextButton",
    "approvalPhaseLabel",
    "proposalPhaseLabel",
    "approvalProgressLabel",
    "votingProgressLabel",
    "approvalHeading",
    "approvalSubtitle",
    "approvalVoteLabel",
    "yesButton",
    "noButton",
    "noThemesTitle",
    "noThemesContinueButton",
    "proposalEmptyTitle",
    "proposalExistingTitle",
    "proposalBuilderTitle",
    "proposalEncouragement",
    "multiProposalSectionTitle",
    "singleProposalSectionTitle",
    "addAnotherButton",
    "editButton",
    "removeButton",
    "doneButton",
    "themeBuilderDoneButton",
    "skipCombinationButton",
    "themeBuilderAriaLabel",
    "themeBuilderHeading",
    "themeGalleryLabel",
    "selectedThemesLabel",
    "selectThemeLabel",
    "deselectThemeLabel",
    "openLightboxLabel",
    "lightboxAriaLabel",
    "lightboxCloseButton",
    "selectButton",
    "deselectButton",
    "removedThemeLabel",
    "thanksTitle",
    "thanksBodyBeforeEdit",
    "editResponsesLink",
    "thanksBodyAfterEdit",
    "resultsButton",
    "resultsTitle",
    "resultsBody",
    "resultsEditButton",
    "resultsApprovalLabel",
    "resultsCompatibilityLabel",
    "savingText",
    "loadResponseError",
    "createResponseError",
    "saveResponseError",
  ] as const;
  for (const key of requiredStrings) {
    if (typeof strings[key] !== "string" || strings[key].trim() === "") {
      throw new Error(`Theme configuration string ${key} must be non-empty`);
    }
  }
  if (strings.resultsSortLabel !== undefined &&
      (typeof strings.resultsSortLabel !== "string" || strings.resultsSortLabel.trim() === "")) {
    throw new Error("Theme configuration string resultsSortLabel must be non-empty");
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
      nameInputLabel: strings.nameInputLabel as string,
      nextButton: strings.nextButton as string,
      backButton: strings.backButton as string,
      thanksBackButton: strings.thanksBackButton as string,
      approvalNextButton: strings.approvalNextButton as string,
      approvalPhaseLabel: strings.approvalPhaseLabel as string,
      proposalPhaseLabel: strings.proposalPhaseLabel as string,
      approvalProgressLabel: strings.approvalProgressLabel as string,
      votingProgressLabel: strings.votingProgressLabel as string,
      approvalHeading: strings.approvalHeading as string,
      approvalSubtitle: strings.approvalSubtitle as string,
      approvalVoteLabel: strings.approvalVoteLabel as string,
      yesButton: strings.yesButton as string,
      noButton: strings.noButton as string,
      noThemesTitle: strings.noThemesTitle as string,
      noThemesContinueButton: strings.noThemesContinueButton as string,
      proposalEmptyTitle: strings.proposalEmptyTitle as string,
      proposalExistingTitle: strings.proposalExistingTitle as string,
      proposalBuilderTitle: strings.proposalBuilderTitle as string,
      proposalEncouragement: strings.proposalEncouragement as string,
      multiProposalSectionTitle: strings.multiProposalSectionTitle as string,
      singleProposalSectionTitle: strings.singleProposalSectionTitle as string,
      addAnotherButton: strings.addAnotherButton as string,
      editButton: strings.editButton as string,
      removeButton: strings.removeButton as string,
      doneButton: strings.doneButton as string,
      themeBuilderDoneButton: strings.themeBuilderDoneButton as string,
      skipCombinationButton: strings.skipCombinationButton as string,
      themeBuilderAriaLabel: strings.themeBuilderAriaLabel as string,
      themeBuilderHeading: strings.themeBuilderHeading as string,
      themeGalleryLabel: strings.themeGalleryLabel as string,
      selectedThemesLabel: strings.selectedThemesLabel as string,
      selectThemeLabel: strings.selectThemeLabel as string,
      deselectThemeLabel: strings.deselectThemeLabel as string,
      openLightboxLabel: strings.openLightboxLabel as string,
      lightboxAriaLabel: strings.lightboxAriaLabel as string,
      lightboxCloseButton: strings.lightboxCloseButton as string,
      selectButton: strings.selectButton as string,
      deselectButton: strings.deselectButton as string,
      removedThemeLabel: strings.removedThemeLabel as string,
      thanksTitle: strings.thanksTitle as string,
      thanksBodyBeforeEdit: strings.thanksBodyBeforeEdit as string,
      editResponsesLink: strings.editResponsesLink as string,
      thanksBodyAfterEdit: strings.thanksBodyAfterEdit as string,
      resultsButton: strings.resultsButton as string,
      resultsTitle: strings.resultsTitle as string,
      resultsBody: strings.resultsBody as string,
      resultsEditButton: strings.resultsEditButton as string,
      resultsApprovalLabel: strings.resultsApprovalLabel as string,
      resultsCompatibilityLabel: strings.resultsCompatibilityLabel as string,
      resultsSortLabel: typeof strings.resultsSortLabel === "string"
        ? strings.resultsSortLabel
        : "Sort by",
      savingText: strings.savingText as string,
      loadResponseError: strings.loadResponseError as string,
      createResponseError: strings.createResponseError as string,
      saveResponseError: strings.saveResponseError as string,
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
