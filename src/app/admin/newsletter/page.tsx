import Link from "next/link";
import { getAssignmentRestaurants } from "../../../lib/data";
import { records, requireAdmin } from "../../../lib/supabase";
import { TableResult, type NewsletterRow } from "./table-result";
import { CopyNewsletter } from "./controls";

const path = "/admin/newsletter";
const pageSize = 25;

function day(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return "";
  const time = new Date(value);
  return Number.isFinite(time.getTime()) && time.toISOString().slice(0, 10) === value ? value : "";
}

export default async function NewsletterStudio({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { db } = await requireAdmin();
  const params = await searchParams;
  const get = (name: string) => typeof params[name] === "string" ? params[name].trim() : "";
  const restaurants = await getAssignmentRestaurants();
  const names = new Map(restaurants.map(restaurant => [restaurant.id, restaurant.name]));
  const restaurant = names.has(get("restaurant")) ? get("restaurant") : "";
  const email = get("email").toLowerCase().slice(0, 254);
  const language = ["it", "en"].includes(get("language")) ? get("language") : "";
  const status = ["active", "revoked"].includes(get("status")) ? get("status") : "";
  const from = day(get("from"));
  const to = day(get("to"));
  const requested = Number(get("page"));
  let page = Number.isSafeInteger(requested) && requested > 0 && requested <= 1_000_000 ? requested : 1;

  const read = (pageNumber: number) => {
    let query = db.from("swm_newsletter_subscriptions")
      .select("id,restaurant_id,email,language,consent_at,consent_version,privacy_url,status,revoked_at", { count: "exact" });
    if (restaurant) query = query.eq("restaurant_id", restaurant);
    if (email) query = query.ilike("email", `%${email.replace(/[\\%_*]/g, "\\$&")}%`);
    if (language) query = query.eq("language", language);
    if (status) query = query.eq("status", status);
    if (from) query = query.gte("consent_at", `${from}T00:00:00Z`);
    if (to) query = query.lte("consent_at", `${to}T23:59:59.999999Z`);
    return query.order("consent_at", { ascending: false }).order("id", { ascending: false })
      .range((pageNumber - 1) * pageSize, pageNumber * pageSize - 1);
  };

  let result = await read(page);
  const total = result.count ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (page > pages) {
    page = pages;
    result = await read(page);
  }
  const rows = records<NewsletterRow>(result);
  const pageUrl = (p: number) => `${path}?${new URLSearchParams({ restaurant, email, language, status, from, to, page: String(p) })}`;
  const exportUrl = `${path}/export?restaurant=${restaurant}`;

  return <>
    <header className="admin-heading"><h1>Newsletter Studio</h1></header>
    <section className="panel grid gap-4">
      <form className="grid gap-3" action={path}>
        <div className="fields three">
          <label>Ristorante<select name="restaurant" defaultValue={restaurant}>
            <option value="">Tutti i ristoranti</option>
            {restaurants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <label>Email<input name="email" type="search" defaultValue={email} maxLength={254} /></label>
          <label>Lingua<select name="language" defaultValue={language}><option value="">Tutte</option><option value="it">Italiano</option><option value="en">Inglese</option></select></label>
          <label>Stato<select name="status" defaultValue={status}><option value="">Tutti</option><option value="active">Attivo</option><option value="revoked">Revocato</option></select></label>
          <label>Consenso dal (UTC)<input type="date" name="from" defaultValue={from} /></label>
          <label>Consenso al (UTC)<input type="date" name="to" defaultValue={to} /></label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="primary">Applica filtri</button><Link className="secondary" href={path}>Azzera filtri</Link>
        </div>
      </form>
      {restaurant ? <div className="flex flex-wrap items-center gap-2">
        <a href={exportUrl} className="secondary" download>Scarica CSV</a>
        <CopyNewsletter key={restaurant} exportUrl={exportUrl} />
        <p className="note w-full">CSV e copia includono tutti i consensi attivi di {names.get(restaurant)}.
          In Excel importa la colonna Email come testo.</p>
      </div> : <p className="note">Seleziona un ristorante e applica il filtro per esportare gli indirizzi attivi.</p>}
      <p role="status">{total} {total === 1 ? "iscrizione" : "iscrizioni"}</p>
      <TableResult rows={rows} names={names} />
      {pages > 1 && <nav aria-label="Paginazione iscrizioni" className="flex flex-wrap items-center gap-2">
        {page > 1 && <Link className="secondary compact" href={pageUrl(page - 1)}>Precedente</Link>}
        <span>Pagina {page} di {pages}</span>
        {page < pages && <Link className="secondary compact" href={pageUrl(page + 1)}>Successiva</Link>}
      </nav>}
    </section>
  </>;
}
