import { records, requireAdmin } from "./supabase";
import type { OrdinaryMenu } from "./menu";
import type { Appellation, Country, Grape, Label, References, Region, Restaurant, RestaurantAssignment, Wine, WineMetadata, Winery } from "./models";

type PageQuery = PromiseLike<{ data: unknown; error: { message: string } | null }>;

export async function getAdminRows<T>(load: (start: number, end: number) => PageQuery): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; ; start += 500) {
    const page = records<T>(await load(start, start + 499));
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}

export async function getOrdinaryMenus(restaurantId: string) {
  const { db } = await requireAdmin();
  return getAdminRows<OrdinaryMenu>((a, b) => db.from("swm_menus")
    .select("id,name_it,name_en,subtitle_it,subtitle_en,position,active,is_default")
    .eq("restaurant_id", restaurantId).order("position").order("name_it").order("id").range(a, b));
}

export async function getReferences(): Promise<References> {
  const { db } = await requireAdmin();
  const [categories, countries, regions, wineries, grapes, aging] = await Promise.all([
    db.from("swm_wine_categories").select("*").order("name_it"),
    db.from("swm_countries").select("*").order("name_it"),
    db.from("swm_regions").select("*").order("name_it"),
    db.from("swm_wineries").select("*").order("name"),
    db.from("swm_grapes").select("*").order("name"),
    db.from("swm_aging_methods").select("*").order("name_it"),
  ]);
  return {
    categories: records<Label>(categories), countries: records<Country>(countries),
    regions: records<Region>(regions), wineries: records<Winery>(wineries),
    grapes: records<Grape>(grapes), aging: records<Label>(aging),
  };
}

// PostgREST può limitare il numero di righe in una risposta.
export async function getWines(): Promise<Wine[]> {
  const { db } = await requireAdmin();
  return getAdminRows<Wine>((a, b) => db.from("swm_wines").select("*").order("name").order("id").range(a, b));
}

export async function getAssignmentRestaurants(): Promise<Pick<Restaurant, "id" | "name">[]> {
  const { db } = await requireAdmin();
  return getAdminRows<Pick<Restaurant, "id" | "name">>((a, b) =>
    db.from("swm_restaurants").select("id,name").order("name").order("id").range(a, b));
}

export async function getCatalogAssignments(): Promise<RestaurantAssignment[]> {
  const { db } = await requireAdmin();
  return getAdminRows<RestaurantAssignment>((a, b) => db.from("swm_restaurant_wines")
    .select("restaurant_id,wine_id,bottle_price,glass_price,status,glass_enabled").order("wine_id").order("restaurant_id").range(a, b));
}

export async function getAppellations(): Promise<Appellation[]> {
  const { db } = await requireAdmin();
  return getAdminRows<Appellation>((a, b) => db.from("swm_appellations").select("id,name").order("name").order("id").range(a, b));
}

export async function getWineMetadata(): Promise<WineMetadata> {
  const { db } = await requireAdmin();
  const specifications = async () => {
    const names = new Map<string, string>();
    for (let offset = 0; ; offset += 500) {
      const batch = records<{ appellation_detail: string }>(await db.from("swm_wines").select("appellation_detail")
        .not("appellation_detail", "is", null).order("id").range(offset, offset + 499));
      for (const item of batch) {
        const detail = item.appellation_detail?.trim();
        if (detail) names.set(detail.toLocaleLowerCase("it"), detail);
      }
      if (batch.length < 500) return [...names.values()].sort((a, b) => a.localeCompare(b, "it"));
    }
  };
  const [appellations, characteristics, details] = await Promise.all([
    getAppellations(),
    db.from("swm_wine_characteristics").select("id,name_it,name_en").order("name_it"),
    specifications(),
  ]);
  return { appellations, characteristics: records<Label>(characteristics), specifications: details };
}
