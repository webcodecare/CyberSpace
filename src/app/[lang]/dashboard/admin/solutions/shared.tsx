export { LANG_NAME } from "@/components/dashboard/form/langs";
export { errMsg } from "@/lib/apiError";
export { Field, FormSection as Section } from "@/components/dashboard/form/Field";
export { LangTabs } from "@/components/dashboard/form/LangTabs";

/** Returns a new array with the item at `index` moved by `dir` (-1 up, +1 down). */
export function move<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const to = index + dir;
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Up / down arrows used by every reorderable list. */
export function ReorderButtons({
  index,
  count,
  disabled,
  onMove,
  label,
}: {
  index: number;
  count: number;
  disabled?: boolean;
  onMove: (dir: -1 | 1) => void;
  label: string;
}) {
  return (
    <div className="pm-actions">
      <button
        type="button"
        className="pm-icon-btn"
        title="Move up"
        aria-label={`Move ${label} up`}
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
      >
        ↑
      </button>
      <button
        type="button"
        className="pm-icon-btn"
        title="Move down"
        aria-label={`Move ${label} down`}
        disabled={disabled || index === count - 1}
        onClick={() => onMove(1)}
      >
        ↓
      </button>
    </div>
  );
}

/** EN first, else the first translation: the name admins see in lists and selects. */
export function pickName<T extends { lang: string }>(
  translations: T[] | undefined,
  key: keyof T,
): string {
  const t = translations?.find((x) => x.lang === "EN") ?? translations?.[0];
  return t ? String(t[key] ?? "") : "";
}

/** "Category / Section" label used by selects and list columns. */
export const sectionLabel = (s: {
  title: string;
  category?: { translations: { lang: string; name: string }[] };
}) => {
  const cat = pickName(s.category?.translations, "name");
  return cat ? `${cat} / ${s.title}` : s.title;
};

/** Compact on/off switch used for the Active / Homepage columns. */
export function Toggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`sol-toggle${checked ? " is-on" : ""}`}
      onClick={onChange}
    >
      <span />
    </button>
  );
}
