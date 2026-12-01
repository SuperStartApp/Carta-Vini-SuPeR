import type { NewsletterSettings } from "./newsletter";
export type SpecialText = { title_it: string; title_en?: string; description_it?: string; description_en?: string };
export type CatalogWine = { id?: string; name: string; winery: string; vintage?: number; volume_ml?: number;
  appellation?: string; appellation_detail?: string; nose_it?: string; nose_en?: string; palate_it?: string; palate_en?: string;
  image_url?: string; alcohol_pct?: number; region_it?: string; region_en?: string; grapes?: { name: string; percentage?: number }[] };
export type SpecialItem = SpecialText & { id: string; kind: "dish" | "wine" | "text"; wine_id?: string; wine?: CatalogWine; allergens: number[] };
export type SpecialGroup = SpecialText & { id: string; items: SpecialItem[] };
export type SpecialMenu = SpecialText & { id: string; active: boolean; price?: number | string; price_label_it?: string; price_label_en?: string;
  inclusions_it?: string; inclusions_en?: string; groups: SpecialGroup[] };
export type BookingKind = "web" | "whatsapp" | "phone" | "email";
export type SpecialOccasion = SpecialText & { id: string; slug: string; revision: number; active: boolean; position: number;
  valid_from?: string; valid_until?: string; publish_from?: string; publish_until?: string;
  conditions_it?: string; conditions_en?: string; booking_kind?: BookingKind | ""; booking_value?: string;
  booking_it?: string; booking_en?: string; menus: SpecialMenu[]; publication_status?: SpecialStatus };
export const specialStatus = { published: "Pubblicata", scheduled: "Programmata", expired: "Scaduta",
  disabled: "Disattivata", incomplete: "Incompleta" } as const;
export type SpecialStatus = keyof typeof specialStatus;
export type SpecialAdminIndex = Pick<SpecialOccasion, "id" | "slug" | "title_it"> & {
  publication_status: SpecialStatus; menus: Pick<SpecialMenu, "id" | "title_it" | "active">[];
};
export type SpecialIndex = Pick<SpecialOccasion, "slug" | "title_it" | "title_en">;
export type SpecialPublic = {
  restaurant: { newsletter?: NewsletterSettings | null; name: string; slug: string; logo_url?: string; primary_color: string; instagram_url?: string };
  occasions: SpecialIndex[];
  occasion: SpecialOccasion | null;
  sections?: { wine: boolean; menu: boolean; cocktail: boolean };
};

export function specialDates(occasion: SpecialOccasion, locale: string) {
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const from = occasion.valid_from && format.format(new Date(occasion.valid_from));
  const until = occasion.valid_until && format.format(new Date(occasion.valid_until));
  if (from && until) return from === until ? from : `${from} – ${until}`;
  if (from) return `${locale === "it-IT" ? "Dal" : "From"} ${from}`;
  if (until) return `${locale === "it-IT" ? "Fino al" : "Until"} ${until}`;
  return "";
}

export function validSpecialSlug(value: string) {
  return value.length <= 80 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}

export function bookingHref(kind: string | undefined, value: string | undefined): string | null {
  if (!value || value.length > 1000 || /[\s\\\u0000-\u001f\u007f]/.test(value)) return null;
  if (kind === "web") {
    if (!/^https:\/\/([a-z\d-]+\.)+[a-z\d-]+([/?#].*)?$/i.test(value)) return null;
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  }
  if (kind === "email" && /^[a-z\d._+-]+@([a-z\d-]+\.)+[a-z]{2,}$/i.test(value)) return `mailto:${value}`;
  if (!/^\+[1-9]\d{6,14}$/.test(value)) return null;
  if (kind === "phone") return `tel:${value}`;
  if (kind === "whatsapp") return `https://wa.me/${value.slice(1)}`;
  return null;
}

export function specialPath(restaurant: string, occasion?: string) {
  return `/r/${restaurant}/speciali${occasion ? `/${occasion}` : ""}`;
}
