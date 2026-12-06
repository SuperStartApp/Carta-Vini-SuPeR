import "server-only";
import { getAdminRows } from "./data";
import { requireAdmin } from "./supabase";
import type { Assignment, Restaurant, Status } from "./models";
import { formulaCategoryFields, listTables, type FormulaCategoryFields, type Allergen, type ListKind } from "./menu";
import type { ServingMode } from "./pairing-mode";

export const exportAreas = { wines: "Carta vini", glass: "Vini al calice", menu: "Menù", drinks: "Drink List", pairs: "Abbinamenti gastronomici" } as const;
export type ExportArea = keyof typeof exportAreas;
export type ExportOptions = { areas: ExportArea[]; status: "all" | "available" | "unavailable"; inventory: boolean; menuId?: string };
type Named = { id: string; name_it: string; name_en?: string | null };
export type ExportWine = Assignment & { wine: {
  id: string; name: string; vintage: number | null; volume_ml: number | null; alcohol_pct: number | null;
  appellation_detail: string | null; appellation: { name: string } | null;
  nose_it?: string; nose_en?: string; palate_it?: string; palate_en?: string;
  category: Named; winery: { id: string; name: string };
  region: Named & { country: Named & { code: string } };
  grapes: { percentage: number | null; grape: { name: string } }[];
  aging: { method: Named }[]; characteristics: { characteristic: Named }[];
} };
export type ExportItem = { id: string; name_it: string; name_en?: string; description_it: string | null; description_en?: string; price: number | null; status: Status;
  category: Named & FormulaCategoryFields & { position: number; menu?: Named & { position: number } }; allergens: { allergen: Allergen }[] };
export type ExportData = { restaurant: Pick<Restaurant,"name" | "slug">; wines: ExportWine[]; menu: ExportItem[];
  drinks: ExportItem[]; categoryOrder: { category_id: string; position: number }[];
  pairs: { dish_id: string; wine_id: string; slot: number; serving_mode: ServingMode }[] };

export async function loadRestaurantExport(id: string, options: ExportOptions): Promise<ExportData | null> {
  const { db } = await requireAdmin();
  const restaurant = await db.from("swm_restaurants").select("name,slug").eq("id", id).maybeSingle();
  if (restaurant.error) throw restaurant.error;
  if (!restaurant.data) return null;
  const items = (kind: ListKind) => {
    const tables = listTables[kind];
    const category = kind === "menu"
      ? `swm_menu_categories!inner(id,name_it,name_en,position,menu_id,${formulaCategoryFields},menu:swm_menus(id,name_it,name_en,position))`
      : "swm_cocktail_categories(id,name_it,name_en,position)";
    return getAdminRows<ExportItem>((a,b) => {
      const query = db.from(tables.items)
        .select(`id,name_it,name_en,description_it,description_en,price,status,category:${category},allergens:${tables.allergens}(allergen:swm_allergens(id,name_it,name_en,description_it,description_en))`)
        .eq("restaurant_id", id).order("position").order("name_it").order("id").range(a,b);
      return kind === "menu" && options.menuId ? query.eq("category.menu_id", options.menuId) : query;
    });
  };
  const has = (area: ExportArea) => options.areas.includes(area);
  const [wines, menu, drinks, categoryOrder, pairs] = await Promise.all([
    has("wines") || has("glass") || has("pairs") ? getAdminRows<ExportWine>((a,b) => db.from("swm_restaurant_wines").select(
      `wine_id,bottle_price,glass_price,glass_enabled,status,wine:swm_wines(id,name,vintage,volume_ml,alcohol_pct,appellation_detail,nose_it,nose_en,palate_it,palate_en,
      appellation:swm_appellations(name),category:swm_wine_categories(id,name_it,name_en),winery:swm_wineries(id,name),
      region:swm_regions(id,name_it,name_en,country:swm_countries(id,name_it,name_en,code)),
      grapes:swm_wine_grapes(percentage,grape:swm_grapes(name)),aging:swm_wine_aging(method:swm_aging_methods(id,name_it)),
      characteristics:swm_wine_characteristic_links(characteristic:swm_wine_characteristics(id,name_it)))`)
      .eq("restaurant_id", id).order("wine_id").range(a,b)) : [],
    has("menu") || has("pairs") ? items("menu") : [],
    has("drinks") ? items("cocktail") : [],
    has("wines") || has("glass") ? getAdminRows<ExportData["categoryOrder"][number]>((a,b) => db.from("swm_restaurant_wine_categories")
      .select("category_id,position").eq("restaurant_id",id).order("category_id").range(a,b)) : [],
    has("pairs") ? getAdminRows<ExportData["pairs"][number]>((a,b) => db.from("swm_dish_pairings").select("dish_id,wine_id,slot,serving_mode")
      .eq("restaurant_id",id).order("dish_id").order("slot").range(a,b)) : [],
  ]);
  const dishIds = new Set(menu.map(dish => dish.id));
  return { restaurant: restaurant.data, wines, menu, drinks, categoryOrder, pairs: pairs.filter(pair => dishIds.has(pair.dish_id)) };
}
