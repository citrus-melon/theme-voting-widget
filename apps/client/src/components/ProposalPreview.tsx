import type { ReactNode } from "react";
import type { ThemeConfiguration, ThemeId } from "@theme-voting/shared";

export function ProposalPreview({
  proposal,
  configuration,
}: {
  proposal: readonly ThemeId[];
  configuration: ThemeConfiguration;
}): ReactNode {
  return (
    <div className="proposal-preview" aria-label={proposal.join(", ")}>
      {proposal.map((themeId) => {
        const theme = configuration.partialThemes.find((item) => item.id === themeId);
        return theme ? (
          <img key={themeId} src={theme.image} alt="" />
        ) : (
          <span
            key={themeId}
            className="removed-theme"
            title={configuration.strings.removedThemeLabel}
          >
            {themeId}
          </span>
        );
      })}
    </div>
  );
}
