import { useState } from "react";
import {
  proposalKey,
  removeProposal,
  validateThemeProposal,
  type ThemeConfiguration,
  type ThemeId,
  type ThemeProposal,
  type UIStrings,
} from "@theme-voting/shared";
import { ProposalPreview } from "./ProposalPreview.js";
import { ThemeBuilder } from "./ThemeBuilder.js";

export function ProposalScreen({
  configuration,
  proposals,
  saving,
  strings,
  onSaveProposals,
  onFinish,
}: {
  configuration: ThemeConfiguration;
  proposals: readonly ThemeProposal[];
  saving: boolean;
  strings: UIStrings;
  onSaveProposals: (proposals: readonly ThemeProposal[]) => Promise<boolean>;
  onFinish: () => void;
}) {
  const hasMultiPartProposals = proposals.some((proposal) => proposal.length > 1);
  const [builderOpen, setBuilderOpen] = useState(!hasMultiPartProposals);
  const [builderDraft, setBuilderDraft] = useState<ThemeId[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const multiPartProposals = proposals.filter((proposal) => proposal.length > 1);
  const singlePartProposals = proposals.filter((proposal) => proposal.length === 1);

  function openBuilder(proposal?: readonly ThemeId[]) {
    setEditingKey(proposal ? proposalKey(proposal) : null);
    setBuilderDraft(proposal ? [...proposal] : []);
    setBuilderOpen(true);
  }

  function closeBuilder(keepOpen = false) {
    setBuilderOpen(keepOpen);
    setEditingKey(null);
    setBuilderDraft([]);
  }

  function toggleDraft(themeId: ThemeId) {
    setBuilderDraft((current) =>
      current.includes(themeId)
        ? current.filter((id) => id !== themeId)
        : [...current, themeId],
    );
  }

  async function finishBuilder() {
    if (builderDraft.length === 0) return;
    let next = proposals.map(validateThemeProposal);
    if (editingKey) {
      const original = proposals.find((proposal) => proposalKey(proposal) === editingKey);
      if (original) next = removeProposal(next, original);
    }
    next = [...next, validateThemeProposal(builderDraft)];
    const unique = new Map<string, ThemeProposal>();
    for (const proposal of next) unique.set(proposalKey(proposal), proposal);
    const ordered = [...unique.values()].sort((a, b) =>
      proposalKey(a).localeCompare(proposalKey(b)),
    );
    if (await onSaveProposals(ordered)) {
      closeBuilder(!ordered.some((proposal) => proposal.length > 1));
    }
  }

  async function deleteProposal(proposal: readonly ThemeId[]) {
    if (await onSaveProposals(removeProposal(proposals, proposal))) {
      closeBuilder(!proposals.some((candidate) =>
        candidate.length > 1 && proposalKey(candidate) !== proposalKey(proposal),
      ));
    }
  }

  return (
    <section className="card proposals">
      <h1>
        {builderOpen && hasMultiPartProposals
          ? strings.proposalBuilderTitle
          : hasMultiPartProposals
            ? strings.proposalExistingTitle
            : strings.proposalEmptyTitle}
      </h1>

      {!builderOpen && hasMultiPartProposals && (
        <>
          <p>{strings.proposalEncouragement}</p>
          <div className="proposal-section">
            <h2>{strings.multiProposalSectionTitle}</h2>
            <button className="add-button" type="button" onClick={() => openBuilder()}>
              {strings.addAnotherButton}
            </button>
            {multiPartProposals.map((proposal) => (
              <div className="proposal-row" key={proposalKey(proposal)}>
                <ProposalPreview proposal={proposal} configuration={configuration} />
                <div className="row-actions">
                  <button className="secondary" type="button" onClick={() => openBuilder(proposal)}>
                    {strings.editButton}
                  </button>
                  <button className="text-button danger" type="button" onClick={() => void deleteProposal(proposal)}>
                    {strings.removeButton}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="proposal-section">
            <h2>{strings.singleProposalSectionTitle}</h2>
            {singlePartProposals.map((proposal) => (
              <div className="proposal-row" key={proposalKey(proposal)}>
                <ProposalPreview proposal={proposal} configuration={configuration} />
                <div className="row-actions">
                  <button className="secondary" type="button" onClick={() => openBuilder(proposal)}>
                    {strings.editButton}
                  </button>
                  <button className="text-button danger" type="button" onClick={() => void deleteProposal(proposal)}>
                    {strings.removeButton}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="proposal-footer">
            <button className="text-button" type="button" onClick={onFinish} disabled={saving}>
              {strings.doneButton}
            </button>
          </div>
        </>
      )}

      {builderOpen && (
        <ThemeBuilder
          themes={configuration.partialThemes}
          selectedIds={builderDraft}
          strings={strings}
          saving={saving}
          onToggle={toggleDraft}
          onDone={() => void finishBuilder()}
        />
      )}

      {!hasMultiPartProposals && (
        <button className="text-button skip-combination" type="button" onClick={onFinish} disabled={saving}>
          {strings.skipCombinationButton}
        </button>
      )}
    </section>
  );
}
