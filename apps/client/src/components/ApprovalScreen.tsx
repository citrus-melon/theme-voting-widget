import type { PartialTheme, ThemeProposal } from "@theme-voting/shared";

export function ApprovalScreen({
  themes,
  proposals,
  index,
  saving,
  onAnswer,
  onContinue,
}: {
  themes: readonly PartialTheme[];
  proposals: readonly ThemeProposal[];
  index: number;
  saving: boolean;
  onAnswer: (themeId: string, approved: boolean) => void;
  onContinue: () => void;
}) {
  if (themes.length === 0 || index >= themes.length) {
    return (
      <section className="card approval">
        <h1>{themes.length === 0 ? "There are no themes configured" : "Vibe check complete"}</h1>
        {themes.length > 0 && <p>Continue to add or edit combinations.</p>}
        <button className="primary" type="button" onClick={onContinue}>Continue</button>
      </section>
    );
  }

  const theme = themes[index]!;
  const approved = proposals.some((proposal) =>
    proposal.length === 1 && proposal[0] === theme.id,
  );

  return (
    <section className="card approval">
      <p className="eyebrow">Vibe check {index + 1} of {themes.length}</p>
      <h1>Would you support this theme?</h1>
      <img className="approval-image" src={theme.image} alt="" />
      <div className="answer-row" aria-label={`Vote for ${theme.id}`}>
        <button
          className={approved ? "answer selected yes" : "answer yes"}
          type="button"
          disabled={saving}
          onClick={() => onAnswer(theme.id, true)}
        >
          Yes
        </button>
        <button
          className={!approved ? "answer selected no" : "answer no"}
          type="button"
          disabled={saving}
          onClick={() => onAnswer(theme.id, false)}
        >
          No
        </button>
      </div>
    </section>
  );
}
