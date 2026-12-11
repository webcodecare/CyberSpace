"use client";

import { useState } from "react";
import {
  useCreatePartnerMutation,
  useUpdatePartnerMutation,
  type Partner,
  type CreatePartnerInput,
} from "@/redux/fetchers/partner/partnerApi";
import ImageUpload from "@/components/dashboard/ImageUpload";
import IconDialogHeader from "@/components/dashboard/IconDialogHeader";
import { CodeLangTabs } from "@/components/dashboard/form/LangTabs";
import { CONTENT_LANGS, type ContentLang } from "@/components/dashboard/form/langs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Handshake } from "lucide-react";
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
  categoryKey,
  cleanPayload,
  descKey,
  emptyForm,
  partnerToForm,
  suppliesKey,
} from "./partnerForm";

/**
 * Create / edit partner dialog. The parent remounts it (via `key`) on every open,
 * so the form starts from `editing` (or empty).
 */
export default function PartnerFormDialog({
  open,
  editing,
  t,
  onOpenChange,
  onCancel,
  onSaved,
}: {
  open: boolean;
  editing: Partner | null;
  t: Dict;
  onOpenChange: (v: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [create, { isLoading: creating }] = useCreatePartnerMutation();
  const [update, { isLoading: updating }] = useUpdatePartnerMutation();

  const [form, setForm] = useState<CreatePartnerInput>(() =>
    editing ? partnerToForm(editing) : emptyForm(),
  );
  const [activeLang, setActiveLang] = useState<ContentLang>("EN");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const busy = creating || updating;

  function set<K extends keyof CreatePartnerInput>(key: K, value: CreatePartnerInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function setLangField(key: keyof CreatePartnerInput, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!form.name.trim()) {
      setError("Name is required.");
      return;
    }
    try {
      const payload = cleanPayload(form);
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
      <DialogContent size="wide" onInteractOutside={(e) => e.preventDefault()}>
        <IconDialogHeader
          tone="cyan"
          icon={<Handshake size={20} strokeWidth={2} color="#fff" />}
          title={<>{editing ? (t.dash.edit ?? "Edit") : (t.dash.add ?? "Add")} Partner</>}
          description="Partner details and multilingual description."
        />

        <DialogForm id="partner-form" onSubmit={handleSubmit} noValidate>
          <DialogBody>
            {error && (
              <p className="pf-alert pf-alert--error" role="alert">
                {error}
              </p>
            )}
            {success && <p className="notice notice--ok mb-3">{success}</p>}

            <div className="pf-field" style={{ marginBottom: 12 }}>
              <label htmlFor="p-name" className="pf-label">
                Name *
              </label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                disabled={busy}
                maxLength={200}
                className="pf-input"
              />
            </div>

            <ImageUpload
              value={form.logoUrl ?? ""}
              onChange={(url) => set("logoUrl", url)}
              disabled={busy}
              label="Logo"
              hint="PNG or SVG on white/transparent background"
            />

            <div className="pf-field" style={{ marginTop: 12 }}>
              <label htmlFor="p-websiteUrl" className="pf-label">
                Website
              </label>
              <Input
                id="p-websiteUrl"
                type="url"
                value={form.websiteUrl ?? ""}
                onChange={(e) => set("websiteUrl", e.target.value)}
                disabled={busy}
                placeholder="https://partner.com"
                className="pf-input"
              />
            </div>

            <CodeLangTabs active={activeLang} onChange={setActiveLang} style={{ marginTop: 16 }} />

            {CONTENT_LANGS.map((l) => (
              <div
                key={l}
                className="pf-field"
                style={{ display: activeLang === l ? "flex" : "none", marginTop: 8 }}
              >
                <label htmlFor={`p-desc-${l}`} className="pf-label">
                  Description {l}
                </label>
                <textarea
                  id={`p-desc-${l}`}
                  rows={4}
                  className="pf-textarea"
                  value={(form[descKey(l)] as string) ?? ""}
                  onChange={(e) => setLangField(descKey(l), e.target.value)}
                  disabled={busy}
                  placeholder={`What the company does (${l})…`}
                />
                <label htmlFor={`p-cat-${l}`} className="pf-label" style={{ marginTop: 10 }}>
                  Category {l}
                </label>
                <Input
                  id={`p-cat-${l}`}
                  className="pf-input"
                  value={(form[categoryKey(l)] as string) ?? ""}
                  onChange={(e) => setLangField(categoryKey(l), e.target.value)}
                  disabled={busy}
                  maxLength={80}
                  placeholder={`e.g. Equipment, Energy, Software (${l})`}
                />
                <label htmlFor={`p-sup-${l}`} className="pf-label" style={{ marginTop: 10 }}>
                  Supplies to CyberSpace {l}
                </label>
                <textarea
                  id={`p-sup-${l}`}
                  rows={3}
                  className="pf-textarea"
                  value={(form[suppliesKey(l)] as string) ?? ""}
                  onChange={(e) => setLangField(suppliesKey(l), e.target.value)}
                  disabled={busy}
                  placeholder={`What this partner supplies to CyberSpace (${l})…`}
                />
              </div>
            ))}

            <div className="pf-grid-2" style={{ marginTop: 16 }}>
              <div className="pf-field">
                <label htmlFor="p-order" className="pf-label">
                  {t.dash.formOrder ?? "Order"}
                </label>
                <Input
                  id="p-order"
                  type="number"
                  value={String(form.order)}
                  onChange={(e) => set("order", parseInt(e.target.value) || 0)}
                  disabled={busy}
                  className="pf-input"
                />
              </div>
              <div className="pf-field">
                <label htmlFor="p-active" className="pf-label">
                  {t.dash.formActive ?? "Active"}
                </label>
                <div className="dash-check-wrap">
                  <input
                    id="p-active"
                    type="checkbox"
                    className="dash-check"
                    checked={form.isActive}
                    onChange={(e) => set("isActive", e.target.checked)}
                    disabled={busy}
                  />
                  <span style={{ fontSize: ".875rem", color: "var(--text)" }}>
                    {form.isActive ? "Partner is visible" : "Partner is hidden"}
                  </span>
                </div>
              </div>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" form="partner-form" disabled={busy}>
              {busy ? "Saving…" : editing ? t.dash.save : "Create Partner"}
            </Button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
