import type { UIStrings } from "@theme-voting/shared";

export function CompletionScreen({
  results,
  strings,
  onShowResults,
  onEdit,
  onEditProposal,
}: {
  results: boolean;
  strings: UIStrings;
  onShowResults: () => void;
  onEdit: () => void;
  onEditProposal: () => void;
}) {
  return results ? (
    <section className="card results">
      <h1>{strings.resultsTitle}</h1>
      <p>{strings.resultsBody}</p>
      <button className="secondary" type="button" onClick={onEditProposal}>
        {strings.resultsEditButton}
      </button>
    </section>
  ) : (
    <section className="card thanks">
      <h1>{strings.thanksTitle}</h1>
      <p>
        {strings.thanksBodyBeforeEdit}
        <a
          className="inline-link"
          href="#edit-responses"
          onClick={(event) => {
            event.preventDefault();
            onEdit();
          }}
        >
          {strings.editResponsesLink}
        </a>
        {strings.thanksBodyAfterEdit}
      </p>
      <button className="primary" type="button" onClick={onShowResults}>
        {strings.resultsButton}
      </button>
    </section>
  );
}
