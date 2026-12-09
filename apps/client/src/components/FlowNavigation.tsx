import type { UIStrings } from "@theme-voting/shared";
import type { VotingScreen } from "../types.js";

export function FlowNavigation({
  screen,
  canGoBack,
  onBack,
  strings,
  approvalIndex,
  approvalCount,
  saving,
  onNextApproval,
}: {
  screen: VotingScreen;
  canGoBack: boolean;
  onBack: () => void;
  strings: UIStrings;
  approvalIndex: number;
  approvalCount: number;
  saving: boolean;
  onNextApproval: () => void;
}) {
  if (screen === "intro") return null;

  return (
    <nav className="top-nav" aria-label={strings.votingProgressLabel}>
      <button className="text-button" type="button" disabled={!canGoBack} onClick={onBack}>
        {screen === "thanks" ? strings.thanksBackButton : strings.backButton}
      </button>
      {(screen === "proposals" || (screen === "approvals" && approvalCount > 0)) && (
        <div className="progress" aria-label={strings.votingProgressLabel}>
          <div className="progress-step">
            <span className="progress-label">{strings.approvalPhaseLabel}</span>
            <span
              className="progress-pill"
              role="progressbar"
              aria-label={strings.approvalPhaseLabel}
              aria-valuemin={0}
              aria-valuemax={approvalCount}
              aria-valuenow={screen === "proposals" ? approvalCount : approvalIndex + 1}
              aria-valuetext={strings.approvalProgressLabel
                .replace("{current}", String(screen === "proposals" ? approvalCount : approvalIndex + 1))
                .replace("{total}", String(approvalCount))}
            >
              <span
                className="progress-fill"
                style={{
                  width: `${screen === "proposals" || approvalCount === 0
                    ? 100
                    : ((approvalIndex + 1) / approvalCount) * 100}%`,
                }}
              />
            </span>
          </div>
          <div className="progress-step">
            <span className="progress-label">{strings.proposalPhaseLabel}</span>
            <span
              className={`progress-pill${screen === "proposals" ? " complete" : ""}`}
              role="progressbar"
              aria-label={strings.proposalPhaseLabel}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={screen === "proposals" ? 1 : 0}
            >
              <span className="progress-fill" />
            </span>
          </div>
        </div>
      )}
      {screen === "approvals" && approvalCount > 0 && (
        <button className="text-button" type="button" disabled={saving} onClick={onNextApproval}>
          {strings.approvalNextButton}
        </button>
      )}
    </nav>
  );
}
