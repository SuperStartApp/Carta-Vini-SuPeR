import type { PublicWine } from "../components/public-wine-list";
import { regionRank } from "./wine-geography";
import type { PrintLanguage } from "./print-wine-options";

export type PrintWine = {
  id: string;
  name: string;
  details: string;
  price: string;
  headings: { level: "section" | "subtitle" | "category" | "formulaPrice" | "country" | "region" | "winery" | "legend"; text: string }[];
  continuation: string;
  description?: string;
  allergens?: string;
  pairings?: string[];
  pageBreak?: boolean;
  legend?: boolean;
  allowWrap?: boolean;
  inclusions?: string;
  priceLabel?: string;
  keepWithNext?: number;
};

export type PrintWineList = { restaurant: string; draft: boolean; wines: PrintWine[] };
export type PrintWineSource = Pick<PublicWine, "id" | "name" | "category_id" | "winery" | "country" | "region"
  | "bottle_price" | "glass_price" | "vintage" | "volume_ml" | "appellation" | "appellation_detail"
  | "nose_it" | "nose_en" | "palate_it" | "palate_en">;

export const printTranslation = (italian: string | null | undefined, english: string | null | undefined, language: PrintLanguage) =>
  (language === "en" ? english?.trim() : undefined) || italian?.trim() || "";

export function printWineList(restaurant: string, draft: boolean, categories: { id: string; name_it: string; name_en?: string | null }[], wines: PrintWineSource[],
  { language = "it", glass = false, descriptions = false }: { language?: PrintLanguage; glass?: boolean; descriptions?: boolean } = {}): PrintWineList {
  const categoryOrder = new Map(categories.map((category, index) => [category.id, index]));
  const categoryNames = new Map(categories.map(category => [category.id, printTranslation(category.name_it, category.name_en, language)]));
  const compare = (a: string, b: string) => a.localeCompare(b, "it");
  const sorted = [...wines].sort((a, b) =>
    (categoryOrder.get(a.category_id) ?? Infinity) - (categoryOrder.get(b.category_id) ?? Infinity)
    || compare(a.category_id, b.category_id)
    || Number(b.country.code === "IT") - Number(a.country.code === "IT")
    || compare(a.country.name_it, b.country.name_it) || compare(a.country.id, b.country.id)
    || (a.country.code === "IT" ? regionRank(a.region.name_it) - regionRank(b.region.name_it) : 0)
    || compare(a.region.name_it, b.region.name_it) || compare(a.region.id, b.region.id)
    || compare(a.winery.name, b.winery.name) || compare(a.winery.id, b.winery.id)
    || compare(a.name, b.name) || compare(a.id, b.id));
  const multipleCountries = new Set(sorted.map(wine => wine.country.id)).size > 1;
  const money = new Intl.NumberFormat(language === "it" ? "it-IT" : "en-IE", { style: "currency", currency: "EUR" });
  return { restaurant, draft, wines: sorted.map((wine, index) => {
    const previous = sorted[index - 1];
    const category = previous?.category_id !== wine.category_id;
    const country = category || previous?.country.id !== wine.country.id;
    const region = country || previous?.region.id !== wine.region.id;
    const winery = region || previous?.winery.id !== wine.winery.id;
    const headings: PrintWine["headings"] = [];
    if (category) headings.push({ level: "category", text: categoryNames.get(wine.category_id) ?? "Vini" });
    const countryName = printTranslation(wine.country.name_it, wine.country.name_en, language);
    const regionName = printTranslation(wine.region.name_it, wine.region.name_en, language);
    if (country && multipleCountries) headings.push({ level: "country", text: countryName });
    if (region) headings.push({ level: "region", text: regionName });
    if (winery) headings.push({ level: "winery", text: wine.winery.name });
    const continuation = [!category && (categoryNames.get(wine.category_id) ?? "Vini"),
      !country && multipleCountries && countryName, !region && regionName,
      !winery && wine.winery.name].filter(Boolean).join("  ·  ");
    const denomination = [wine.appellation?.name, wine.appellation_detail].filter(Boolean).join(" ");
    return { id: wine.id, name: wine.name, headings, continuation, price: money.format(glass ? wine.glass_price! : wine.bottle_price),
      description: descriptions ? [printTranslation(wine.nose_it,wine.nose_en,language), printTranslation(wine.palate_it,wine.palate_en,language)].filter(Boolean).join(" · ") : undefined,
      details: [denomination, wine.vintage, wine.volume_ml ? `${wine.volume_ml} ml` : null].filter(Boolean).join("  ·  ") };
  }) };
}
