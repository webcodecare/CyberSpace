"use client";

import { ChevronDown } from "lucide-react";
import type { Dict } from "@/lib/i18n";

/** Collapsible filter group in the shop sidebar; `badge` shows how many values are selected. */
export function FilterSection({
  label,
  badge,
  open,
  onToggle,
  children,
}: {
  label: string;
  badge?: number;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="fsec">
      <button type="button" className="fsec__head" aria-expanded={open} onClick={onToggle}>
        <span>
          {label}
          {badge ? <em className="fsec__badge">{badge}</em> : null}
        </span>
        <ChevronDown size={16} className={`fsec__chev${open ? " is-open" : ""}`} />
      </button>
      {open && children}
    </section>
  );
}

/** Brand checkboxes with match counts; shows six until expanded. */
export function BrandFilter({
  brands,
  selected,
  counts,
  showAll,
  onToggleShowAll,
  onToggle,
  t,
}: {
  brands: string[];
  selected: string[];
  counts: Record<string, number> | undefined;
  showAll: boolean;
  onToggleShowAll: () => void;
  onToggle: (brand: string) => void;
  t: Dict;
}) {
  const shown = showAll ? brands : brands.slice(0, 6);
  return (
    <>
      <ul className="blist">
        {shown.map((b) => (
          <li key={b}>
            <label className="ck">
              <input type="checkbox" checked={selected.includes(b)} onChange={() => onToggle(b)} />
              <span className="ck__box" aria-hidden="true" />
              <span className="ck__label">{b}</span>
              <span className="ck__count">{counts?.[b] ?? 0}</span>
            </label>
          </li>
        ))}
      </ul>
      {brands.length > 6 && (
        <button type="button" className="linkbtn" onClick={onToggleShowAll}>
          {showAll ? t.shop.showLess : t.shop.showMore}
        </button>
      )}
    </>
  );
}

export interface PriceDraft {
  min: number | null;
  max: number | null;
}

const numInput = (v: string) => (v === "" ? null : Math.max(0, Number(v)));

/** Dual range slider plus min / max number inputs. Values equal to the bounds mean "no limit". */
export function PriceFilter({
  bounds,
  draft,
  onDraft,
  t,
}: {
  bounds: { min: number; max: number };
  draft: PriceDraft;
  onDraft: (update: (d: PriceDraft) => PriceDraft) => void;
  t: Dict;
}) {
  const lo = draft.min ?? bounds.min ?? 0;
  const hi = draft.max ?? bounds.max ?? 0;
  const span = Math.max(1, bounds.max - bounds.min);

  /** Slider values equal to the catalogue bounds mean "no limit". */
  const setRange = (l: number | null, h: number | null) =>
    onDraft(() => ({
      min: l !== null && l > bounds.min ? l : null,
      max: h !== null && h < bounds.max ? h : null,
    }));

  return (
    <>
      <div className="dual">
        <div className="dual__track" aria-hidden="true">
          <span
            className="dual__fill"
            style={{
              left: `${(Math.max(0, lo - bounds.min) / span) * 100}%`,
              right: `${100 - (Math.min(span, hi - bounds.min) / span) * 100}%`,
            }}
          />
        </div>
        <input
          type="range"
          aria-label={t.shop.min}
          min={bounds.min}
          max={bounds.max}
          value={Math.min(Math.max(lo, bounds.min), bounds.max)}
          onChange={(e) => setRange(Math.min(Number(e.target.value), hi), draft.max)}
        />
        <input
          type="range"
          aria-label={t.shop.max}
          min={bounds.min}
          max={bounds.max}
          value={Math.min(Math.max(hi, bounds.min), bounds.max)}
          onChange={(e) => setRange(draft.min, Math.max(Number(e.target.value), lo))}
        />
      </div>
      <div className="range">
        <div>
          <label htmlFor="pmin">{t.shop.min}</label>
          <input
            id="pmin"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={String(bounds.min)}
            value={draft.min ?? ""}
            onChange={(e) => onDraft((d) => ({ ...d, min: numInput(e.target.value) }))}
          />
        </div>
        <div>
          <label htmlFor="pmax">{t.shop.max}</label>
          <input
            id="pmax"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder={String(bounds.max)}
            value={draft.max ?? ""}
            onChange={(e) => onDraft((d) => ({ ...d, max: numInput(e.target.value) }))}
          />
        </div>
      </div>
    </>
  );
}
