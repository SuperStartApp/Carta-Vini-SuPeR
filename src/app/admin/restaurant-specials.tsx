import Link from "next/link";
import { requireAdmin } from "../../lib/supabase";
import { serviceUuid } from "../../lib/service";
import { publicRestaurantUrl } from "../../lib/public-restaurant-url";
import { specialStatus, type SpecialAdminIndex, type SpecialOccasion } from "../../lib/special-menus";
import { SpecialEditor } from "../../components/special-editor";

export async function RestaurantSpecials({ id, slug, selected }: { id: string; slug: string; selected?: string }) {
  const { db } = await requireAdmin();
  const base = `/admin/ristoranti/${id}?tab=speciali`;
  const [index, detail] = await Promise.all([
    db.rpc("swm_admin_special_menu", { target_restaurant: id, target_occasion: null }),
    selected && serviceUuid.test(selected) ? db.rpc("swm_admin_special_menu", {
      target_restaurant: id, target_occasion: selected,
    }) : null,
  ]);
  if (index.error || detail?.error) return <p className="panel" role="alert">Menù Speciali non disponibili. Verifica la migrazione.</p>;
  const occasions = (index.data ?? []) as SpecialAdminIndex[];
  const occasion = detail?.data as SpecialOccasion | null | undefined;
  return <div className="grid gap-4">
    <section className="panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Menù Speciali</h2>
        <Link className="secondary" href={`${base}&occasione=nuova`}>Nuova occasione</Link>
      </div>
      <ul className="record-list mt-3">{occasions.map(row => <li key={row.id}>
        <Link className="record-link" href={`${base}&occasione=${row.id}`} aria-current={selected === row.id ? "page" : undefined}>
          <span>{row.title_it}</span><small>{specialStatus[row.publication_status]}</small>
        </Link>
      </li>)}</ul>
      {!occasions.length && <p className="note">Nessuna occasione registrata.</p>}
    </section>
    {(selected === "nuova" || occasion) && <SpecialEditor key={occasion ? `${occasion.id}:${occasion.revision}` : "new"} restaurant={id}
      base={base} publicUrl={publicRestaurantUrl(slug) ?? `/r/${slug}`} initial={occasion ?? undefined} />}
    {selected && selected !== "nuova" && !occasion && <p className="panel" role="status">Occasione non trovata per questo ristorante.</p>}
  </div>;
}
