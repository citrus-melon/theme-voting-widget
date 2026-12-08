import type { VotingScreen } from "../types.js";

export function FlowNavigation({
  screen,
  canGoBack,
  onBack,
}: {
  screen: VotingScreen;
  canGoBack: boolean;
  onBack: () => void;
}) {
  if (screen === "intro") return null;

  return (
    <nav className="top-nav" aria-label="Voting progress">
      <button className="text-button" type="button" disabled={!canGoBack} onClick={onBack}>
        Back
      </button>
      {(screen === "approvals" || screen === "proposals") && (
        <div className="progress" aria-label={screen === "approvals" ? "Vibe check" : "Combinations"}>
          <span className="filled" />
          <span className={screen === "proposals" ? "filled" : ""} />
        </div>
      )}
    </nav>
  );
}
