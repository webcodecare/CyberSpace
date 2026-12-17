"use client";

import { useState } from "react";
import {
  useCreateProductMutation,
  useUpdateProductMutation,
} from "@/redux/fetchers/product/productApi";
import type { Category } from "@/redux/fetchers/category/categoryApi";
import ImageUpload from "@/components/dashboard/ImageUpload";
import CategoryTreePicker from "@/components/dashboard/CategoryTreePicker";
import { CodeLangTabs } from "@/components/dashboard/form/LangTabs";
import { CONTENT_LANGS, type ContentLang } from "@/components/dashboard/form/langs";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  DialogForm,
} from "@/components/ui/dialog";
import {
  Package,
  Tag,
  CircleDollarSign,
  ImageIcon,
  FileText,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import type { PublicProduct } from "@/data/catalog";
import { apiMessage } from "@/lib/apiError";
import {
  CURRENCIES,
  emptyForm,
  formToPayload,
  productToForm,
  validateProduct,
  type ProductFormState,
  type ProductScalarField,
  type TranslationForm,
} from "./productForm";

/* ── Small layout helpers ────────────────────────────────────── */

function SectionHead({
  icon,
  label,
  first = false,
}: {
  icon: React.ReactNode;
  label: string;
  first?: boolean;
}) {
  return (
    <div className="pf-section-head" style={first ? { marginTop: 0 } : { marginTop: 24 }}>
      <span className="pf-section-icon">{icon}</span>
      <span className="pf-section-label">{label}</span>
      <span className="pf-section-line" />
    </div>
  );
}

function PfField({
  id,
  label,
  required,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="pf-field">
      <label className="pf-label" htmlFor={id}>
        {label}
        {required && (
          <span className="pf-req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

function Spinner() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      style={{ animation: "spin 0.8s linear infinite" }}
    >
      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
    </svg>
  );
}

/**
 * Add / edit product dialog. The parent remounts it (via `key`) each time it opens,
 * so the form starts from `editing` (or empty) on every open.
 * `onCancel` only closes; `onSaved` runs after the success message has been shown.
 */
export default function ProductFormDialog({
  open,
  editing,
  categories,
  onOpenChange,
  onCancel,
  onSaved,
}: {
  open: boolean;
  editing: PublicProduct | null;
  categories: Category[];
  onOpenChange: (v: boolean) => void;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [create, { isLoading: creating }] = useCreateProductMutation();
  const [update, { isLoading: updating }] = useUpdateProductMutation();

  const [form, setForm] = useState<ProductFormState>(() =>
    editing ? productToForm(editing) : emptyForm(),
  );
  const [activeLang, setActiveLang] = useState<ContentLang>("EN");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const busy = creating || updating;

  function setField(key: ProductScalarField, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }
  function setTransField(l: ContentLang, key: keyof TranslationForm, value: string) {
    setForm((prev) => ({ ...prev, [l]: { ...prev[l], [key]: value } }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const invalid = validateProduct(form);
    if (invalid) {
      setError(invalid);
      return;
    }
    try {
      const payload = formToPayload(form);
      if (editing) {
        await update({ id: editing.id, body: payload }).unwrap();
        setSuccess("Product updated successfully.");
      } else {
        await create(payload).unwrap();
        setSuccess("Product created successfully.");
      }
      setTimeout(() => {
        setSuccess("");
        onSaved();
      }, 1400);
    } catch (err: unknown) {
      setError(apiMessage(err) ?? "Save failed. Please try again.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="xl" onInteractOutside={(e) => e.preventDefault()}>
        {/* Header */}
        <DialogHeader>
          <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                flexShrink: 0,
                background: "linear-gradient(135deg, #1457d9 0%, #2f6bff 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 14px rgba(20,87,217,0.35)",
              }}
            >
              <Package size={18} color="#fff" />
            </div>
            <div>
              <DialogTitle>
                {editing ? `Edit — ${editing.name || editing.sku || "product"}` : "Add New Product"}
              </DialogTitle>
              <DialogDescription>
                {editing
                  ? "Update product details, pricing and content."
                  : "Fill in pricing, media, and multilingual content. The part number (SKU) is optional."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Form */}
        <DialogForm id="product-form" onSubmit={handleSubmit} noValidate>
          <DialogBody>
            {/* Alerts */}
            {error && (
              <div className="pf-alert pf-alert--error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                {error}
              </div>
            )}
            {success && (
              <div className="pf-alert pf-alert--success" role="status">
                <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                {success}
              </div>
            )}

            {/* ── Section 1: Basic Information ── */}
            <SectionHead first icon={<Tag size={12} />} label="Basic Information" />
            <div className="pf-grid-2">
              <PfField id="pr-sku" label="SKU / Part No (optional)">
                <input
                  id="pr-sku"
                  className="pf-input pf-input--mono"
                  value={form.sku}
                  onChange={(e) => setField("sku", e.target.value)}
                  disabled={busy || !!editing?.sku}
                  maxLength={100}
                  placeholder="e.g. SRV-DELL-001"
                  autoComplete="off"
                />
              </PfField>
              <PfField id="pr-brand" label="Brand">
                <input
                  id="pr-brand"
                  className="pf-input"
                  value={form.brand}
                  onChange={(e) => setField("brand", e.target.value)}
                  disabled={busy}
                  maxLength={100}
                  placeholder="e.g. Dell, Cisco"
                />
              </PfField>
            </div>
            <div style={{ marginTop: 14 }}>
              <PfField id="pr-category" label="Category" required>
                <CategoryTreePicker
                  id="pr-category"
                  value={form.category}
                  onChange={(slug) => setField("category", slug)}
                  categories={categories}
                  disabled={busy}
                />
              </PfField>
            </div>

            {/* ── Section 2: Pricing & Inventory ── */}
            <SectionHead icon={<CircleDollarSign size={12} />} label="Pricing & Inventory" />
            <div className="pf-grid-3">
              <PfField id="pr-price" label="Unit Price">
                <div className="pf-prefix-wrap">
                  <span className="pf-prefix">$</span>
                  <input
                    id="pr-price"
                    className="pf-input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.price}
                    onChange={(e) => setField("price", e.target.value)}
                    disabled={busy}
                    placeholder="0.00"
                  />
                </div>
              </PfField>
              <PfField id="pr-currency" label="Currency">
                <select
                  id="pr-currency"
                  className="pf-select"
                  value={form.currency}
                  onChange={(e) => setField("currency", e.target.value)}
                  disabled={busy}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </PfField>
              <PfField id="pr-stock" label="Stock Qty">
                <input
                  id="pr-stock"
                  className="pf-input"
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setField("stock", e.target.value)}
                  disabled={busy}
                  placeholder="0"
                />
              </PfField>
            </div>

            {/* ── Section 3: Product Media ── */}
            <SectionHead icon={<ImageIcon size={12} />} label="Product Media" />
            <ImageUpload
              value={form.imageUrl}
              onChange={(url) => setField("imageUrl", url)}
              disabled={busy}
              label=""
              hint="JPG, PNG or WebP · max 5 MB · recommended 800×800"
            />

            {/* ── Section 4: Product Details ── */}
            <SectionHead icon={<FileText size={12} />} label="Product Details" />

            {/* Language tabs */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 18,
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <CodeLangTabs active={activeLang} onChange={setActiveLang} ariaLabel="Language" />
              <p style={{ fontSize: ".75rem", color: "var(--muted)", margin: 0 }}>
                English name is required. AZ and RU are optional.
              </p>
            </div>

            {/* Language panels */}
            {CONTENT_LANGS.map((l) => (
              <div
                key={l}
                style={{
                  display: activeLang === l ? "flex" : "none",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                <PfField id={`pr-name-${l}`} label={`Product Name · ${l}`} required={l === "EN"}>
                  <input
                    id={`pr-name-${l}`}
                    className="pf-input"
                    value={form[l].name}
                    onChange={(e) => setTransField(l, "name", e.target.value)}
                    disabled={busy}
                    placeholder={
                      l === "EN" ? "Full product name in English" : `Name in ${l} (optional)`
                    }
                  />
                </PfField>
                <PfField label={`Description · ${l}`}>
                  <Textarea
                    rows={5}
                    value={form[l].description}
                    onChange={(e) => setTransField(l, "description", e.target.value)}
                    disabled={busy}
                    placeholder={
                      l === "EN" ? "Describe this product…" : `Description in ${l} (optional)`
                    }
                  />
                </PfField>
              </div>
            ))}
          </DialogBody>

          {/* Footer */}
          <DialogFooter>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={onCancel}
              disabled={busy}
              style={{ display: "flex", alignItems: "center", gap: 6 }}
            >
              <X size={14} />
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              className="btn btn--primary"
              disabled={busy}
              style={{ display: "flex", alignItems: "center", gap: 7, minWidth: 150 }}
            >
              {busy ? (
                <>
                  <Spinner />
                  Saving…
                </>
              ) : (
                <>
                  <Check size={14} strokeWidth={2.5} />
                  {editing ? "Save Changes" : "Create Product"}
                </>
              )}
            </button>
          </DialogFooter>
        </DialogForm>
      </DialogContent>
    </Dialog>
  );
}
