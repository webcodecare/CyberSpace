import type { Category, CreateCategoryInput } from "@/redux/fetchers/category/categoryApi";

export interface CategoryFormState {
  parentId: string; // "" = root
  slug: string;
  nameEN: string;
  nameAZ: string;
  nameRU: string;
  imageUrl: string;
  isActive: boolean;
  order: string;
}

export const emptyForm = (parentId = ""): CategoryFormState => ({
  parentId,
  slug: "",
  nameEN: "",
  nameAZ: "",
  nameRU: "",
  imageUrl: "",
  isActive: true,
  order: "0",
});

export function categoryToForm(c: Category): CategoryFormState {
  return {
    parentId: c.parentId == null ? "" : String(c.parentId),
    slug: c.slug,
    nameEN: c.nameEN,
    nameAZ: c.nameAZ,
    nameRU: c.nameRU,
    imageUrl: c.imageUrl ?? "",
    isActive: c.isActive,
    order: String(c.order),
  };
}

export function formToPayload(f: CategoryFormState): CreateCategoryInput {
  return {
    parentId: f.parentId ? Number(f.parentId) : null,
    slug: f.slug.trim().toLowerCase().replace(/\s+/g, "-"),
    nameEN: f.nameEN.trim(),
    nameAZ: f.nameAZ.trim(),
    nameRU: f.nameRU.trim(),
    imageUrl: f.imageUrl.trim() || null,
    isActive: f.isActive,
    order: f.order ? parseInt(f.order, 10) : 0,
  };
}
