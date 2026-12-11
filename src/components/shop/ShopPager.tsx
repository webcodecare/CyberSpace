"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Dict } from "@/lib/i18n";

/** Compact page list with ellipses, e.g. 1 … 4 5 6 … 20. */
export function pageList(page: number, total: number): (number | "gap")[] {
  const keep = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const out: (number | "gap")[] = [];
  let prev = 0;
  for (const p of [...keep].sort((a, b) => a - b)) {
    if (p - prev > 1) out.push("gap");
    out.push(p);
    prev = p;
  }
  return out;
}

/** Previous / numbered / next page buttons for the shop results. */
export default function ShopPager({
  page,
  totalPages,
  onPage,
  t,
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
  t: Dict;
}) {
  return (
    <nav className="pager" aria-label={t.shop.page}>
      <button
        type="button"
        className="pager__btn"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        aria-label={t.shop.prev}
      >
        <ChevronLeft size={16} />
      </button>
      {pageList(page, totalPages).map((p, i) =>
        p === "gap" ? (
          <span key={`g${i}`} className="pager__gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={`pager__btn${p === page ? " is-active" : ""}`}
            aria-current={p === page ? "page" : undefined}
            onClick={() => onPage(p)}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className="pager__btn"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
        aria-label={t.shop.next}
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}
