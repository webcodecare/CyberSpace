"use client";

import { useMemo, useState } from "react";
import {
  useGetCategoriesQuery,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
  type Category,
} from "@/redux/fetchers/category/categoryApi";
import { buildTree, flattenTree } from "@/lib/categoryTree";
import PageHeader from "@/components/dashboard/PageHeader";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { apiMessage } from "@/lib/apiError";
import type { Dict } from "@/lib/i18n";
import CategoryFormDialog from "./CategoryFormDialog";
import CategoryTreeItem, { type CategoryTreeContext } from "./CategoryTreeItem";

const errMsg = (err: unknown, fallback: string) => apiMessage(err) ?? fallback;

export default function CategoriesClient({ t }: { t: Dict }) {
  const { data: categories = [], isLoading } = useGetCategoriesQuery();
  const [update, { isLoading: updating }] = useUpdateCategoryMutation();
  const [deleteCategory, { isLoading: deleting }] = useDeleteCategoryMutation();

  const tree = useMemo(() => buildTree(categories), [categories]);
  const nodeById = useMemo(
    () => new Map(flattenTree(tree).map(({ node }) => [node.id, node])),
    [tree],
  );

  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [initialParentId, setInitialParentId] = useState("");
  // Bumped on every open so the dialog remounts with a fresh form.
  const [formKey, setFormKey] = useState(0);
  const [listError, setListError] = useState("");

  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);

  // While searching: keep matches plus their ancestors, and show everything expanded.
  const query = search.trim().toLowerCase();
  const visibleIds = useMemo(() => {
    if (!query) return null;
    const keep = new Set<number>();
    for (const c of categories) {
      const hit = [c.slug, c.nameEN, c.nameAZ, c.nameRU].some((v) =>
        v.toLowerCase().includes(query),
      );
      if (!hit) continue;
      for (let cur: Category | undefined = c; cur && !keep.has(cur.id);) {
        keep.add(cur.id);
        cur = cur.parentId == null ? undefined : nodeById.get(cur.parentId);
      }
    }
    return keep;
  }, [query, categories, nodeById]);

  function toggle(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function expandAll() {
    setExpanded(
      new Set(
        flattenTree(tree)
          .filter(({ node }) => node.children.length)
          .map(({ node }) => node.id),
      ),
    );
  }
  function collapseAll() {
    setExpanded(new Set());
  }

  function openForm(c: Category | null, parentId = "") {
    setEditing(c);
    setInitialParentId(parentId);
    setFormKey((k) => k + 1);
    setOpen(true);
  }
  function openCreate(parentId?: number) {
    openForm(null, parentId ? String(parentId) : "");
    if (parentId) setExpanded((prev) => new Set(prev).add(parentId));
  }
  function closeAndReset() {
    setOpen(false);
    setEditing(null);
  }

  async function toggleActive(c: Category) {
    setListError("");
    try {
      await update({ id: c.id, body: { isActive: !c.isActive } }).unwrap();
    } catch (err) {
      setListError(errMsg(err, "Update failed."));
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setListError("");
    try {
      await deleteCategory(pendingDelete.id).unwrap();
    } catch (err) {
      setListError(errMsg(err, "Delete failed."));
    }
    setPendingDelete(null);
  }

  const treeCtx: CategoryTreeContext = {
    visibleIds,
    expanded,
    updating,
    t,
    onToggleExpand: toggle,
    onToggleActive: toggleActive,
    onAddChild: openCreate,
    onEdit: (c) => openForm(c),
    onDelete: setPendingDelete,
  };

  return (
    <div>
      <PageHeader
        title={t.dash.categories ?? "Categories"}
        subtitle="Organize categories as a tree with unlimited nesting. Names are multilingual."
        action={
          <Button type="button" size="sm" onClick={() => openCreate()} style={{ flexShrink: 0 }}>
            + Add Category
          </Button>
        }
      />

      <div className="dash-toolbar">
        <input
          className="dash-search"
          type="search"
          placeholder="Search name or slug…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search categories"
        />
        <div className="dash-filters">
          <button type="button" className="dash-filter-btn" onClick={expandAll}>
            Expand all
          </button>
          <button type="button" className="dash-filter-btn" onClick={collapseAll}>
            Collapse all
          </button>
        </div>
      </div>

      {listError && (
        <p className="pf-alert pf-alert--error" role="alert">
          {listError}
        </p>
      )}

      {isLoading ? (
        <div className="ctree">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ctree__row">
              <span className="skel skel--thumb" />
              <span className="skel skel--md" style={{ width: "40%" }} />
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="dash-empty">
          <p>{t.dash.noData}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="dash-empty__cta"
            onClick={() => openCreate()}
          >
            + Add Category
          </Button>
        </div>
      ) : visibleIds && visibleIds.size === 0 ? (
        <div className="dash-empty">
          <p>No categories match “{search}”.</p>
        </div>
      ) : (
        <ul className="ctree">
          {tree.map((n) => (
            <CategoryTreeItem key={n.id} node={n} ctx={treeCtx} />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(v) => !v && setPendingDelete(null)}
        title={`Delete “${pendingDelete?.nameEN ?? ""}”?`}
        description="This action cannot be undone. A category that still has subcategories cannot be deleted."
        confirmText="Delete"
        onConfirm={handleConfirmDelete}
        loading={deleting}
      />

      <CategoryFormDialog
        key={formKey}
        open={open}
        editing={editing}
        initialParentId={initialParentId}
        tree={tree}
        nodeById={nodeById}
        update={update}
        updating={updating}
        t={t}
        onOpenChange={(v) => !v && closeAndReset()}
        onCancel={() => setOpen(false)}
        onSaved={closeAndReset}
      />
    </div>
  );
}
