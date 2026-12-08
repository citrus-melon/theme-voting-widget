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
  nextButton: string;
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

export interface HealthResponse {
  ok: true;
  service: "theme-voting-server";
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
