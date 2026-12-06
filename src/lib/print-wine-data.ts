import "server-only";
import type { PublicMenu, PublicWine } from "../components/public-wine-list";
import { categoryFormula, publicOrdinaryMenus, type PublicDish } from "./menu";
import { getOrdinaryMenus } from "./data";
import { loadRestaurantExport, type ExportItem, type ExportData } from "./restaurant-export-data";
import { publicClient, type adminSession } from "./supabase";
import { printMenu } from "./print-menu-model";
import type { PrintOptions } from "./print-wine-options";
import { restaurantQrMatrix, restaurantQrUrl } from "./restaurant-qr";
import { qrColorAllowed } from "./restaurant-qr-format";
import { printLogo } from "./print-logo";

function draftCategories(items: ExportItem[], links: ExportData["pairs"]) {
  const pairs = new Map<string, NonNullable<PublicDish["pairings"]>>();
  for (const link of links) {
    const current = pairs.get(link.dish_id) ?? [];
    current.push({ wine_id: link.wine_id, mode: link.serving_mode });
    pairs.set(link.dish_id,current);
  }
  const categories = new Map<string, ExportItem["category"] & { dishes: PublicDish[] }>();
  for (const item of items) {
    if (item.status !== "available") continue;
    const category = categories.get(item.category.id) ?? { ...item.category, dishes: [] };
    category.dishes.push({ id: item.id, name_it: item.name_it, name_en: item.name_en, description_it: item.description_it ?? undefined,
      description_en: item.description_en, price: item.price, allergens: item.allergens.map(link => link.allergen),
      paired_wine_ids: [], pairings: pairs.get(item.id) ?? [] });
    categories.set(item.category.id,category);
  }
  return [...categories.values()].sort((a,b) => a.position-b.position || a.name_it.localeCompare(b.name_it,"it") || a.id.localeCompare(b.id))
    .map(category => ({ ...category, name_en: category.name_en ?? null, formula: categoryFormula(category) }));
}

export async function loadPrintWineList(id: string, session: NonNullable<Awaited<ReturnType<typeof adminSession>>>, options: PrintOptions) {
  const { data: restaurant, error } = await session.db.from("swm_restaurants")
    .select("name,slug,is_published,logo_url,primary_color,cocktail_enabled,show_glass_section").eq("id", id).maybeSingle();
  if (error) throw new Error("Lettura ristorante non riuscita");
  if (!restaurant) return null;
  const draft = !restaurant.is_published || options.draft === true;
  const read = async (): Promise<PublicMenu> => {
    if (!draft) {
      const result = await publicClient()?.rpc("swm_public_menu", { restaurant_slug: restaurant.slug });
      if (!result || result.error || !result.data) throw new Error("Carta pubblica non disponibile");
      return result.data as PublicMenu;
    }
    const sections = options.sections.filter(section => section !== "glass" || restaurant.show_glass_section !== false)
      .filter(section => section !== "drinks" || restaurant.cocktail_enabled);
    const [data, menus] = await Promise.all([
      loadRestaurantExport(id, { areas: [...sections,...(options.pairings && sections.includes("menu") ? ["pairs" as const] : [])],
        status: "available", inventory: false }),
      sections.includes("menu") ? getOrdinaryMenus(id) : [],
    ]);
    if (!data) throw new Error("Bozza non disponibile");
    const available = data.wines.filter(row => row.status === "available");
    const order = new Map(data.categoryOrder.map(row => [row.category_id, row.position]));
    const categories = [...new Map(available.map(({ wine }) => [wine.category.id, wine.category])).values()].sort((a, b) =>
      (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity)
      || a.name_it.localeCompare(b.name_it, "it") || a.id.localeCompare(b.id));
    const wines: PublicWine[] = available.map(({ wine, bottle_price,glass_price,glass_enabled }) => ({
      id: wine.id, name: wine.name, bottle_price, category_id: wine.category.id, winery: wine.winery,
      country: { ...wine.region.country, name_en: wine.region.country.name_en ?? null }, region: { ...wine.region, name_en: wine.region.name_en ?? null },
      vintage: wine.vintage ?? undefined, volume_ml: wine.volume_ml ?? undefined,
      appellation: wine.appellation ? { id: wine.id, name: wine.appellation.name } : undefined,
      appellation_detail: wine.appellation_detail ?? undefined, glass_price: glass_enabled !== false && (glass_price ?? 0) > 0 ? glass_price! : undefined,
      nose_it: wine.nose_it, nose_en: wine.nose_en, palate_it: wine.palate_it, palate_en: wine.palate_en, grapes: [], aging: [],
    }));
    return { restaurant: { name: restaurant.name, slug: restaurant.slug, primary_color: restaurant.primary_color },
      wines, wine_categories: categories.map(c => ({ ...c,name_en: c.name_en ?? null })), menu: [],
      menus: menus.map(menu => ({ ...menu,
        categories: draftCategories(data.menu.filter(item => item.category.menu?.id === menu.id), data.pairs),
      })),
      cocktails: draftCategories(data.drinks,[]).map(category => ({ ...category,cocktails: category.dishes.flatMap(dish =>
        dish.price == null ? [] : [{ ...dish, price: dish.price }]) })) };
  };
  const [source,logo] = await Promise.all([read(),printLogo(restaurant.logo_url)]);
  const model = printMenu(source,options,{ draft, drinks: restaurant.cocktail_enabled,
    glass: restaurant.show_glass_section !== false },qrColorAllowed(restaurant.primary_color) ? restaurant.primary_color : "#692b41");
  const url = options.qr && !draft && (source.wines.length || publicOrdinaryMenus(source).length
    || source.cocktails?.some(category => category.cocktails.length)) ? restaurantQrUrl(restaurant.slug) : null;
  return { slug: restaurant.slug, model: { ...model, logo, qr: url ? { url,...restaurantQrMatrix(url) } : undefined },
    logoSkipped: Boolean(restaurant.logo_url && !logo) };
}
