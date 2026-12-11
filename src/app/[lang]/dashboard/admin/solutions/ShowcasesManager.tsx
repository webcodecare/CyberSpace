"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon, Pencil, Trash2 } from "lucide-react";
import {
  useDeleteSolutionShowcaseMutation,
  useGetSolutionCategoriesQuery,
  useGetSolutionShowcasesQuery,
  useReorderSolutionShowcasesMutation,
  useUpdateSolutionShowcaseMutation,
  type SolutionShowcase,
} from "@/redux/fetchers/solution/solutionApi";
import Pagination from "@/components/dashboard/Pagination";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import ShowcaseFormDialog from "./ShowcaseFormDialog";
import { ReorderButtons, errMsg, move, pickName, Toggle } from "./shared";

const LIMIT = 100;

/** Plain-text preview of the EN (else first) description. */
const preview = (s: SolutionShowcase) =>
  pickName(s.translations, "description")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export default function ShowcasesManager({ createRequest }: { createRequest: number }) {
  const [categoryId, setCategoryId] = useState("");
  const [status, setStatus] = useState<"" | "active" | "inactive">("");
  const [page, setPage] = useState(1);

  const { data: catData } = useGetSolutionCategoriesQuery({ limit: 100 });
  const categories = catData?.data ?? [];
  const { data, isLoading, isFetching, isError } = useGetSolutionShowcasesQuery({
    categoryId: categoryId ? Number(categoryId) : undefined,
    status,
    page,
    limit: LIMIT,
  });
  const [updateShowcase] = useUpdateSolutionShowcaseMutation();
  const [deleteShowcase, { isLoading: deleting }] = useDeleteSolutionShowcaseMutation();
  const [reorder, { isLoading: reordering }] = useReorderSolutionShowcasesMutation();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SolutionShowcase | null>(null);
  const [toDelete, setToDelete] = useState<SolutionShowcase | null>(null);
  const [rowError, setRowError] = useState("");

  const showcases = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const filtered = !!status || !!categoryId;
  // Order is per category: reordering needs exactly one category, unfiltered and on one page.
  const canReorder = !!categoryId && !status && total <= LIMIT && !reordering;

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  // The header "New Showcase" button bumps createRequest.
  const lastRequest = useRef(createRequest);
  useEffect(() => {
    if (createRequest !== lastRequest.current) {
      lastRequest.current = createRequest;
      openCreate();
    }
  }, [createRequest]);

  async function toggleActive(s: SolutionShowcase) {
    setRowError("");
    try {
      await updateShowcase({ id: s.id, body: { isActive: !s.isActive } }).unwrap();
    } catch (err) {
      setRowError(errMsg(err, "Update failed."));
    }
  }

  async function moveRow(index: number, dir: -1 | 1) {
    setRowError("");
    try {
      await reorder(move(showcases, index, dir).map((s) => s.id)).unwrap();
    } catch (err) {
      setRowError(errMsg(err, "Reorder failed."));
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setRowError("");
    try {
      await deleteShowcase(toDelete.id).unwrap();
      toast.success("Showcase deleted");
    } catch (err) {
      const msg = errMsg(err, "Delete failed.");
      setRowError(msg);
      toast.error(msg);
    }
    setToDelete(null);
  }

  const cols = 5;

  return (
    <div>
      <div className="pm-card">
        <div className="pm-toolbar">
          <select
            className="pf-input"
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            style={{ maxWidth: 240 }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="pf-input"
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            style={{ maxWidth: 170 }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Disabled</option>
          </select>
          <span className="pm-toolbar__meta" aria-live="polite">
            {isFetching && !isLoading
              ? "Updating…"
              : `${total} ${total === 1 ? "showcase" : "showcases"}`}
          </span>
        </div>

        {!canReorder && showcases.length > 1 && !isLoading && (
          <p className="pm-hint" style={{ margin: "0 20px 12px" }}>
            Select a single category (no other filters) to reorder its showcases.
          </p>
        )}

        {rowError && (
          <p className="pf-alert pf-alert--error" role="alert" style={{ margin: "0 20px 12px" }}>
            {rowError}
          </p>
        )}

        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Showcase</th>
                <th>Category</th>
                <th>Active</th>
                <th className="pm-table__actions-h">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: cols }).map((__, j) => (
                      <td key={j}>
                        <span className="skel skel--sm" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={cols} className="pm-table__msg" style={{ color: "var(--red)" }}>
                    Failed to load showcases.
                  </td>
                </tr>
              ) : showcases.length === 0 ? (
                <tr>
                  <td colSpan={cols}>
                    <div className="pm-empty">
                      <span className="pm-empty__icon">
                        <ImageIcon size={26} />
                      </span>
                      <h3>{filtered ? "No showcases match your filters" : "No showcases yet"}</h3>
                      <p>
                        {filtered
                          ? "Try a different category or status."
                          : categories.length === 0
                            ? "Create a solution category first, then add showcases to it."
                            : "Add an image with a description; it appears on the category page in a zigzag layout."}
                      </p>
                      {!filtered && categories.length > 0 && (
                        <Button type="button" size="sm" onClick={openCreate}>
                          Create your first showcase
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                showcases.map((s, i) => {
                  const text = preview(s);
                  return (
                    <tr key={s.id}>
                      <td>
                        <ReorderButtons
                          index={i}
                          count={showcases.length}
                          disabled={!canReorder}
                          onMove={(d) => moveRow(i, d)}
                          label={`showcase ${i + 1}`}
                        />
                      </td>
                      <td>
                        <div className="pm-project">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img className="sc-thumb" src={s.image} alt="" loading="lazy" />
                          <div className="pm-project__text">
                            <strong className="sc-preview">{text || "—"}</strong>
                            <small>
                              {s.translations.map((t) => t.lang).join(" · ")}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pm-badge">
                          {pickName(s.category?.translations, "name") || "—"}
                        </span>
                      </td>
                      <td>
                        <Toggle
                          label={`Showcase ${i + 1} active`}
                          checked={s.isActive}
                          onChange={() => toggleActive(s)}
                        />
                      </td>
                      <td>
                        <div className="pm-actions">
                          <button
                            type="button"
                            className="pm-icon-btn"
                            title="Edit"
                            aria-label={`Edit showcase ${i + 1}`}
                            onClick={() => {
                              setEditing(s);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="pm-icon-btn pm-icon-btn--danger"
                            title="Delete"
                            aria-label={`Delete showcase ${i + 1}`}
                            onClick={() => setToDelete(s)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination page={page} limit={LIMIT} total={total} onPage={setPage} />

      <ConfirmDialog
        open={!!toDelete}
        onOpenChange={(v) => !v && setToDelete(null)}
        title="Delete this showcase?"
        description="This permanently deletes the image block and all its translations. This cannot be undone. To hide it without deleting, disable it instead."
        confirmText="Delete"
        onConfirm={confirmDelete}
        loading={deleting}
      />

      <ShowcaseFormDialog
        open={formOpen}
        showcase={editing}
        defaultCategoryId={categoryId ? Number(categoryId) : undefined}
        onOpenChange={setFormOpen}
      />
    </div>
  );
}
