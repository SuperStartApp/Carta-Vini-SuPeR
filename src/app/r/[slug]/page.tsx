import { notFound } from "next/navigation";
import { PublicWineList, type PublicMenu } from "../../../components/public-wine-list";
import { publicClient } from "../../../lib/supabase";
import { publicRestaurantUrl } from "../../../lib/public-restaurant-url";

export const dynamic = "force-dynamic";

export default async function RestaurantWineList({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ sezione?: string; lingua?: string }>;
}) {
  const [{ slug }, { sezione, lingua }] = await Promise.all([params, searchParams]);
  if (slug.length > 80 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const db = publicClient();
  if (!db) return <main className="public-wrap public-empty"><h1>Carta vini non disponibile</h1></main>;
  const { data, error } = await db.rpc("swm_public_menu", { restaurant_slug: slug });
  if (error) return <main className="public-wrap public-empty"><h1>Carta vini temporaneamente non disponibile</h1></main>;
  if (!data) notFound();
  return <PublicWineList menu={data as PublicMenu} canonical={publicRestaurantUrl(slug)}
    initialView={sezione === "wine" || sezione === "menu" || sezione === "cocktail" ? sezione : undefined}
    initialLanguage={lingua === "en" ? "en" : "it"} />;
}
