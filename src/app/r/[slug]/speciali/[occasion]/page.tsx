import { notFound } from "next/navigation";
import { PublicWineList } from "../../../../../components/public-wine-list";
import { readPublicSpecials } from "../../../../../lib/public-special-data";
import { publicRestaurantUrl } from "../../../../../lib/public-restaurant-url";

export const dynamic = "force-dynamic";

export default async function SpecialOccasionPage({ params }: { params: Promise<{ slug: string; occasion: string }> }) {
  const { slug, occasion } = await params;
  const special = await readPublicSpecials(slug, occasion);
  if (!special?.occasion) notFound();
  return <PublicWineList key={occasion} menu={{ restaurant: special.restaurant, wines: [], wine_categories: [], menu: [], has_special_menus: true }}
    initialSpecial={special} canonical={publicRestaurantUrl(slug)} />;
}
