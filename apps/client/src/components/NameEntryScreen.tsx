import { useState, type FormEvent } from "react";
import type { UIStrings } from "@theme-voting/shared";

export function NameEntryScreen({
  strings,
  initialName,
  onSubmit,
}: {
  strings: UIStrings;
  initialName: string;
  onSubmit: (name: string) => void;
}) {
  const [name, setName] = useState(initialName);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName) onSubmit(trimmedName);
  }

  return (
    <section className="card">
      <h1>{strings.nameTitle}</h1>
      <form onSubmit={submit}>
        <label className="field">
          <span className="sr-only">{strings.nameInputLabel}</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={strings.namePlaceholder}
            autoComplete="name"
            maxLength={200}
            required
          />
        </label>
        <p className="notice">{strings.nameNotice}</p>
        <button className="primary" type="submit">{strings.nextButton}</button>
      </form>
    </section>
  );
}
