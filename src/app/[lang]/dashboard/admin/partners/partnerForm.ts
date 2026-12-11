import type { Partner, CreatePartnerInput } from "@/redux/fetchers/partner/partnerApi";
import type { ContentLang } from "@/components/dashboard/form/langs";

export const emptyForm = (): CreatePartnerInput => ({
  name: "",
  logoUrl: "",
  websiteUrl: "",
  descEN: "",
  descAZ: "",
  descRU: "",
  categoryEN: "",
  categoryAZ: "",
  categoryRU: "",
  suppliesEN: "",
  suppliesAZ: "",
  suppliesRU: "",
  isActive: true,
  order: 0,
});

export function partnerToForm(p: Partner): CreatePartnerInput {
  return {
    name: p.name,
    logoUrl: p.logoUrl ?? "",
    websiteUrl: p.websiteUrl ?? "",
    descEN: p.descEN ?? "",
    descAZ: p.descAZ ?? "",
    descRU: p.descRU ?? "",
    categoryEN: p.categoryEN ?? "",
    categoryAZ: p.categoryAZ ?? "",
    categoryRU: p.categoryRU ?? "",
    suppliesEN: p.suppliesEN ?? "",
    suppliesAZ: p.suppliesAZ ?? "",
    suppliesRU: p.suppliesRU ?? "",
    isActive: p.isActive,
    order: p.order,
  };
}

export function cleanPayload(form: CreatePartnerInput): CreatePartnerInput {
  return {
    name: form.name.trim(),
    logoUrl: form.logoUrl?.trim() || null,
    websiteUrl: form.websiteUrl?.trim() || null,
    descEN: form.descEN?.trim() || null,
    descAZ: form.descAZ?.trim() || null,
    descRU: form.descRU?.trim() || null,
    categoryEN: form.categoryEN?.trim() || null,
    categoryAZ: form.categoryAZ?.trim() || null,
    categoryRU: form.categoryRU?.trim() || null,
    suppliesEN: form.suppliesEN?.trim() || null,
    suppliesAZ: form.suppliesAZ?.trim() || null,
    suppliesRU: form.suppliesRU?.trim() || null,
    isActive: form.isActive,
    order: form.order,
  };
}

export const descKey = (l: ContentLang) => `desc${l}` as keyof CreatePartnerInput;
export const categoryKey = (l: ContentLang) => `category${l}` as keyof CreatePartnerInput;
export const suppliesKey = (l: ContentLang) => `supplies${l}` as keyof CreatePartnerInput;

/** Host name of a partner website, tolerating values saved without a scheme. */
export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    try {
      return new URL(`https://${url}`).hostname;
    } catch {
      return url;
    }
  }
}
