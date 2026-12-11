"use client";

import { useState } from "react";
import {
  useCreateNewsMutation,
  useUpdateNewsMutation,
  type NewsItem,
} from "@/redux/fetchers/news/newsApi";
import ImageUpload from "@/components/dashboard/ImageUpload";
import IconDialogHeader from "@/components/dashboard/IconDialogHeader";
import { CodeLangTabs } from "@/components/dashboard/form/LangTabs";
import { CONTENT_LANGS, type ContentLang } from "@/components/dashboard/form/langs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Newspaper } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import { apiMessage } from "@/lib/apiError";
import type { Dict } from "@/lib/i18n";
import {
  emptyForm,
  formToPayload,
  itemToForm,
  type NewsFormState,
  type NewsScalarField,
  type NewsTranslationForm,
} from "./newsForm";

/**
 * Create / edit article dialog. The parent remounts it (via `key`) on every open,
 * so the form starts from `editing` (or empty).
 */
export default function NewsFormDialog({
  open,
  editing,
  t,
  onOpenChange,
  onCancel,
  onSaved,
}: {
  open: boolean;
  editing: NewsItem | null;
  t: Dict;
  onOpenChange: (v: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [create, { isLoading: creating }] = useCreateNewsMutation();
  const [update, { isLoading: updating }] = useUpdateNewsMutation();

  const [form, setForm] = useState<NewsFormState>(() =>
    editing ? itemToForm(editing) : emptyForm(),
  );
  const [activeLang, setActiveLang] = useState<ContentLang>("EN");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const busy = creating || updating;

  function setField(key: NewsScalarField, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function setTransField(l: ContentLang, key: keyof NewsTranslationForm, value: string) {
    setForm((prev) => ({ ...prev, [l]: { ...prev[l], [key]: value } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.slug.trim()) {
      setError("Slug is required.");
      return;
    }
    if (!form.EN.title.trim()) {
      setError("English title is required.");
      return;
    }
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
      }, 1200);
    } catch (err: unknown) {
      setError(apiMessage(err) ?? "Save failed. Please try again.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" onInteractOutside={(e) => e.preventDefault()}>
        <IconDialogHeader
          tone="amber"
          icon={<Newspaper size={20} strokeWidth={2} color="#fff" />}
          title={editing ? "Edit Article" : "New Article"}
          description="Fill in article content for each language tab."
        />

        <DialogForm id="news-form" onSubmit={handleSubmit} noValidate>
          <DialogBody>
            {error && (
              <p className="pf-alert pf-alert--error" role="alert">
                {error}
              </p>
            )}
            {success && <p className="notice notice--ok mb-3">{success}</p>}

            <div className="pf-grid-2" style={{ marginBottom: 16 }}>
              <div className="pf-field">
                <label htmlFor="n-slug" className="pf-label">
                  Slug *
                </label>
                <Input
                  id="n-slug"
                  value={form.slug}
                  onChange={(e) =>
                    setField("slug", e.target.value.toLowerCase().replace(/\s+/g, "-"))
                  }
                  disabled={busy || !!editing}
                  placeholder="my-article-slug"
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="n-authorName" className="pf-label">
                  Author
                </label>
                <Input
                  id="n-authorName"
                  value={form.authorName}
                  onChange={(e) => setField("authorName", e.target.value)}
                  disabled={busy}
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="n-status" className="pf-label">
                  Status
                </label>
                <select
                  id="n-status"
                  className="pf-select"
                  value={form.status}
                  onChange={(e) => setField("status", e.target.value as "DRAFT" | "PUBLISHED")}
                  disabled={busy}
                >
                  <option value="DRAFT">{t.dash.draft ?? "Draft"}</option>
                  <option value="PUBLISHED">{t.dash.published ?? "Published"}</option>
                </select>
              </div>
              <div className="pf-field">
                <label htmlFor="n-publishedAt" className="pf-label">
                  Publish Date
                </label>
                <Input
                  id="n-publishedAt"
                  type="date"
                  value={form.publishedAt}
                  onChange={(e) => setField("publishedAt", e.target.value)}
                  disabled={busy}
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="n-order" className="pf-label">
                  {t.dash.formOrder ?? "Order"}
                </label>
                <Input
                  id="n-order"
                  type="number"
                  value={form.order}
                  onChange={(e) => setField("order", e.target.value)}
                  disabled={busy}
                  className="pf-input"
                />
              </div>
            </div>

            <CodeLangTabs active={activeLang} onChange={setActiveLang} style={{ marginTop: 4 }} />

            {CONTENT_LANGS.map((l) => (
              <div
                key={l}
                style={{
                  display: activeLang === l ? "flex" : "none",
                  flexDirection: "column",
                  gap: 12,
                  marginTop: 12,
                }}
              >
                <div className="pf-field">
                  <label className="pf-label">
                    Title {l} {l === "EN" ? "*" : ""}
                  </label>
                  <Input
                    value={form[l].title}
                    onChange={(e) => setTransField(l, "title", e.target.value)}
                    disabled={busy}
                    className="pf-input"
                  />
                </div>
                <div className="pf-field">
                  <label className="pf-label">Excerpt {l}</label>
                  <textarea
                    rows={2}
                    className="pf-textarea"
                    value={form[l].excerpt}
                    onChange={(e) => setTransField(l, "excerpt", e.target.value)}
                    disabled={busy}
                  />
                </div>
                <div className="pf-field">
                  <label className="pf-label">Body {l}</label>
                  <textarea
                    rows={8}
                    className="pf-textarea"
                    value={form[l].body}
                    onChange={(e) => setTransField(l, "body", e.target.value)}
                    disabled={busy}
                    placeholder={`Full article text in ${l}…`}
                  />
                </div>
              </div>
            ))}

            <div style={{ marginTop: 16 }}>
              <ImageUpload
                value={form.imageUrl}
                onChange={(url) => setField("imageUrl", url)}
                disabled={busy}
                label="Cover Image"
                hint="JPG, PNG or WebP · recommended 1200×630"
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" form="news-form" disabled={busy}>
              {busy ? "Saving…" : editing ? t.dash.save : "Create Article"}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
