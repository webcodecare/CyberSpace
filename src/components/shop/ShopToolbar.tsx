"use client";

import { ChevronDown, SlidersHorizontal } from "lucide-react";
import type { Dict } from "@/lib/i18n";

export type ShopView = "grid" | "list";

/** Results bar: mobile filters button, "showing x–y of n", sort select and grid / list switch. */
export default function ShopToolbar({
  filtersOpen,
  activeCount,
  from,
  to,
  total,
  sort,
  hasPrices,
  view,
  onOpenFilters,
  onSort,
  onView,
  t,
}: {
  filtersOpen: boolean;
  activeCount: number;
  from: number;
  to: number;
  total: number;
  sort: string;
  /** Price sorts are offered only when the catalogue has prices. */
  hasPrices: boolean;
  view: ShopView;
  onOpenFilters: () => void;
  onSort: (sort: string) => void;
  onView: (view: ShopView) => void;
  t: Dict;
}) {
  return (
    <div className="toolbar">
      <button
        type="button"
        className="toolbar__filters"
        aria-expanded={filtersOpen}
        aria-controls="filters"
        onClick={onOpenFilters}
      >
        <SlidersHorizontal size={16} />
        {t.shop.filters}
        {activeCount > 0 && <span className="toolbar__badge">{activeCount}</span>}
      </button>
      <p className="toolbar__count">
        {t.shop.showing}{" "}
        <strong>
          {from}–{to}
        </strong>{" "}
        {t.shop.of} <strong>{total}</strong> {t.shop.products}
      </p>
      <div className="toolbar__ctrl">
        <label htmlFor="sort" className="toolbar__label">
          {t.shop.sortBy}
        </label>
        <div className="selwrap">
          <select id="sort" value={sort} onChange={(e) => onSort(e.target.value)}>
            <option value="relevance">{t.shop.sortRelevance}</option>
            <option value="nameAsc">{t.shop.sortNameAsc}</option>
            {hasPrices && <option value="priceAsc">{t.shop.sortPriceAsc}</option>}
            {hasPrices && <option value="priceDesc">{t.shop.sortPriceDesc}</option>}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </div>
        <div className="seg" role="group">
          <button
            type="button"
            className={view === "grid" ? "is-active" : ""}
            aria-pressed={view === "grid"}
            aria-label={t.shop.gridView}
            onClick={() => onView("grid")}
          >
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M3 3h5v5H3zM12 3h5v5h-5zM3 12h5v5H3zM12 12h5v5h-5z" fill="currentColor" />
            </svg>
          </button>
          <button
            type="button"
            className={view === "list" ? "is-active" : ""}
            aria-pressed={view === "list"}
            aria-label={t.shop.listView}
            onClick={() => onView("list")}
          >
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
              <path d="M3 4h14v3H3zM3 9h14v3H3zM3 14h14v3H3z" fill="currentColor" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
