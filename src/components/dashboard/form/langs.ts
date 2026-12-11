/** Content languages every multilingual admin form edits. */
export type ContentLang = "EN" | "AZ" | "RU";

export const CONTENT_LANGS: ContentLang[] = ["EN", "AZ", "RU"];

export const LANG_NAME: Record<ContentLang, string> = {
  EN: "English",
  AZ: "Azerbaijani",
  RU: "Russian",
};
