"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { CATEGORIES } from "@/data/catalog";
import { useLang } from "@/lib/useLang";
import {
  useGetShopProductsQuery,
  type ShopQueryArgs,
  type ShopSort,
} from "@/redux/fetchers/product/productApi";
import { useGetCategoriesQuery } from "@/redux/fetchers/category/categoryApi";
import ProductCard from "./ProductCard";
import { ProductGridSkeleton } from "./ProductCardSkeleton";
import { FadeUp } from "./Motion";
import CategoryFilterTree from "./shop/CategoryFilterTree";
import ShopSearchBar from "./shop/ShopSearchBar";
import ShopToolbar, { type ShopView } from "./shop/ShopToolbar";
import ShopPager from "./shop/ShopPager";
import ActiveFilterChips from "./shop/ActiveFilterChips";
import { BrandFilter, FilterSection, PriceFilter } from "./shop/ShopFilters";
import { buildTree, findNode, localizedName, type CategoryNode } from "@/lib/categoryTree";

const PAGE_SIZE = 12;
const SORTS: ShopSort[] = ["relevance", "nameAsc", "priceAsc", "priceDesc"];
const DEBOUNCE_MS = 350;

const csv = (v: string | null) =>
  v
    ? v
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    : [];
const toNum = (v: string | null) => {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export default function ShopClient() {
  const { lang, t } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const { data: dbCats = [] } = useGetCategoriesQuery();

  // Unlimited-depth tree. Inactive categories hide their whole subtree from the storefront.
  const tree = useMemo<CategoryNode[]>(
    () =>
      dbCats.length > 0
        ? buildTree(dbCats, { activeOnly: true })
        : CATEGORIES.map((c) => ({
            id: 0,
            slug: c.id,
            parentId: null,
            nameEN: c.name.en,
            nameAZ: c.name.az,
            nameRU: c.name.ru,
            imageUrl: null,
            isActive: true,
            order: 0,
            createdAt: "",
            updatedAt: "",
            children: [],
          })),
    [dbCats],
  );

  /* ── Filters live in the URL (shareable, survives refresh / back / forward) ── */
  const urlKey = params.toString();
  const latest = useRef(urlKey);
  useEffect(() => {
    latest.current = urlKey;
  }, [urlKey]);

  const selectedCats = useMemo(() => csv(params.get("category")), [params]);
  const selectedBrands = useMemo(() => csv(params.get("brand")), [params]);
  const urlQ = params.get("q") ?? "";
  const urlMin = toNum(params.get("min"));
  const urlMax = toNum(params.get("max"));
  const sortParam = params.get("sort") as ShopSort | null;
  const sort: ShopSort = sortParam && SORTS.includes(sortParam) ? sortParam : "relevance";
  const page = Math.max(1, Math.floor(toNum(params.get("page")) ?? 1));

  /** Patch the query string. Any filter change returns to page 1 unless `page` is part of the patch. */
  const update = useCallback(
    (patch: Record<string, string | string[] | number | null>) => {
      const next = new URLSearchParams(latest.current);
      for (const [k, v] of Object.entries(patch)) {
        const val = Array.isArray(v) ? v.join(",") : v === null ? "" : String(v);
        if (val === "" || (k === "page" && val === "1") || (k === "sort" && val === "relevance"))
          next.delete(k);
        else next.set(k, val);
      }
      if (!("page" in patch)) next.delete("page");
      const qs = next.toString();
      latest.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  /* ── Debounced text search + price slider (local draft → URL) ── */
  const [qInput, setQInput] = useState(urlQ);
  const committedQ = useRef(urlQ);
  useEffect(() => {
    if (urlQ !== committedQ.current) {
      committedQ.current = urlQ; // changed from outside (chip, back button, clear all)
      setQInput(urlQ);
    }
  }, [urlQ]);
  useEffect(() => {
    const next = qInput.trim();
    if (next === committedQ.current) return;
    const id = setTimeout(() => {
      committedQ.current = next;
      update({ q: next });
    }, DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [qInput, update]);

  const [draft, setDraft] = useState<{ min: number | null; max: number | null }>({
    min: urlMin,
    max: urlMax,
  });
  const committedPrice = useRef(`${urlMin ?? ""}-${urlMax ?? ""}`);
  useEffect(() => {
    const key = `${urlMin ?? ""}-${urlMax ?? ""}`;
    if (key !== committedPrice.current) {
      committedPrice.current = key;
      setDraft({ min: urlMin, max: urlMax });
    }
  }, [urlMin, urlMax]);
  useEffect(() => {
    const key = `${draft.min ?? ""}-${draft.max ?? ""}`;
    if (key === committedPrice.current) return;
    const id = setTimeout(() => {
      committedPrice.current = key;
      update({ min: draft.min, max: draft.max });
    }, DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [draft, update]);

  /* ── Data: one server-side query for filters + sorting + pagination + facet counts ── */
  const args = useMemo<ShopQueryArgs>(
    () => ({
      category: selectedCats,
      brand: selectedBrands,
      q: urlQ,
      minPrice: urlMin,
      maxPrice: urlMax,
      sort,
      page,
      limit: PAGE_SIZE,
      lang: lang.toUpperCase() as ShopQueryArgs["lang"],
    }),
    [selectedCats, selectedBrands, urlQ, urlMin, urlMax, sort, page, lang],
  );
  const { data, isLoading, isFetching, isError, refetch } = useGetShopProductsQuery(args);
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const facets = data?.facets;

  // A stale ?page= beyond the last page (e.g. after a filter shrank the result) snaps back.
  useEffect(() => {
    if (data && page > data.totalPages) update({ page: data.totalPages });
  }, [data, page, update]);

  const catCounts = useMemo(
    () => new Map(Object.entries(facets?.categories ?? {})),
    [facets?.categories],
  );
  // Matching products per category including all descendants (slug → total).
  const subtreeCounts = useMemo(() => {
    const m = new Map<string, number>();
    const walk = (n: CategoryNode): number => {
      const sum = (catCounts.get(n.slug) ?? 0) + n.children.reduce((s, c) => s + walk(c), 0);
      m.set(n.slug, sum);
      return sum;
    };
    tree.forEach(walk);
    return m;
  }, [tree, catCounts]);

  const brandNames = useMemo(
    () =>
      [...new Set([...Object.keys(facets?.brands ?? {}), ...selectedBrands])].sort((a, b) =>
        a.localeCompare(b),
      ),
    [facets?.brands, selectedBrands],
  );
  const priceBounds = facets?.price ?? null;

  const [view, setView] = useState<ShopView>("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const [openSec, setOpenSec] = useState({ cats: true, brands: true, price: true });
  const resultsRef = useRef<HTMLElement>(null);

  const activeCount =
    selectedCats.length +
    selectedBrands.length +
    (urlMin !== null || urlMax !== null ? 1 : 0) +
    (urlQ ? 1 : 0);
  const singleSelected = selectedCats.length === 1 ? findNode(tree, selectedCats[0]) : null;
  const activeSubs = singleSelected?.children ?? [];

  // Lock page scroll while the mobile filter drawer is open; Esc closes it.
  useEffect(() => {
    if (!filtersOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFiltersOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  // Toggle against the latest URL, not the last render, so rapid clicks never act on stale state.
  const toggleIn = (key: "category" | "brand", value: string) => {
    const cur = csv(new URLSearchParams(latest.current).get(key));
    update({ [key]: cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value] });
  };
  const toggleCategory = (slug: string) => toggleIn("category", slug);
  const toggleBrand = (b: string) => toggleIn("brand", b);
  const clearAll = () => {
    setQInput("");
    update({ category: null, brand: null, q: null, min: null, max: null });
  };
  const goPage = (p: number) => {
    update({ page: p });
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const toggleSec = (key: "cats" | "brands" | "price") =>
    setOpenSec((o) => ({ ...o, [key]: !o[key] }));

  if (isError && !data) {
    return (
      <div className="container section">
        <div className="empty">
          <p className="muted">{t.common.error}</p>
          <button type="button" className="btn btn--primary" onClick={() => refetch()}>
            {t.common.retry}
          </button>
        </div>
      </div>
    );
  }

  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <div className="shop">
      <div className="container">
        <ShopSearchBar value={qInput} onChange={setQInput} t={t} />
      </div>

      <div className="container shop__layout">
        {filtersOpen && (
          <div
            className="filters-backdrop"
            onClick={() => setFiltersOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          id="filters"
          className={`filters${filtersOpen ? " is-open" : ""}`}
          aria-label={t.shop.filters}
        >
          <div className="filters__top">
            <h2>{t.shop.filters}</h2>
            <button
              type="button"
              className="filters__close"
              aria-label={t.shop.closeFilters}
              onClick={() => setFiltersOpen(false)}
            >
              <X size={20} />
            </button>
          </div>

          <div className="filters__scroll">
            {tree.length > 0 && (
              <FilterSection
                label={t.shop.categories}
                badge={selectedCats.length}
                open={openSec.cats}
                onToggle={() => toggleSec("cats")}
              >
                <CategoryFilterTree
                  tree={tree}
                  selected={selectedCats}
                  counts={subtreeCounts}
                  lang={lang}
                  onToggle={toggleCategory}
                />
              </FilterSection>
            )}

            {brandNames.length > 0 && (
              <FilterSection
                label={t.shop.brands}
                badge={selectedBrands.length}
                open={openSec.brands}
                onToggle={() => toggleSec("brands")}
              >
                <BrandFilter
                  brands={brandNames}
                  selected={selectedBrands}
                  counts={facets?.brands}
                  showAll={showAllBrands}
                  onToggleShowAll={() => setShowAllBrands((v) => !v)}
                  onToggle={toggleBrand}
                  t={t}
                />
              </FilterSection>
            )}

            {priceBounds && (
              <FilterSection
                label={`${t.shop.priceRange} (USD)`}
                open={openSec.price}
                onToggle={() => toggleSec("price")}
              >
                <PriceFilter bounds={priceBounds} draft={draft} onDraft={setDraft} t={t} />
              </FilterSection>
            )}
          </div>

          <div className="filters__foot">
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={() => setFiltersOpen(false)}
            >
              {t.shop.showResults} ({total})
            </button>
            {activeCount > 0 && (
              <button type="button" className="linkbtn" onClick={clearAll}>
                {t.shop.clearAll}
              </button>
            )}
          </div>
        </aside>

        <section className="results" aria-live="polite" ref={resultsRef}>
          <ShopToolbar
            filtersOpen={filtersOpen}
            activeCount={activeCount}
            from={from}
            to={to}
            total={total}
            sort={sort}
            hasPrices={!!priceBounds}
            view={view}
            onOpenFilters={() => setFiltersOpen(true)}
            onSort={(s) => update({ sort: s })}
            onView={setView}
            t={t}
          />

          {activeCount > 0 && (
            <ActiveFilterChips
              tree={tree}
              lang={lang}
              categories={selectedCats}
              brands={selectedBrands}
              min={urlMin}
              max={urlMax}
              priceBounds={priceBounds}
              query={urlQ}
              onToggleCategory={toggleCategory}
              onToggleBrand={toggleBrand}
              onClearPrice={() => update({ min: null, max: null })}
              onClearQuery={() => {
                setQInput("");
                update({ q: null });
              }}
              onClearAll={clearAll}
              t={t}
            />
          )}

          {activeSubs.length > 0 && (
            <ul className="subcats" aria-label={t.shop.categories}>
              {activeSubs.map((c) => (
                <li key={c.slug}>
                  <button
                    type="button"
                    className="subcat"
                    onClick={() => update({ category: [c.slug] })}
                  >
                    {c.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.imageUrl} alt="" className="subcat__img" loading="lazy" />
                    )}
                    <span className="subcat__name">{localizedName(c, lang)}</span>
                    <span className="subcat__count">{subtreeCounts.get(c.slug) ?? 0}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {isLoading ? (
            <ProductGridSkeleton count={PAGE_SIZE} />
          ) : items.length === 0 ? (
            <div className="empty empty--shop">
              <div className="empty__icon" aria-hidden="true">
                <Search size={26} />
              </div>
              <h3>{t.shop.noResults}</h3>
              <p className="muted">{t.shop.noResultsHint}</p>
              <button type="button" className="btn btn--primary" onClick={clearAll}>
                {t.shop.reset}
              </button>
            </div>
          ) : (
            <>
              <div
                className={`pgrid${view === "list" ? " pgrid--list" : ""}${isFetching ? " is-fetching" : ""}`}
                aria-busy={isFetching}
              >
                {items.map((p, i) => (
                  <FadeUp key={p.id} delay={Math.min((i % 4) * 0.055, 0.165)}>
                    <ProductCard product={p} view={view} />
                  </FadeUp>
                ))}
              </div>

              {totalPages > 1 && (
                <ShopPager page={page} totalPages={totalPages} onPage={goPage} t={t} />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
