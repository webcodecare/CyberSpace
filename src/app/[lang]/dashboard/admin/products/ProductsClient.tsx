"use client";

import { useMemo, useState } from "react";
import {
  useGetAdminProductsQuery,
  useGetFeaturedIdsQuery,
  useSetFeaturedMutation,
  useDeleteProductMutation,
  useUpdateProductMutation,
} from "@/redux/fetchers/product/productApi";
import { useGetCategoriesQuery } from "@/redux/fetchers/category/categoryApi";
import { buildTree } from "@/lib/categoryTree";
import { useDeleteConfirm } from "@/lib/useDeleteConfirm";
import PageHeader from "@/components/dashboard/PageHeader";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiMessage } from "@/lib/apiError";
import type { PublicProduct } from "@/data/catalog";
import type { Dict } from "@/lib/i18n";
import ProductFormDialog from "./ProductFormDialog";
import ProductsTable, { ProductsTableSkeleton } from "./ProductsTable";

export default function ProductsClient({ t }: { t: Dict }) {
  const { data: products = [], isLoading } = useGetAdminProductsQuery();
  const [updateProduct] = useUpdateProductMutation();
  const [statusError, setStatusError] = useState("");
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const { data: categories = [] } = useGetCategoriesQuery();
  const featured = useGetFeaturedIdsQuery();
  const [setFeatured] = useSetFeaturedMutation();
  const [featuredError, setFeaturedError] = useState("");
  const catTree = useMemo(() => buildTree(categories), [categories]);
  const [deleteProduct, { isLoading: deleting }] = useDeleteProductMutation();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PublicProduct | null>(null);
  // Bumped on every open so the dialog remounts with a fresh form.
  const [formKey, setFormKey] = useState(0);

  const del = useDeleteConfirm((id: string) => deleteProduct(id).unwrap());

  function openForm(p: PublicProduct | null) {
    setEditing(p);
    setFormKey((k) => k + 1);
    setOpen(true);
  }
  const openCreate = () => openForm(null);

  function closeAndReset() {
    setOpen(false);
    setEditing(null);
  }
  function handleOpenChange(v: boolean) {
    if (!v) closeAndReset();
  }

  const featuredIds = useMemo(() => new Set(featured.data), [featured.data]);

  async function toggleFeatured(id: string, value: boolean) {
    setFeaturedError("");
    try {
      await setFeatured({ id, featured: value }).unwrap();
    } catch (err) {
      const message = (err as { data?: { error?: string } }).data?.error;
      setFeaturedError(message ?? "Could not update the homepage selection.");
    }
  }

  async function toggleActive(p: PublicProduct) {
    setStatusError("");
    setStatusBusyId(p.id);
    try {
      await updateProduct({ id: p.id, body: { isActive: !p.isActive } }).unwrap();
    } catch (err) {
      setStatusError(apiMessage(err) ?? "Could not update the product status.");
    } finally {
      setStatusBusyId(null);
    }
  }

  return (
    <div className="products-page">
      <PageHeader
        title={t.dash.products}
        subtitle={
          <>
            {t.dash.syncStatus} — {t.common.syncedFrom1C}
          </>
        }
        action={
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={openCreate}
            style={{ display: "flex", alignItems: "center", gap: 7, flexShrink: 0 }}
          >
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            >
              <line x1="12" x2="12" y1="5" y2="19" />
              <line x1="5" x2="19" y1="12" y2="12" />
            </svg>
            {t.dash.add ?? "Add Product"}
          </button>
        }
      />

      <p className="dash-featured-note">
        Tick <strong>Homepage</strong> to show a product in the Featured Products slider.
        {featured.data && ` Selected: ${featured.data.length}.`}
      </p>
      {(featured.isError || featuredError) && (
        <p className="err" role="alert">
          {featuredError || "The homepage selection could not be loaded."}
        </p>
      )}

      {statusError && (
        <p className="err" role="alert">
          {statusError}
        </p>
      )}

      {/* ── Table ── */}
      {isLoading ? (
        <ProductsTableSkeleton />
      ) : products.length === 0 ? (
        <div className="dash-empty">
          <svg
            viewBox="0 0 24 24"
            width="36"
            height="36"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            style={{ opacity: 0.3 }}
          >
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" x2="12" y1="22.08" y2="12" />
          </svg>
          <p>{t.dash.noData}</p>
          <button
            type="button"
            className="btn btn--ghost btn--sm dash-empty__cta"
            onClick={openCreate}
          >
            {t.dash.add ?? "Add Product"}
          </button>
        </div>
      ) : (
        <ProductsTable
          products={products}
          catTree={catTree}
          featuredIds={featuredIds}
          featuredReady={!!featured.data}
          deleting={deleting}
          t={t}
          onToggleFeatured={toggleFeatured}
          statusBusyId={statusBusyId}
          onToggleActive={toggleActive}
          onEdit={openForm}
          onDelete={del.prompt}
        />
      )}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={del.open}
        onOpenChange={del.setOpen}
        title="Delete this product?"
        description="This action cannot be undone."
        confirmText="Delete"
        onConfirm={del.confirm}
        loading={deleting}
      />

      {/* ── Add / Edit modal ── */}
      <ProductFormDialog
        key={formKey}
        open={open}
        editing={editing}
        categories={categories}
        onOpenChange={handleOpenChange}
        onCancel={() => setOpen(false)}
        onSaved={closeAndReset}
      />
    </div>
  );
}
