export type ThemeId = string;

export interface PartialTheme {
  id: ThemeId;
  image: string;
  sortOrder: number;
}

export interface UIStrings {
  introTitle: string;
  introBody: string;
  startButton: string;
  nameTitle: string;
  namePlaceholder: string;
  nameNotice: string;
  nameInputLabel: string;
  nextButton: string;
  backButton: string;
  thanksBackButton: string;
  approvalNextButton: string;
  approvalPhaseLabel: string;
  proposalPhaseLabel: string;
  approvalProgressLabel: string;
  votingProgressLabel: string;
  approvalHeading: string;
  approvalSubtitle: string;
  approvalVoteLabel: string;
  yesButton: string;
  noButton: string;
  noThemesTitle: string;
  noThemesContinueButton: string;
  proposalEmptyTitle: string;
  proposalExistingTitle: string;
  proposalBuilderTitle: string;
  proposalEncouragement: string;
  multiProposalSectionTitle: string;
  singleProposalSectionTitle: string;
  addAnotherButton: string;
  editButton: string;
  removeButton: string;
  doneButton: string;
  themeBuilderDoneButton: string;
  skipCombinationButton: string;
  themeBuilderAriaLabel: string;
  themeBuilderHeading: string;
  themeGalleryLabel: string;
  selectedThemesLabel: string;
  selectThemeLabel: string;
  deselectThemeLabel: string;
  openLightboxLabel: string;
  lightboxAriaLabel: string;
  lightboxCloseButton: string;
  selectButton: string;
  deselectButton: string;
  removedThemeLabel: string;
  thanksTitle: string;
  thanksBodyBeforeEdit: string;
  editResponsesLink: string;
  thanksBodyAfterEdit: string;
  resultsButton: string;
  resultsTitle: string;
  resultsBody: string;
  resultsEditButton: string;
  resultsApprovalLabel: string;
  resultsCompatibilityLabel: string;
  resultsSortLabel: string;
  savingText: string;
  loadResponseError: string;
  createResponseError: string;
  saveResponseError: string;
}

export interface ThemeConfiguration {
  partialThemes: readonly PartialTheme[];
  strings: UIStrings;
}

export type ThemeProposal = readonly [ThemeId, ...ThemeId[]];

export type VoterIdentity =
  | { kind: "name"; identifier: string }
  | { kind: "telegram"; identifier: string };

export interface VoterResponse {
  identity: VoterIdentity;
  proposals: readonly ThemeProposal[];
  completed: boolean;
  updatedAt: string;
}

export interface ThemeAggregate {
  theme: ThemeProposal;
  approvalCount: number;
  compatibilityCount: number;
}

export interface AggregateResults {
  responseCount: number;
  completedResponseCount: number;
  themes: readonly ThemeAggregate[];
}

export interface TrustedResults {
  aggregates: AggregateResults;
  responses: readonly VoterResponse[];
}

export type AggregateSortMetric = "approval" | "compatibility";

export interface HealthResponse {
  ok: true;
  service: "theme-voting-server";
}

export interface ConfigurationMismatchWarning {
  type: "removed-themes";
  removedThemeIds: ThemeId[];
  affectedVoterCount: number;
  message: string;
}

export interface ConfigurationStatus {
  configuration: ThemeConfiguration;
  warnings: ConfigurationMismatchWarning[];
}

export interface ResponseUpdateRequest {
  proposals?: readonly ThemeProposal[];
  completed?: boolean;
}

export interface ApiErrorResponse {
  error: string;
}

export function canonicalThemeProposal(
  partialThemeIds: readonly ThemeId[],
): ThemeProposal {
  if (partialThemeIds.length === 0) {
    throw new Error("A theme proposal must contain at least one partial theme");
  }

  return [...new Set(partialThemeIds)].sort() as unknown as ThemeProposal;
}

export function proposalKey(proposal: readonly ThemeId[]): string {
  return [...new Set(proposal)].sort().join("\u001f");
}

export function setInitialThemeApproval(
  proposals: readonly ThemeProposal[],
  themeId: ThemeId,
  approved: boolean,
): ThemeProposal[] {
  const singleKey = proposalKey([themeId]);
  const preserved = proposals
    .filter((proposal) => proposalKey(proposal) !== singleKey)
    .map((proposal) => canonicalThemeProposal(proposal));

  if (approved) {
    preserved.push(canonicalThemeProposal([themeId]));
  }

  const unique = new Map<string, ThemeProposal>();
  for (const proposal of preserved) {
    unique.set(proposalKey(proposal), proposal);
  }
  return [...unique.values()].sort((a, b) => proposalKey(a).localeCompare(proposalKey(b)));
}

export function removeProposal(
  proposals: readonly ThemeProposal[],
  proposal: readonly ThemeId[],
): ThemeProposal[] {
  const key = proposalKey(proposal);
  return proposals
    .filter((candidate) => proposalKey(candidate) !== key)
    .map((candidate) => canonicalThemeProposal(candidate));
}

export function validateThemeProposal(
  proposal: readonly ThemeId[],
): ThemeProposal {
  const canonical = canonicalThemeProposal(proposal);
  if (canonical.some((themeId) => typeof themeId !== "string" || themeId.trim() === "")) {
    throw new Error("Theme proposal IDs must be non-empty strings");
  }
  return canonical;
}

export function aggregateResults(
  partialThemes: readonly PartialTheme[],
  responses: readonly VoterResponse[],
): AggregateResults {
  const completed = responses.filter((response) => response.completed);
  const candidates = new Map<string, ThemeProposal>();

  for (const theme of partialThemes) {
    const proposal = canonicalThemeProposal([theme.id]);
    candidates.set(proposalKey(proposal), proposal);
  }
  for (const response of completed) {
    for (const proposal of response.proposals) {
      const canonical = canonicalThemeProposal(proposal);
      candidates.set(proposalKey(canonical), canonical);
    }
  }

  const themes = [...candidates.values()]
    .sort((left, right) =>
      proposalKey(left).localeCompare(proposalKey(right)),
    )
    .map((theme) => {
      const themeKey = proposalKey(theme);
      let approvalCount = 0;
      let compatibilityCount = 0;

      for (const response of completed) {
        const compatible = response.proposals.some((proposal) =>
          theme.every((themeId) => proposal.includes(themeId)),
        );
        if (compatible) {
          compatibilityCount += 1;
        }
        if (response.proposals.some((proposal) =>
          proposalKey(proposal) === themeKey,
        )) {
          approvalCount += 1;
        }
      }

      return { theme, approvalCount, compatibilityCount };
    });

  return {
    responseCount: responses.length,
    completedResponseCount: completed.length,
    themes,
  };
}

export function sortThemeAggregates(
  aggregates: readonly ThemeAggregate[],
  metric: AggregateSortMetric,
): ThemeAggregate[] {
  const countFor = (aggregate: ThemeAggregate) =>
    metric === "approval" ? aggregate.approvalCount : aggregate.compatibilityCount;

  return [...aggregates].sort((left, right) =>
    countFor(right) - countFor(left) ||
    left.theme.join(" + ").localeCompare(right.theme.join(" + ")),
  );
}
