import { useState } from "react";
import {
  proposalKey,
  removeProposal,
  validateThemeProposal,
  type ThemeConfiguration,
  type ThemeId,
  type ThemeProposal,
} from "@theme-voting/shared";
import { ProposalPreview } from "./ProposalPreview.js";
import { ThemeBuilder } from "./ThemeBuilder.js";

export function ProposalScreen({
  configuration,
  proposals,
  saving,
  onSaveProposals,
  onFinish,
}: {
  configuration: ThemeConfiguration;
  proposals: readonly ThemeProposal[];
  saving: boolean;
  onSaveProposals: (proposals: readonly ThemeProposal[]) => Promise<boolean>;
  onFinish: () => void;
}) {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderDraft, setBuilderDraft] = useState<ThemeId[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const multiPartProposals = proposals.filter((proposal) => proposal.length > 1);
  const singlePartProposals = proposals.filter((proposal) => proposal.length === 1);

  function openBuilder(proposal?: readonly ThemeId[]) {
    setEditingKey(proposal ? proposalKey(proposal) : null);
    setBuilderDraft(proposal ? [...proposal] : []);
    setBuilderOpen(true);
  }

  function closeBuilder() {
    setBuilderOpen(false);
    setEditingKey(null);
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
    if (await onSaveProposals(ordered)) closeBuilder();
  }

  async function deleteProposal(proposal: readonly ThemeId[]) {
    if (await onSaveProposals(removeProposal(proposals, proposal))) closeBuilder();
  }

  return (
    <section className="card proposals">
      <h1>{multiPartProposals.length > 0 ? "Add more combinations?" : "What about a combination?"}</h1>
      {multiPartProposals.length > 0 && (
        <p>You can vote for as many combinations as you like.</p>
      )}

      {multiPartProposals.length > 0 && (
        <div className="proposal-section">
          <h2>Combinations</h2>
          {multiPartProposals.map((proposal) => (
            <div className="proposal-row" key={proposalKey(proposal)}>
              <ProposalPreview proposal={proposal} configuration={configuration} />
              <div className="row-actions">
                <button className="secondary" type="button" onClick={() => openBuilder(proposal)}>Edit</button>
                <button className="text-button danger" type="button" onClick={() => void deleteProposal(proposal)}>Remove</button>
              </div>
            </div>
          ))}
          <button className="add-button" type="button" onClick={() => openBuilder()}>
            + Add another
          </button>
        </div>
      )}

      {singlePartProposals.length > 0 && (
        <div className="proposal-section">
          <h2>On their own</h2>
          {singlePartProposals.map((proposal) => (
            <div className="proposal-row" key={proposalKey(proposal)}>
              <ProposalPreview proposal={proposal} configuration={configuration} />
              <button
                className="text-button danger"
                type="button"
                onClick={() => void deleteProposal(proposal)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {builderOpen && (
        <ThemeBuilder
          themes={configuration.partialThemes}
          selectedIds={builderDraft}
          saving={saving}
          onToggle={toggleDraft}
          onCancel={closeBuilder}
          onDone={() => void finishBuilder()}
        />
      )}

      {!builderOpen && (
        <div className="proposal-footer">
          {multiPartProposals.length === 0 && (
            <button className="secondary" type="button" onClick={() => openBuilder()}>
              Add a combination
            </button>
          )}
          <button className="text-button" type="button" onClick={onFinish} disabled={saving}>
            Done
          </button>
        </div>
      )}
    </section>
  );
}
