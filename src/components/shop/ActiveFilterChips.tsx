"use client";

import { X } from "lucide-react";
import { findNode, localizedName, type CategoryNode } from "@/lib/categoryTree";
import { formatPrice } from "@/lib/format";
import type { Dict, Locale } from "@/lib/i18n";

/** Removable chips for every active filter, plus "clear all". */
export default function ActiveFilterChips({
  tree,
  lang,
  categories,
  brands,
  min,
  max,
  priceBounds,
  query,
  onToggleCategory,
  onToggleBrand,
  onClearPrice,
  onClearQuery,
  onClearAll,
  t,
}: {
  tree: CategoryNode[];
  lang: Locale;
  categories: string[];
  brands: string[];
  min: number | null;
  max: number | null;
  priceBounds: { min: number; max: number } | null;
  query: string;
  onToggleCategory: (slug: string) => void;
  onToggleBrand: (brand: string) => void;
  onClearPrice: () => void;
  onClearQuery: () => void;
  onClearAll: () => void;
  t: Dict;
}) {
  return (
    <div className="chips" aria-label={t.shop.filters}>
      {categories.map((slug) => {
        const node = findNode(tree, slug);
        return (
          <button
            key={`c-${slug}`}
            type="button"
            className="chip"
            onClick={() => onToggleCategory(slug)}
          >
            {node ? localizedName(node, lang) : slug} <X size={13} aria-hidden="true" />
          </button>
        );
      })}
      {brands.map((b) => (
        <button
          key={`b-${b}`}
          type="button"
          className="chip chip--brand"
          onClick={() => onToggleBrand(b)}
        >
          {b} <X size={13} aria-hidden="true" />
        </button>
      ))}
      {(min !== null || max !== null) && (
        <button type="button" className="chip chip--brand" onClick={onClearPrice}>
          {formatPrice(min ?? priceBounds?.min ?? 0, "USD", lang)} –{" "}
          {formatPrice(max ?? priceBounds?.max, "USD", lang) ?? "∞"}{" "}
          <X size={13} aria-hidden="true" />
        </button>
      )}
      {query && (
        <button type="button" className="chip chip--brand" onClick={onClearQuery}>
          “{query}” <X size={13} aria-hidden="true" />
        </button>
      )}
      <button type="button" className="chips__clear" onClick={onClearAll}>
        {t.shop.clearAll}
      </button>
    </div>
  );
}
