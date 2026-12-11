"use client";

import { Button } from "@/components/ui/button";
import DashThumb from "@/components/dashboard/DashThumb";
import { pathTo, type CategoryNode } from "@/lib/categoryTree";
import type { PublicProduct } from "@/data/catalog";
import type { Dict } from "@/lib/i18n";

/** Placeholder rows shown while the product list loads. */
export function ProductsTableSkeleton() {
  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>SKU</th>
            <th>Name</th>
            <th>Brand</th>
            <th>Category</th>
            <th>Stock</th>
            <th>Price</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i}>
              <td>
                <span className="skel skel--thumb" />
              </td>
              <td>
                <span className="skel skel--md" style={{ width: 70 }} />
              </td>
              <td>
                <span className="skel skel--md" style={{ width: "80%" }} />
              </td>
              <td>
                <span className="skel skel--sm" style={{ width: 60 }} />
              </td>
              <td>
                <span className="skel skel--badge" />
              </td>
              <td>
                <span className="skel skel--sm" style={{ width: 30 }} />
              </td>
              <td>
                <span className="skel skel--sm" style={{ width: 60 }} />
              </td>
              <td>
                <span className="skel skel--badge" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Category pill: leaf name, full path in the tooltip. */
function CategoryPill({ tree, slug }: { tree: CategoryNode[]; slug: string }) {
  const path = pathTo(tree, slug);
  const name = path.length ? path[path.length - 1].nameEN : slug;
  const full = path.length ? path.map((n) => n.nameEN).join(" › ") : slug;
  return (
    <span className="dash-pill" title={full}>
      {name}
    </span>
  );
}

export default function ProductsTable({
  products,
  catTree,
  featuredIds,
  featuredReady,
  deleting,
  t,
  onToggleFeatured,
  onEdit,
  onDelete,
}: {
  products: PublicProduct[];
  catTree: CategoryNode[];
  featuredIds: Set<string>;
  /** False until the homepage selection has loaded; the checkboxes stay disabled until then. */
  featuredReady: boolean;
  deleting: boolean;
  t: Dict;
  onToggleFeatured: (id: string, value: boolean) => void;
  onEdit: (p: PublicProduct) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="dash-table-wrap">
      <table className="dash-table">
        <thead>
          <tr>
            <th>Image</th>
            <th>SKU</th>
            <th>{t.dash.name}</th>
            <th>{t.common.brand}</th>
            <th>{t.common.category}</th>
            <th>{t.product.stock}</th>
            <th>{t.product.price}</th>
            <th>Homepage</th>
            <th>{t.dash.actions}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>
                <DashThumb src={p.imageUrl} alt={p.name} />
              </td>
              <td style={{ maxWidth: 160 }}>
                <code
                  className="dash-code"
                  style={{
                    display: "block",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                  title={p.sku}
                >
                  {p.sku}
                </code>
              </td>
              <td>
                <span className="dash-name">{p.name}</span>
              </td>
              <td>{p.brand || "—"}</td>
              <td>
                <CategoryPill tree={catTree} slug={p.category} />
              </td>
              <td>{p.stock ?? "—"}</td>
              <td style={{ whiteSpace: "nowrap" }}>
                {p.price != null ? `${p.price} ${p.currency ?? ""}` : "—"}
              </td>
              <td>
                <input
                  type="checkbox"
                  className="dash-featured-check"
                  checked={featuredIds.has(p.id)}
                  disabled={!featuredReady}
                  onChange={(e) => onToggleFeatured(p.id, e.target.checked)}
                  aria-label={`Show ${p.name} on the homepage`}
                />
              </td>
              <td>
                <div className="dash-actions">
                  <Button type="button" variant="outline" size="sm" onClick={() => onEdit(p)}>
                    {t.dash.edit ?? "Edit"}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={deleting}
                    onClick={() => onDelete(p.id)}
                  >
                    {t.dash.delete ?? "Delete"}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
