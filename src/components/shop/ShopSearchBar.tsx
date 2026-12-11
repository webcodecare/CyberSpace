"use client";

import { Search, X } from "lucide-react";
import type { Dict } from "@/lib/i18n";

/** Shop text search. Submitting does nothing extra: the parent applies the value as it is typed. */
export default function ShopSearchBar({
  value,
  onChange,
  t,
}: {
  value: string;
  onChange: (value: string) => void;
  t: Dict;
}) {
  return (
    <form className="sbar" role="search" onSubmit={(e) => e.preventDefault()}>
      <Search size={20} className="sbar__icon" aria-hidden="true" />
      <label className="sr" htmlFor="shop-q">
        {t.common.search}
      </label>
      <input
        id="shop-q"
        type="search"
        value={value}
        placeholder={t.shop.searchPlaceholder}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="sbar__clear"
          aria-label={t.shop.clear}
          onClick={() => onChange("")}
        >
          <X size={16} />
        </button>
      )}
      <button type="submit" className="sbar__btn">
        {t.common.search}
      </button>
    </form>
  );
}
