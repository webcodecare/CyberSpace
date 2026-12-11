"use client";

import { useMemo, useState } from "react";
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  type Category,
} from "@/redux/fetchers/category/categoryApi";
import { flattenTree, subtreeIds, type CategoryNode } from "@/lib/categoryTree";
import ImageUpload from "@/components/dashboard/ImageUpload";
import IconDialogHeader from "@/components/dashboard/IconDialogHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Layers } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import { apiMessage } from "@/lib/apiError";
import type { Dict } from "@/lib/i18n";
import { categoryToForm, emptyForm, formToPayload, type CategoryFormState } from "./categoryForm";

/**
 * Add / edit category dialog. The parent remounts it (via `key`) on every open, so the
 * form starts from `editing`, or empty under `initialParentId`.
 * `update` / `updating` come from the parent so the list and the form share one mutation.
 */
export default function CategoryFormDialog({
  open,
  editing,
  initialParentId,
  tree,
  nodeById,
  update,
  updating,
  t,
  onOpenChange,
  onCancel,
  onSaved,
}: {
  open: boolean;
  editing: Category | null;
  initialParentId: string;
  tree: CategoryNode[];
  nodeById: Map<number, CategoryNode>;
  update: ReturnType<typeof useUpdateCategoryMutation>[0];
  updating: boolean;
  t: Dict;
  onOpenChange: (v: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [create, { isLoading: creating }] = useCreateCategoryMutation();

  const [form, setForm] = useState<CategoryFormState>(() =>
    editing ? categoryToForm(editing) : emptyForm(initialParentId),
  );
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Parent choices: every category except the one being edited and its descendants (no cycles).
  const parentOptions = useMemo(() => {
    const self = editing ? nodeById.get(editing.id) : undefined;
    const blocked = new Set(self ? subtreeIds(self) : editing ? [editing.id] : []);
    return flattenTree(tree).filter(({ node }) => !blocked.has(node.id));
  }, [tree, nodeById, editing]);

  function setField<K extends keyof CategoryFormState>(key: K, value: CategoryFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.slug.trim()) return setError("Slug is required.");
    if (!form.nameEN.trim()) return setError("English name is required.");
    try {
      const payload = formToPayload(form);
      if (editing) {
        await update({ id: editing.id, body: payload }).unwrap();
        setSuccess("Updated!");
      } else {
        await create(payload).unwrap();
        setSuccess("Created!");
      }
      setTimeout(() => {
        setSuccess("");
        onSaved();
      }, 900);
    } catch (err: unknown) {
      setError(apiMessage(err) ?? "Save failed. Please try again.");
    }
  }

  const busy = creating || updating;
  const parentNode = form.parentId ? nodeById.get(Number(form.parentId)) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onInteractOutside={(e) => e.preventDefault()}>
        <IconDialogHeader
          tone="green"
          icon={<Layers size={20} strokeWidth={2} color="#fff" />}
          title={editing ? "Edit category" : parentNode ? "Add subcategory" : "Add category"}
          description={
            parentNode && !editing
              ? `Inside “${parentNode.nameEN}”.`
              : "Set parent, slug, multilingual names, image and sort order."
          }
        />

        <DialogForm id="category-form" onSubmit={handleSubmit} noValidate>
          <DialogBody>
            {error && (
              <p className="pf-alert pf-alert--error" role="alert">
                {error}
              </p>
            )}
            {success && <p className="pf-alert pf-alert--success">{success}</p>}

            <div className="pf-field" style={{ marginBottom: 12 }}>
              <label htmlFor="cat-parent" className="pf-label">
                Parent category
              </label>
              <select
                id="cat-parent"
                className="pf-input"
                value={form.parentId}
                onChange={(e) => setField("parentId", e.target.value)}
                disabled={busy}
              >
                <option value="">— None (top level) —</option>
                {parentOptions.map(({ node, depth }) => (
                  <option key={node.id} value={node.id}>
                    {"  ".repeat(depth)}
                    {depth > 0 ? "↳ " : ""}
                    {node.nameEN}
                  </option>
                ))}
              </select>
            </div>

            <div className="pf-field" style={{ marginBottom: 12 }}>
              <label htmlFor="cat-slug" className="pf-label">
                Slug *{" "}
                <span
                  style={{ fontWeight: 400, fontSize: ".72rem", color: "#8899aa", marginLeft: 4 }}
                >
                  (unique across all categories; products reference it)
                </span>
              </label>
              <Input
                id="cat-slug"
                value={form.slug}
                onChange={(e) => setField("slug", e.target.value)}
                disabled={busy}
                maxLength={80}
                placeholder="e.g. rack-servers"
                className="pf-input"
              />
            </div>

            <div className="pf-grid-3" style={{ marginBottom: 12 }}>
              {(
                [
                  ["nameEN", "Name EN *"],
                  ["nameAZ", "Name AZ"],
                  ["nameRU", "Name RU"],
                ] as const
              ).map(([key, label]) => (
                <div className="pf-field" key={key}>
                  <label htmlFor={`cat-${key}`} className="pf-label">
                    {label}
                  </label>
                  <Input
                    id={`cat-${key}`}
                    value={form[key]}
                    onChange={(e) => setField(key, e.target.value)}
                    disabled={busy}
                    maxLength={100}
                    className="pf-input"
                  />
                </div>
              ))}
            </div>

            <ImageUpload
              value={form.imageUrl}
              onChange={(url) => setField("imageUrl", url)}
              disabled={busy}
              label="Category Image / Icon"
              hint="PNG or SVG recommended"
            />

            <div className="pf-grid-2" style={{ marginTop: 12 }}>
              <div className="pf-field">
                <label htmlFor="cat-order" className="pf-label">
                  {t.dash.formOrder ?? "Order"}
                </label>
                <Input
                  id="cat-order"
                  type="number"
                  min="0"
                  value={form.order}
                  onChange={(e) => setField("order", e.target.value)}
                  disabled={busy}
                  className="pf-input"
                />
              </div>
              <div
                className="pf-field"
                style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 20 }}
              >
                <input
                  id="cat-active"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField("isActive", e.target.checked)}
                  disabled={busy}
                  style={{ width: 16, height: 16 }}
                />
                <label htmlFor="cat-active" className="pf-label" style={{ marginBottom: 0 }}>
                  {t.dash.formActive ?? "Active"}
                </label>
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" disabled={busy}>
              {busy ? "Saving…" : editing ? t.dash.save : "Create"}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
