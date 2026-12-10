import { sortThemeAggregates } from "@theme-voting/shared";
import { useState } from "react";
import type {
  AggregateSortMetric,
  AggregateResults,
  PartialTheme,
  UIStrings,
} from "@theme-voting/shared";

export function CompletionScreen({
  results,
  aggregateResults,
  themes,
  strings,
  onShowResults,
  onEdit,
  onEditProposal,
}: {
  results: boolean;
  aggregateResults: AggregateResults | null;
  themes: readonly PartialTheme[];
  strings: UIStrings;
  onShowResults: () => void;
  onEdit: () => void;
  onEditProposal: () => void;
}) {
  const [sortBy, setSortBy] = useState<AggregateSortMetric>("approval");
  const configuredThemes = new Map(themes.map((theme) => [theme.id, theme]));
  const visibleResults = sortThemeAggregates(
    (aggregateResults?.themes ?? []).filter((result) =>
      result.theme.every((themeId) => configuredThemes.has(themeId)),
    ),
    sortBy,
  );

  return results ? (
    <section className="card results">
      <h1>{strings.resultsTitle}</h1>
      <p>{strings.resultsBody}</p>
      {aggregateResults && (
        <>
          <label className="results-sort">
            <span>{strings.resultsSortLabel}</span>
            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value === "compatibility" ? "compatibility" : "approval")
              }
            >
              <option value="approval">{strings.resultsApprovalLabel}</option>
              <option value="compatibility">{strings.resultsCompatibilityLabel}</option>
            </select>
          </label>
          <div className="results-list" aria-label={strings.resultsTitle}>
            {visibleResults.map((aggregate) => {
              const proposalThemes = aggregate.theme.flatMap((themeId) => {
                const theme = configuredThemes.get(themeId);
                return theme ? [theme] : [];
              });
              return (
                <article className="result-row" key={aggregate.theme.join("\u001f")}>
                  <div className="result-images" aria-hidden="true">
                    {proposalThemes.map((theme) => (
                      <img src={theme.image} alt="" key={theme.id} />
                    ))}
                  </div>
                  <div>
                    <strong>{aggregate.theme.join(" + ")}</strong>
                    <span>
                      {strings.resultsApprovalLabel}: {aggregate.approvalCount}
                    </span>
                    <span>
                      {strings.resultsCompatibilityLabel}: {aggregate.compatibilityCount}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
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
