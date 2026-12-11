import type { NewsItem, CreateNewsInput } from "@/redux/fetchers/news/newsApi";
import { CONTENT_LANGS, type ContentLang } from "@/components/dashboard/form/langs";

export interface NewsTranslationForm {
  title: string;
  excerpt: string;
  body: string;
}

export interface NewsFormState {
  slug: string;
  imageUrl: string;
  authorName: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string;
  order: string;
  EN: NewsTranslationForm;
  AZ: NewsTranslationForm;
  RU: NewsTranslationForm;
}

export type NewsScalarField = keyof Omit<NewsFormState, ContentLang>;

const emptyTrans = (): NewsTranslationForm => ({ title: "", excerpt: "", body: "" });

export const emptyForm = (): NewsFormState => ({
  slug: "",
  imageUrl: "",
  authorName: "",
  status: "DRAFT",
  publishedAt: "",
  order: "0",
  EN: emptyTrans(),
  AZ: emptyTrans(),
  RU: emptyTrans(),
});

export function itemToForm(item: NewsItem): NewsFormState {
  const byLang = (l: ContentLang): NewsTranslationForm => {
    const tr = item.translations.find((t) => t.lang === l);
    return { title: tr?.title ?? "", excerpt: tr?.excerpt ?? "", body: tr?.body ?? "" };
  };
  return {
    slug: item.slug,
    imageUrl: item.imageUrl ?? "",
    authorName: item.authorName ?? "",
    status: item.status,
    publishedAt: item.publishedAt ? item.publishedAt.slice(0, 10) : "",
    order: String(item.order ?? 0),
    EN: byLang("EN"),
    AZ: byLang("AZ"),
    RU: byLang("RU"),
  };
}

export function formToPayload(f: NewsFormState): CreateNewsInput {
  const translations = CONTENT_LANGS.filter((l) => f[l].title.trim()).map((l) => ({
    lang: l,
    title: f[l].title.trim(),
    excerpt: f[l].excerpt.trim(),
    body: f[l].body.trim(),
  }));
  return {
    slug: f.slug.trim(),
    imageUrl: f.imageUrl.trim() || undefined,
    authorName: f.authorName.trim() || undefined,
    status: f.status,
    publishedAt: f.publishedAt ? new Date(f.publishedAt).toISOString() : undefined,
    order: parseInt(f.order) || 0,
    translations,
  };
}
