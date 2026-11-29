import "server-only";
import { publicClient } from "./supabase";
import { validSpecialSlug, type SpecialPublic } from "./special-menus";

export async function readPublicSpecials(restaurant: string, occasion?: string) {
  if (!validSpecialSlug(restaurant) || (occasion && !validSpecialSlug(occasion))) return null;
  const db = publicClient();
  if (!db) throw new Error("Database non disponibile");
  const { data, error } = await db.rpc("swm_public_special_menus", {
    restaurant_slug: restaurant, occasion_slug: occasion ?? null,
  });
  if (error) throw new Error("Menù speciali non disponibili");
  return data as SpecialPublic | null;
}
