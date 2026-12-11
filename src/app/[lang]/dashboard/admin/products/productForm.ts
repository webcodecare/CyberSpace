import type { CreateProductInput } from "@/redux/fetchers/product/productApi";
import type { PublicProduct } from "@/data/catalog";
import { CONTENT_LANGS, type ContentLang } from "@/components/dashboard/form/langs";

export const CURRENCIES = ["USD", "AZN", "EUR", "GBP"];

export interface TranslationForm {
  name: string;
  description: string;
}

export interface ProductFormState {
  sku: string;
  brand: string;
  category: string;
  imageUrl: string;
  price: string;
  currency: string;
  stock: string;
  EN: TranslationForm;
  AZ: TranslationForm;
  RU: TranslationForm;
}

export type ProductScalarField = keyof Omit<ProductFormState, ContentLang>;

const emptyTrans = (): TranslationForm => ({ name: "", description: "" });

export const emptyForm = (firstCategory = ""): ProductFormState => ({
  sku: "",
  brand: "",
  category: firstCategory,
  imageUrl: "",
  price: "",
  currency: "USD",
  stock: "",
  EN: emptyTrans(),
  AZ: emptyTrans(),
  RU: emptyTrans(),
});

export function productToForm(p: PublicProduct): ProductFormState {
  return {
    sku: p.sku,
    brand: p.brand ?? "",
    category: p.category,
    imageUrl: p.imageUrl ?? "",
    price: p.price != null ? String(p.price) : "",
    currency: p.currency ?? "USD",
    stock: p.stock != null ? String(p.stock) : "",
    EN: { name: p.names["en"] ?? "", description: p.descriptions["en"] ?? "" },
    AZ: { name: p.names["az"] ?? "", description: p.descriptions["az"] ?? "" },
    RU: { name: p.names["ru"] ?? "", description: p.descriptions["ru"] ?? "" },
  };
}

export function formToPayload(f: ProductFormState): CreateProductInput {
  return {
    sku: f.sku.trim(),
    brand: f.brand.trim() || undefined,
    category: f.category,
    imageUrl: f.imageUrl.trim() || null,
    price: f.price ? parseFloat(f.price) : null,
    currency: f.currency || null,
    stock: f.stock ? parseInt(f.stock) : null,
    translations: CONTENT_LANGS.filter((l) => f[l].name.trim()).map((l) => ({
      lang: l,
      name: f[l].name.trim(),
      description: f[l].description.trim() || undefined,
    })),
  };
}

/** Client-side checks run before saving; returns the first error or "". */
export function validateProduct(f: ProductFormState): string {
  if (!f.sku.trim()) return "SKU is required.";
  if (!f.category) return "Please select a category.";
  if (!f.EN.name.trim()) return "English name is required.";
  return "";
}
