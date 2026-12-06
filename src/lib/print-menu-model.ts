import type { PublicMenu } from "../components/public-wine-list";
import { publicOrdinaryMenus, type Allergen, type PublicDish, type PublicMenuCategory } from "./menu";
import { printLabels, type PrintOptions, type PrintSection } from "./print-wine-options";
import { printTranslation, printWineList, type PrintWine } from "./print-wine-model";

export const printCopy = {
  it: { combined: "Carta del ristorante", draft: "Bozza", bottle: "Bottiglia", glass: "Calice", allergens: "Allergeni",
    legend: "Legenda allergeni", suggested: "Abbinamenti consigliati", qr: "Carta digitale", warning: "In caso di allergie o intolleranze, chiedi al personale ulteriori informazioni e verifica il rischio di contaminazioni crociate." },
  en: { combined: "Restaurant menu", draft: "Draft", bottle: "Bottle", glass: "Glass", allergens: "Allergens",
    legend: "Allergen guide", suggested: "Suggested wine pairings", qr: "Digital menu", warning: "If you have an allergy or intolerance, ask our staff for more information and to check the risk of cross-contact." },
} as const;

export type PrintMenu = { restaurant: string; draft: boolean; title: string; subtitle?: string; rows: PrintWine[]; accent: string;
  omitted: PrintSection[]; logo?: Buffer; qr?: { url: string; size: number; dark: number[] };
  occasion?: { dates: string; introduction: string; conditions: string } };

export function printAllergenRows(allergens: Iterable<Allergen>, language: PrintOptions["language"]): PrintWine[] {
  const copy = printCopy[language];
  const legend = [...allergens].sort((a,b) => a.id-b.id);
  if (!legend.length) return [];
  const rows = legend.map((allergen,i): PrintWine => ({ id: `allergen-${allergen.id}`, price: "",
    name: `${allergen.id}. ${printTranslation(allergen.name_it,allergen.name_en,language)}`,
    details: printTranslation(allergen.description_it,allergen.description_en,language),
    headings: i === 0 ? [{ level: "legend", text: copy.legend }] : [], continuation: i ? copy.legend : "", legend: true }));
  return [...rows, { id: "allergen-advisory", name: "", details: copy.warning, price: "", headings: [], continuation: copy.legend, legend: true }];
}

export function printMenu(source: PublicMenu, options: PrintOptions, flags: { draft: boolean; drinks: boolean; glass: boolean }, accent: string): PrintMenu {
  const language = options.language;
  const translations = printCopy[language];
  const label = (section: PrintSection) => options.titles[section] || printLabels[language][section];
  const t = (it: string | null | undefined, en: string | null | undefined) => printTranslation(it,en,language);
  const prices = new Intl.NumberFormat(language === "it" ? "it-IT" : "en-IE", { style: "currency", currency: "EUR" });
  const wines = new Map(source.wines.map(wine => [wine.id,wine]));
  const allergens = new Map<number, Allergen>();
  const pairings = (dish: PublicDish) => options.pairings ? (dish.pairings ?? []).flatMap(({ wine_id,mode }) => {
    const wine = wines.get(wine_id);
    if (!wine || (mode === "glass" && !(wine.glass_price && wine.glass_price > 0))) return [];
    const parts = [mode !== "glass" && `${translations.bottle} ${prices.format(wine.bottle_price)}`,
      mode !== "bottle" && wine.glass_price && wine.glass_price > 0 && `${translations.glass} ${prices.format(wine.glass_price)}`];
    return [`${wine.name} · ${parts.filter(Boolean).join(" · ")}`];
  }) : undefined;
  const rowsFor = (section: PrintSection, categories: PublicMenuCategory[] = []): PrintWine[] => {
    if (section === "wines" || section === "glass") {
      if (section === "glass" && !flags.glass) return [];
      return printWineList(source.restaurant.name,flags.draft,source.wine_categories ?? [],
        section === "glass" ? source.wines.filter(w => (w.glass_price ?? 0) > 0) : source.wines,
        { language, glass: section === "glass", descriptions: options.descriptions }).wines;
    }
    if (section === "drinks" && !flags.drinks) return [];
    const groups = section === "menu" ? categories : (source.cocktails ?? []).map(category => ({ ...category, formula: undefined, dishes: category.cocktails }));
    return groups.flatMap(category => category.dishes.map((item,i) => {
      const ids = [...new Set(item.allergens.map(allergen => { allergens.set(allergen.id,allergen); return allergen.id; }))].sort((a,b) => a-b);
      const name = t(category.name_it,category.name_en);
      const formula = category.formula;
      const headings: PrintWine["headings"] = i === 0 ? [{ level: "category", text: name }] : [];
      if (formula && i === 0) {
        headings.push({ level: "formulaPrice", text: prices.format(formula.price) });
        const description = t(formula.description_it, formula.description_en);
        if (description && options.descriptions) headings.push({ level: "subtitle", text: description });
      }
      return { id: item.id, name: t(item.name_it,item.name_en), details: "",
        price: formula || item.price == null ? "" : prices.format(item.price),
        headings, continuation: i === 0 ? "" : name,
        description: options.descriptions ? t(item.description_it,item.description_en) : undefined,
        allergens: ids.length ? `${translations.allergens} ${ids.join(", ")}` : undefined,
        pairings: "paired_wine_ids" in item ? pairings(item as PublicDish) : undefined };
    }));
  };
  const menus = publicOrdinaryMenus(source).filter(menu => !options.menuIds || options.menuIds.includes(menu.id));
  const sections = options.sections.flatMap<{ section: PrintSection; id: string; title: string; subtitle: string; rows: PrintWine[] }>(section => section === "menu" ? menus.map(menu => ({
    section, id: menu.id, title: options.menuTitles?.[menu.id] || (menus.length === 1 ? options.titles.menu : undefined) || t(menu.name_it, menu.name_en),
    subtitle: t(menu.subtitle_it, menu.subtitle_en), rows: rowsFor(section, menu.categories),
  })) : [{ section, id: section, title: label(section), subtitle: "", rows: rowsFor(section) }]);
  const present = sections.filter(section => section.rows.length);
  const rows: PrintWine[] = present.flatMap(({ id, title, subtitle, rows }, sectionIndex) => rows.map((row,i) => ({ ...row, id: `${id}-${row.id}`,
    headings: i === 0 && present.length > 1
      ? [{ level: "section" as const, text: title }, ...(subtitle ? [{ level: "subtitle" as const, text: subtitle }] : []), ...row.headings] : row.headings,
    pageBreak: options.separatePages && sectionIndex > 0 && i === 0,
    continuation: [present.length > 1 && i > 0 && title,row.continuation].filter(Boolean).join(" · "),
  })));
  rows.push(...printAllergenRows(allergens.values(),language));
  return { restaurant: source.restaurant.name, draft: flags.draft, title: present.length === 1 ? present[0].title : translations.combined,
    subtitle: present.length === 1 ? present[0].subtitle : undefined,
    rows, accent, omitted: options.sections.filter(section => !present.some(item => item.section === section)) };
}
