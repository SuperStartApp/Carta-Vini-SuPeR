import "server-only";

import { printLogo } from "./print-logo";
import { printSpecialMenu } from "./print-special-model";
import { qrColorAllowed } from "./restaurant-qr-format";
import { restaurantQrMatrix, restaurantQrUrl } from "./restaurant-qr";
import type { PrintLanguage } from "./print-wine-options";
import type { adminSession } from "./supabase";
import { validSpecialSlug, type SpecialOccasion } from "./special-menus";

export async function loadPrintSpecial(
  id: string, session: NonNullable<Awaited<ReturnType<typeof adminSession>>>,
  options: { occasionId: string; menuId: string | null; language: PrintLanguage; qr: boolean },
) {
  const [restaurant, special] = await Promise.all([
    session.db.from("swm_restaurants").select("name,slug,logo_url,primary_color").eq("id",id).maybeSingle(),
    session.db.rpc("swm_admin_special_menu", { target_restaurant: id, target_occasion: options.occasionId }),
  ]);
  if (restaurant.error || special.error) throw new Error("Lettura occasione non riuscita");
  const source = restaurant.data;
  const occasion = special.data as SpecialOccasion | null;
  if (!source || !occasion) return null;
  const withContent = occasion.menus.filter(menu => menu.groups.some(group => group.items.length));
  const selected = options.menuId ? withContent.find(menu => menu.id === options.menuId) : undefined;
  if (options.menuId && !selected) return null;
  const draft = occasion.publication_status !== "published" || selected?.active === false;
  const menus = selected ? [selected] : withContent.filter(menu => draft || menu.active);
  const model = printSpecialMenu(source.name, occasion, menus, options.language,
    qrColorAllowed(source.primary_color) ? source.primary_color : "#692b41", draft);
  const logo = menus.length ? await printLogo(source.logo_url) : undefined;
  const canonical = options.qr && !draft ? restaurantQrUrl(source.slug) : null;
  const url = canonical && validSpecialSlug(occasion.slug) ? `${canonical}/speciali/${occasion.slug}` : null;
  return { slug: source.slug, occasionSlug: occasion.slug,
    model: { ...model, logo: logo ?? undefined, qr: url ? { url, ...restaurantQrMatrix(url) } : undefined },
    logoSkipped: Boolean(source.logo_url && !logo) };
}
