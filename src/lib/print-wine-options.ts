import { serviceUuid } from "./service";

export const winePrintOptions = { language: "it", size: "A4", orientation: "portrait" } as const;

export const printSections = ["wines", "glass", "menu", "drinks"] as const;
export type PrintSection = typeof printSections[number];
export type PrintLanguage = "it" | "en";
export const printLabels = {
  it: { wines: "Carta vini", glass: "Vini al calice", menu: "Menù", drinks: "Drink List" },
  en: { wines: "Wine list", glass: "Wines by the glass", menu: "Menu", drinks: "Drinks list" },
} as const;
export type PrintOptions = {
  language: PrintLanguage; sections: PrintSection[]; descriptions: boolean; pairings: boolean; qr: boolean; separatePages: boolean;
  titles: Partial<Record<PrintSection, string>>;
  menuIds?: string[]; menuTitles?: Record<string, string>; draft?: boolean;
};

export function readPrintOptions(form: FormData): PrintOptions | null {
  const language = form.get("language");
  const selected = form.getAll("section");
  if ((language !== "it" && language !== "en") || !selected.length
    || selected.some(value => !printSections.some(section => section === value))) return null;
  const sections = printSections.filter(section => selected.includes(section));
  const menus = sections.includes("menu") ? form.getAll("ordinary_menu") : [];
  if (!menus.every((id): id is string => typeof id === "string" && serviceUuid.test(id))
    || (sections.includes("menu") && form.has("select_menus") && !menus.length)) return null;
  const menuIds = [...new Set(menus)];
  const menuTitles: Record<string, string> = {};
  const validTitle = (value: FormDataEntryValue): value is string =>
    typeof value === "string" && value.length <= 70 && !/[\x00-\x1f\x7f]/.test(value);
  for (const id of menuIds) {
    const title = form.get(`title_menu_${id}`);
    if (title === null) continue;
    if (!validTitle(title)) return null;
    if (title.trim()) menuTitles[id] = title.trim();
  }
  const titles: PrintOptions["titles"] = {};
  for (const section of sections) {
    const title = form.get(`title_${section}`);
    if (title === null) continue;
    if (!validTitle(title)) return null;
    if (title.trim()) titles[section] = title.trim();
  }
  return { language, sections, titles, menuIds: menuIds.length ? menuIds : undefined, menuTitles,
    draft: form.has("draft"), descriptions: form.has("descriptions"), pairings: form.has("pairings"), qr: form.has("qr"),
    separatePages: form.has("separate_pages") };
}
