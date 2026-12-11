import { CONTENT_LANGS, LANG_NAME, type ContentLang } from "./langs";

const tabClass = (on: boolean) => `pf-lang-tab${on ? " is-active" : ""}`;

/**
 * EN / AZ / RU tab bar with full language names. English is marked required (" *");
 * `filled` adds a dot to languages that already have content.
 */
export function LangTabs({
  active,
  onChange,
  filled,
  style = { marginBottom: 14 },
}: {
  active: ContentLang;
  onChange: (l: ContentLang) => void;
  filled: (l: ContentLang) => boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div className="pf-lang-tabs" role="tablist" style={style}>
      {CONTENT_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={active === l}
          className={tabClass(active === l)}
          onClick={() => onChange(l)}
        >
          {LANG_NAME[l]}
          {l === "EN" ? " *" : ""}
          {filled(l) && <span className="job-tab-dot" aria-label="has content" />}
        </button>
      ))}
    </div>
  );
}

/** Compact EN / AZ / RU tab bar that shows the language codes only. */
export function CodeLangTabs({
  active,
  onChange,
  style,
  ariaLabel,
}: {
  active: ContentLang;
  onChange: (l: ContentLang) => void;
  style?: React.CSSProperties;
  ariaLabel?: string;
}) {
  return (
    <div className="pf-lang-tabs" style={style} role="tablist" aria-label={ariaLabel}>
      {CONTENT_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={active === l}
          className={tabClass(active === l)}
          onClick={() => onChange(l)}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
