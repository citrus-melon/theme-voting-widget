import type { PartialTheme, ThemeProposal, UIStrings } from "@theme-voting/shared";

export function ApprovalScreen({
  themes,
  proposals,
  index,
  saving,
  strings,
  onAnswer,
  onContinue,
}: {
  themes: readonly PartialTheme[];
  proposals: readonly ThemeProposal[];
  index: number;
  saving: boolean;
  strings: UIStrings;
  onAnswer: (themeId: string, approved: boolean) => void;
  onContinue: () => void;
}) {
  if (themes.length === 0) {
    return (
      <section className="card approval">
        <h1>{strings.noThemesTitle}</h1>
        <button className="primary" type="button" onClick={onContinue}>
          {strings.noThemesContinueButton}
        </button>
      </section>
    );
  }

  const theme = themes[index]!;
  const approved = proposals.some((proposal) =>
    proposal.length === 1 && proposal[0] === theme.id,
  );

  return (
    <section className="card approval">
      <h1>{strings.approvalHeading}</h1>
      <p className="approval-subtitle">{strings.approvalSubtitle}</p>
      <img className="approval-image" src={theme.image} alt="" />
      <div className="answer-row" aria-label={strings.approvalVoteLabel.replace("{theme}", theme.id)}>
        <button
          className={approved ? "answer selected yes" : "answer yes"}
          type="button"
          disabled={saving}
          onClick={() => onAnswer(theme.id, true)}
        >
          {strings.yesButton}
        </button>
        <button
          className={!approved ? "answer selected no" : "answer no"}
          type="button"
          disabled={saving}
          onClick={() => onAnswer(theme.id, false)}
        >
          {strings.noButton}
        </button>
      </div>
    </section>
  );
}
