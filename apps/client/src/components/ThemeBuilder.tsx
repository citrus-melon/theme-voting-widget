import { useState } from "react";
import type { PartialTheme, ThemeId, UIStrings } from "@theme-voting/shared";

export function ThemeBuilder({
  themes,
  selectedIds,
  strings,
  saving,
  onToggle,
  onDone,
}: {
  themes: readonly PartialTheme[];
  selectedIds: readonly ThemeId[];
  strings: UIStrings;
  saving: boolean;
  onToggle: (themeId: ThemeId) => void;
  onDone: () => void;
}) {
  const [lightboxId, setLightboxId] = useState<ThemeId | null>(null);
  const lightboxTheme = themes.find((theme) => theme.id === lightboxId);

  return (
    <div className="builder" aria-label={strings.themeBuilderAriaLabel}>
      <h2>{strings.themeBuilderHeading}</h2>
      <div className="theme-gallery" aria-label={strings.themeGalleryLabel}>
        {themes.map((theme) => (
          <article className={selectedIds.includes(theme.id) ? "theme-tile selected" : "theme-tile"} key={theme.id}>
            <button
              className="tile-image"
              type="button"
              aria-label={(selectedIds.includes(theme.id)
                ? strings.deselectThemeLabel
                : strings.selectThemeLabel).replace("{theme}", theme.id)}
              onClick={() => onToggle(theme.id)}
            >
              <img src={theme.image} alt="" />
            </button>
            <button
              className="lightbox-button"
              type="button"
              aria-label={strings.openLightboxLabel.replace("{theme}", theme.id)}
              onClick={() => setLightboxId(theme.id)}
            >
              +
            </button>
          </article>
        ))}
      </div>
      {selectedIds.length > 0 && (
        <div className="builder-preview" aria-label={strings.selectedThemesLabel}>
          {themes
            .filter((theme) => selectedIds.includes(theme.id))
            .map((theme) => <img key={theme.id} src={theme.image} alt="" />)}
        </div>
      )}
      <div className="builder-actions">
        <button
          className="primary"
          type="button"
          disabled={selectedIds.length === 0 || saving}
          onClick={onDone}
        >
          {strings.themeBuilderDoneButton}
        </button>
      </div>

      {lightboxTheme && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={strings.lightboxAriaLabel}>
          <button
            className="lightbox-close"
            type="button"
            onClick={() => setLightboxId(null)}
            aria-label={strings.lightboxCloseButton}
          >
            {strings.lightboxCloseButton}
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
            {selectedIds.includes(lightboxTheme.id) ? strings.deselectButton : strings.selectButton}
          </button>
        </div>
      )}
    </div>
  );
}
