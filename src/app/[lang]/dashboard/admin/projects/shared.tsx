/** URL-safe slug from a name; Azerbaijani ə / ı do not decompose, so they are mapped by hand. */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ə/g, "e")
    .replace(/ı/g, "i")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export { errMsg } from "@/lib/apiError";
export { Field } from "@/components/dashboard/form/Field";
