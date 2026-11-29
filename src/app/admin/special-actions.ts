"use server";

import { requireAdmin } from "../../lib/supabase";
import { serviceUuid } from "../../lib/service";
import { bookingHref, validSpecialSlug, type CatalogWine, type SpecialOccasion } from "../../lib/special-menus";

export async function writeSpecial(restaurant: string, operation: "save" | "duplicate" | "delete", data: SpecialOccasion) {
  const { db } = await requireAdmin();
  if (!serviceUuid.test(restaurant) || (data.id && !serviceUuid.test(data.id))
    || !["save", "duplicate", "delete"].includes(operation)) return { error: "Richiesta non valida." };
  if (operation === "save") {
    if (!validSpecialSlug(data.slug)) return { error: "Usa uno slug con lettere minuscole, numeri e trattini." };
    if ((data.booking_kind || data.booking_value) && !bookingHref(data.booking_kind, data.booking_value?.trim())) {
      return { error: "Verifica il recapito di prenotazione." };
    }
  }
  const payload = operation === "save" ? {
    ...data, booking_value: data.booking_value?.trim(),
    menus: data.menus.map(menu => ({ ...menu, groups: menu.groups.map(group => ({
      ...group, items: group.items.map(({ kind, title_it, title_en, description_it, description_en, wine_id, allergens }) =>
        ({ kind, title_it, title_en, description_it, description_en, wine_id, allergens })),
    })) })),
  } : null;
  const { data: id, error } = await db.rpc("swm_save_special_menu", {
    target_restaurant: restaurant, target_occasion: data.id || null, expected_revision: data.revision,
    operation, payload,
  });
  if (!error && typeof id === "string") return { id };
  if (error?.code === "40001" || error?.code === "22023") return { error: error.message };
  if (error?.code === "23505") return { error: "Lo slug è già utilizzato in questo ristorante." };
  if (error?.code === "23503") return { error: "Una delle referenze selezionate non è più disponibile. Ricarica la pagina." };
  if (error?.code?.startsWith("22") || error?.code === "23514" || error?.code === "23502") {
    return { error: "Controlla i campi obbligatori, le finestre temporali, i prezzi e i limiti dei testi." };
  }
  return { error: "Operazione non riuscita. Riprova." };
}

export async function searchSpecialWine(query: string): Promise<CatalogWine[]> {
  const { db } = await requireAdmin();
  const term = query.trim().replace(/[%_\\]/g, " ").trim();
  if (term.length < 2 || term.length > 80) return [];
  const { data, error } = await db.from("swm_wines")
    .select("id,name,vintage,volume_ml,winery:swm_wineries(name)")
    .ilike("name", `%${term}%`).order("name").order("id").limit(30);
  if (error) throw new Error("Ricerca non disponibile.");
  return (data as unknown as { id: string; name: string; vintage?: number; volume_ml?: number; winery?: { name: string } }[])
    .map(row => ({ ...row, winery: row.winery?.name ?? "" }));
}
