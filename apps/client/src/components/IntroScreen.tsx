import type { UIStrings } from "@theme-voting/shared";

export function IntroScreen({
  strings,
  onStart,
}: {
  strings: UIStrings;
  onStart: () => void;
}) {
  return (
    <section className="card intro">
      <h1>{strings.introTitle}</h1>
      <p>{strings.introBody}</p>
      <button className="primary" type="button" onClick={onStart}>
        {strings.startButton}
      </button>
    </section>
  );
}
