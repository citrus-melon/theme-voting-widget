import { setInitialThemeApproval } from "@theme-voting/shared";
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
  const configuration = session.configuration;
  const themes = configuration?.partialThemes ?? [];
  const proposals = session.response?.proposals ?? [];

  async function answerApproval(themeId: string, approved: boolean) {
    if (!session.response) return;
    const next = setInitialThemeApproval(session.response.proposals, themeId, approved);
    if (await session.saveProposals(next)) {
      setApprovalIndex((index) => Math.min(index + 1, themes.length));
    }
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
        setApprovalIndex((index) => Math.max(0, index - 1));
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
        canGoBack={screen !== "approvals" || approvalIndex > 0}
        onBack={goBack}
      />

      {screen === "intro" && (
        <IntroScreen
          strings={configuration.strings}
          onStart={() => setScreen(session.identity?.kind === "name" ? "approvals" : "name")}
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
          onAnswer={(themeId, approved) => void answerApproval(themeId, approved)}
          onContinue={() => setScreen("proposals")}
        />
      )}

      {screen === "proposals" && (
        <ProposalScreen
          configuration={configuration}
          proposals={proposals}
          saving={session.saving}
          onSaveProposals={session.saveProposals}
          onFinish={() => void finishVoting()}
        />
      )}

      {(screen === "thanks" || screen === "results") && (
        <CompletionScreen
          results={screen === "results"}
          onShowResults={() => setScreen("results")}
          onEdit={() => setScreen("proposals")}
        />
      )}

      {session.saveError && <div className="save-error" role="alert">{session.saveError}</div>}
      {session.saving && <div className="saving" role="status">Saving…</div>}
    </main>
  );
}
