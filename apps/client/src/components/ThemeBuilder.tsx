import { useState } from "react";
import type { PartialTheme, ThemeId } from "@theme-voting/shared";

export function ThemeBuilder({
  themes,
  selectedIds,
  saving,
  onToggle,
  onCancel,
  onDone,
}: {
  themes: readonly PartialTheme[];
  selectedIds: readonly ThemeId[];
  saving: boolean;
  onToggle: (themeId: ThemeId) => void;
  onCancel: () => void;
  onDone: () => void;
}) {
  const [lightboxId, setLightboxId] = useState<ThemeId | null>(null);
  const lightboxTheme = themes.find((theme) => theme.id === lightboxId);

  return (
    <div className="builder" aria-label="Theme builder">
      <h2>Create a combined theme</h2>
      <p>Select one or more themes.</p>
      <div className="theme-gallery">
        {themes.map((theme) => (
          <article className={selectedIds.includes(theme.id) ? "theme-tile selected" : "theme-tile"} key={theme.id}>
            <button
              className="tile-image"
              type="button"
              aria-label={`${selectedIds.includes(theme.id) ? "Deselect" : "Select"} ${theme.id}`}
              onClick={() => onToggle(theme.id)}
            >
              <img src={theme.image} alt="" />
            </button>
            <button
              className="lightbox-button"
              type="button"
              aria-label={`Open ${theme.id} lightbox`}
              onClick={() => setLightboxId(theme.id)}
            >
              Enlarge
            </button>
          </article>
        ))}
      </div>
      {selectedIds.length > 0 && (
        <div className="builder-preview" aria-label="Selected themes">
          {themes
            .filter((theme) => selectedIds.includes(theme.id))
            .map((theme) => <img key={theme.id} src={theme.image} alt="" />)}
        </div>
      )}
      <div className="builder-actions">
        <button className="text-button" type="button" onClick={onCancel}>Cancel</button>
        <button
          className="primary"
          type="button"
          disabled={selectedIds.length === 0 || saving}
          onClick={onDone}
        >
          Done
        </button>
      </div>

      {lightboxTheme && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Theme image">
          <button
            className="lightbox-close"
            type="button"
            onClick={() => setLightboxId(null)}
            aria-label="Close"
          >
            Close
          </button>
          <img src={lightboxTheme.image} alt={lightboxTheme.id} />
          <button
            className="primary"
            type="button"
            onClick={() => {
              onToggle(lightboxTheme.id);
              setLightboxId(null);
            }}
          >
            {selectedIds.includes(lightboxTheme.id) ? "Deselect" : "Select"}
          </button>
        </div>
      )}
    </div>
  );
}
