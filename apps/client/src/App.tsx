import { setInitialThemeApproval } from "@theme-voting/shared";
import type { AggregateResults } from "@theme-voting/shared";
import { useState } from "react";
import { useVotingSession } from "./hooks/useVotingSession.js";
import { ApprovalScreen } from "./components/ApprovalScreen.js";
import { CompletionScreen } from "./components/CompletionScreen.js";
import { FlowNavigation } from "./components/FlowNavigation.js";
import { IntroScreen } from "./components/IntroScreen.js";
import { NameEntryScreen } from "./components/NameEntryScreen.js";
import { ProposalScreen } from "./components/ProposalScreen.js";
import type { VotingScreen } from "./types.js";

export function App() {
  const session = useVotingSession();
  const [screen, setScreen] = useState<VotingScreen>("intro");
  const [approvalIndex, setApprovalIndex] = useState(0);
  const [aggregateResults, setAggregateResults] = useState<AggregateResults | null>(null);
  const configuration = session.configuration;
  const themes = configuration?.partialThemes ?? [];
  const proposals = session.response?.proposals ?? [];

  async function answerApproval(themeId: string, approved: boolean) {
    const next = setInitialThemeApproval(proposals, themeId, approved);
    if (await session.saveProposals(next)) {
      if (approvalIndex + 1 >= themes.length) {
        setScreen("proposals");
      } else {
        setApprovalIndex((index) => index + 1);
      }
    }
  }

  function advanceApproval() {
    const theme = themes[approvalIndex];
    if (!theme) {
      setScreen("proposals");
      return;
    }
    const approved = proposals.some((proposal) =>
      proposal.length === 1 && proposal[0] === theme.id,
    );
    void answerApproval(theme.id, approved);
  }

  async function finishVoting() {
    if (await session.saveProposals(proposals, true)) setScreen("thanks");
  }

  function goBack() {
    switch (screen) {
      case "name":
        setScreen("intro");
        break;
      case "approvals":
        if (approvalIndex > 0) {
          setApprovalIndex((index) => index - 1);
        } else {
          setScreen("name");
        }
        break;
      case "proposals":
        setScreen("approvals");
        setApprovalIndex(Math.max(0, themes.length - 1));
        break;
      case "thanks":
        setScreen("proposals");
        break;
      case "results":
        setScreen("thanks");
        break;
    }
  }

  if (session.loadError) {
    return (
      <main className="shell">
        <section className="card error-card" role="alert">
          <h1>Could not start voting</h1>
          <p>{session.loadError}</p>
          <button className="primary" type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  if (!configuration) {
    return <main className="shell loading" aria-busy="true">Loading…</main>;
  }

  return (
    <main className="shell">
      <FlowNavigation
        screen={screen}
        canGoBack
        onBack={goBack}
        strings={configuration.strings}
        approvalIndex={approvalIndex}
        approvalCount={themes.length}
        saving={session.saving}
        onNextApproval={advanceApproval}
      />

      {screen === "intro" && (
        <IntroScreen
          strings={configuration.strings}
          onStart={() => setScreen(session.identity ? "approvals" : "name")}
        />
      )}

      {screen === "name" && (
        <NameEntryScreen
          strings={configuration.strings}
          initialName={session.identity?.kind === "name" ? session.identity.identifier : ""}
          onSubmit={(name) => {
            void session.beginNameSession(name).then((success) => {
              if (success) setScreen("approvals");
            });
          }}
        />
      )}

      {screen === "approvals" && (
        <ApprovalScreen
          themes={themes}
          proposals={proposals}
          index={approvalIndex}
          saving={session.saving}
          strings={configuration.strings}
          onAnswer={(themeId, approved) => void answerApproval(themeId, approved)}
          onContinue={() => setScreen("proposals")}
        />
      )}

      {screen === "proposals" && (
        <ProposalScreen
          configuration={configuration}
          proposals={proposals}
          saving={session.saving}
          strings={configuration.strings}
          onSaveProposals={session.saveProposals}
          onFinish={() => void finishVoting()}
        />
      )}

      {(screen === "thanks" || screen === "results") && (
        <CompletionScreen
          results={screen === "results"}
          aggregateResults={aggregateResults}
          themes={themes}
          strings={configuration.strings}
          onShowResults={() => {
            void session.loadAggregateResults().then((next) => {
              if (next) {
                setAggregateResults(next);
                setScreen("results");
              }
            });
          }}
          onEdit={() => {
            setApprovalIndex(0);
            setScreen("approvals");
          }}
          onEditProposal={() => setScreen("proposals")}
        />
      )}

      {session.saveError && <div className="save-error" role="alert">{session.saveError}</div>}
      {session.saving && <div className="saving" role="status">{configuration.strings.savingText}</div>}
    </main>
  );
}
