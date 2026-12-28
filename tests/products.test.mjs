// Run with: npm test   (Node >= 22.18 reads the .ts sources directly)
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatPrice } from "../src/lib/format.ts";
import { searchProducts } from "../src/lib/productSearch.ts";

describe("formatPrice", () => {
  for (const [value, expected] of [
    [1499.99, "$1,499.99"],
    [250, "$250.00"],
    [99.5, "$99.50"],
    [1250.75, "$1,250.75"],
    ["1499.99", "$1,499.99"],
    ["1299.9", "$1,299.90"],
    [0.01, "$0.01"],
    [0, "$0.00"],
  ]) {
    it(`${JSON.stringify(value)} -> ${expected}`, () => {
      assert.equal(formatPrice(value, "USD", "en"), expected);
    });
  }

  for (const value of [null, undefined, "", "   ", NaN, "abc", Infinity]) {
    it(`no price for ${String(value) || "empty string"} (caller shows Price on Request)`, () => {
      assert.equal(formatPrice(value, "USD", "en"), null);
    });
  }

  for (const lang of ["en", "az", "ru"]) {
    for (const currency of ["USD", "AZN", "EUR"]) {
      it(`two decimals in ${lang} / ${currency}`, () => {
        assert.match(formatPrice(1250.7, currency, lang), /250[.,]70/);
      });
    }
  }

  it("works without a currency and with an invalid currency code", () => {
    assert.equal(formatPrice(5, null, "en"), "5.00");
    assert.equal(formatPrice(5, "??", "en"), "5.00 ??");
  });

  it("solution bundles and admin tables use this formatter and no other", async () => {
    const { readFile } = await import("node:fs/promises");
    for (const file of [
      "components/solutions/BundleCard.tsx",
      "app/[lang]/dashboard/admin/solutions/BundlesManager.tsx",
      "app/[lang]/dashboard/admin/solutions/BundleListEditors.tsx",
      "app/[lang]/dashboard/admin/products/ProductsTable.tsx",
      "components/ProductCard.tsx",
      "components/shop/ActiveFilterChips.tsx",
    ]) {
      const src = await readFile(new URL(`../src/${file}`, import.meta.url), "utf8");
      assert.match(src, /import \{ formatPrice \} from "@\/lib\/format"/, file);
      assert.doesNotMatch(src, /NumberFormat|FractionDigits/, file);
    }
  });
});

describe("price visibility", () => {
  it("changing a visibility setting invalidates the cached public product and solution data", async () => {
    const { readFile } = await import("node:fs/promises");
    const src = await readFile(new URL("../src/app/api/admin/settings/route.ts", import.meta.url), "utf8");
    assert.match(src, /revalidateIfOk\(res, CACHE_TAGS\.products\)/);
    assert.match(src, /revalidateIfOk\(res, CACHE_TAGS\.solutions\)/);
  });
});

describe("product status", () => {
  it("solution pages list products, so they are never served from the cache", async () => {
    const { readFile } = await import("node:fs/promises");
    const src = await readFile(new URL("../src/app/[lang]/(site)/solutions/[slug]/page.tsx", import.meta.url), "utf8");
    assert.match(src, /\/solutions\/categories\/\$\{seg\(slug\)\}`,\s+null,\s+\[CACHE_TAGS\.solutions\],\s+0,/);
  });
});

describe("part number display", () => {
  it("every customer-facing place labels the part number and hides it when missing", async () => {
    const { readFile } = await import("node:fs/promises");
    for (const file of ["ProductCard", "ProductDetail", "SearchModal", "ContactModal"]) {
      const src = await readFile(new URL(`../src/components/${file}.tsx`, import.meta.url), "utf8");
      assert.match(src, /\.sku && \([\s\S]{0,160}t\.common\.partNo/, file);
      assert.doesNotMatch(src, /\.sku\s*(\?\?|\|\|)/, file);
    }
  });
});

describe("product search with optional part numbers", () => {
  const make = (id, name, sku) => ({
    id, sku, name, names: { en: name }, descriptions: {}, brand: "Dell", category: "laptops",
    isActive: true, imageUrl: null, price: null, currency: null, stock: null, specs: [],
  });
  const products = [make("uuid-aaa", "Latitude 5440", null), make("uuid-bbb", "Precision 3660", "PN-77")];
  const ids = (q) => searchProducts(products, q, () => "Laptops").map((p) => p.id);

  it("finds a product that has no part number", () => assert.deepEqual(ids("latitude"), ["uuid-aaa"]));
  it("still finds by part number", () => assert.deepEqual(ids("pn-77"), ["uuid-bbb"]));
  it('null is not searchable as the word "null"', () => assert.deepEqual(ids("null"), []));
  it("the internal UUID is not searchable as a part number", () => assert.deepEqual(ids("uuid-aaa"), []));
});
