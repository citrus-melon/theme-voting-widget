export function CompletionScreen({
  results,
  onShowResults,
  onEdit,
}: {
  results: boolean;
  onShowResults: () => void;
  onEdit: () => void;
}) {
  return results ? (
    <section className="card results">
      <h1>Voting complete</h1>
      <p>Your response is saved. Aggregate results will appear here when reporting is enabled.</p>
      <button className="secondary" type="button" onClick={onEdit}>Edit responses</button>
    </section>
  ) : (
    <section className="card thanks">
      <p className="eyebrow">Complete</p>
      <h1>All set!</h1>
      <p>Thanks for voting. You can edit your responses any time.</p>
      <button className="primary" type="button" onClick={onShowResults}>Results</button>
    </section>
  );
}
