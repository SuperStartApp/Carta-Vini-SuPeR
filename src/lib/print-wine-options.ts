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
};

export function readPrintOptions(form: FormData): PrintOptions | null {
  const language = form.get("language");
  const selected = form.getAll("section");
  if ((language !== "it" && language !== "en") || !selected.length
    || selected.some(value => !printSections.some(section => section === value))) return null;
  const sections = printSections.filter(section => selected.includes(section));
  const titles: PrintOptions["titles"] = {};
  for (const section of sections) {
    const title = form.get(`title_${section}`);
    if (title === null) continue;
    if (typeof title !== "string" || title.length > 70 || /[\x00-\x1f\x7f]/.test(title)) return null;
    if (title.trim()) titles[section] = title.trim();
  }
  return { language, sections, titles, descriptions: form.has("descriptions"), pairings: form.has("pairings"), qr: form.has("qr"),
    separatePages: sections.length > 1 && form.has("separate_pages") };
}
