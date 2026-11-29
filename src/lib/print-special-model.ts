import type { SpecialMenu, SpecialOccasion } from "./special-menus";
import { specialDates } from "./special-menus";
import { allergenLegend } from "./allergen-legend";
import { printAllergenRows, printCopy, type PrintMenu } from "./print-menu-model";
import { printTranslation, type PrintWine } from "./print-wine-model";
import type { PrintLanguage } from "./print-wine-options";

export function printSpecialMenu(name: string, occasion: SpecialOccasion, menus: SpecialMenu[], language: PrintLanguage, accent: string, draft: boolean): PrintMenu {
  const locale = language === "it" ? "it-IT" : "en-IE";
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const tr = (it?: string, en?: string) => printTranslation(it, en, language);
  const allergenIds = new Set<number>();
  const rows: PrintWine[] = [];
  for (const menu of menus) {
    const title = tr(menu.title_it, menu.title_en);
    const includes = tr(menu.inclusions_it, menu.inclusions_en);
    const description = tr(menu.description_it, menu.description_en);
    rows.push({ id: menu.id, name: "", details: "", description,
      inclusions: includes ? `${language === "it" ? "Inclusioni" : "What’s included"} · ${includes}` : undefined,
      price: menu.price == null ? "" : money.format(Number(menu.price)), priceLabel: tr(menu.price_label_it, menu.price_label_en),
      headings: [{ level: "section", text: title }], continuation: title, keepWithNext: 38, allowWrap: description.length + includes.length > 800 });
    for (const group of menu.groups) {
      const groupTitle = tr(group.title_it, group.title_en);
      group.items.forEach((item, index) => {
        const wine = item.wine;
        const facts = wine ? [wine.winery, wine.appellation, wine.appellation_detail, tr(wine.region_it, wine.region_en),
          wine.vintage, wine.volume_ml && `${wine.volume_ml} ml`, wine.grapes?.map(grape => grape.name).join(", ")].filter(Boolean).join(" · ") : "";
        item.allergens.forEach(id => allergenIds.add(id));
        const description = tr(item.description_it, item.description_en);
        const notes = wine ? [tr(wine.nose_it, wine.nose_en), tr(wine.palate_it, wine.palate_en)].filter(Boolean).join(" · ") : "";
        rows.push({ id: item.id, name: wine?.name ?? tr(item.title_it, item.title_en), price: "", details: facts,
          headings: index === 0 ? [{ level: "region", text: groupTitle }] : [],
          continuation: [title, groupTitle].join(" · "), description: [description, notes].filter(Boolean).join("\n"),
          allowWrap: description.length + notes.length > 800, allergens: item.allergens.length
            ? `${printCopy[language].allergens} ${item.allergens.join(", ")}` : undefined });
      });
    }
  }
  rows.push(...printAllergenRows(allergenLegend.filter(allergen => allergenIds.has(allergen.id)), language));
  return { restaurant: name, draft, title: tr(occasion.title_it, occasion.title_en), accent, rows, omitted: [],
    occasion: { dates: specialDates(occasion, locale), introduction: tr(occasion.description_it, occasion.description_en),
      conditions: tr(occasion.conditions_it, occasion.conditions_en) } };
}
