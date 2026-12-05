import Link from "next/link";
import Form from "next/form";
import { redirect } from "next/navigation";
import { serviceModules, serviceUuid, type ServiceList, type ServiceModule, type ServiceRestaurant } from "../../lib/service";
import { sessionClient } from "../../lib/supabase";
import { changeTemporaryServicePassword, serviceLogout } from "./actions";
import { ServiceProductList } from "./product-list";
import { PairingList } from "./pairing-list";
import { ServiceTabs } from "./service-tabs";
import { ServiceMenuSelector } from "./menu-selector";
import { GlassPriceDraftNotice, GlassPriceDraftProvider, ServiceLogoutButton } from "./glass-price-drafts";
import { ServiceActionForm, ServiceRuntime, ServiceSnapshot } from "./runtime";
import { BackToRestaurants, RestaurantChooser } from "./restaurant-navigation";
import { serviceVersion } from "./version";
import type { OrdinaryMenu } from "../../lib/menu";
import type { PairingList as PairingData } from "../../lib/service-pairings";

export const dynamic = "force-dynamic";

export default async function ServicePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const db = await sessionClient("service");
  if (!db) return <main className="mx-auto max-w-xl p-4"><p className="error">Smart Service non è disponibile.</p></main>;
  const identity = await db.auth.getUser();
  if (!identity.data.user && (identity.error?.status ?? 0) < 500) redirect("/servizio/login");
  const credential = identity.data.user ? await db.rpc("swm_service_password_state").setHeader("Cache-Control", "no-store") : null;
  if (credential?.data === "pending" && !credential.error) return <ServiceRuntime version={serviceVersion()}>
    <main className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-4">
    <section className="panel">
      <h1 className="mb-3 font-serif text-3xl text-bordeaux">Cambia la password temporanea</h1>
      <ServiceSnapshot id={crypto.randomUUID()} />
      <ServiceActionForm run={changeTemporaryServicePassword}>
        <label>Password temporanea<input name="current_password" type="password" autoComplete="current-password" required /></label>
        <label>Nuova password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
        <label>Conferma nuova password<input name="confirm_password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>
        <button className="primary">Cambia password</button>
      </ServiceActionForm>
    </section>
    <ServiceActionForm run={serviceLogout}><button className="secondary compact">Esci</button></ServiceActionForm>
  </main></ServiceRuntime>;
  const result = identity.data.user && !credential?.error
    ? await db.rpc("swm_service_restaurants").setHeader("Cache-Control", "no-store") : null;
  const restaurants = (result?.error ? [] : result?.data ?? []) as ServiceRestaurant[];
  const params = await searchParams;
  const { ristorante } = params;
  const selected = ristorante === undefined
    ? (restaurants.length === 1 ? restaurants[0] : undefined)
    : typeof ristorante === "string" && serviceUuid.test(ristorante)
      ? restaurants.find(row => row.id === ristorante.toLowerCase()) : undefined;
  const denied = !restaurants.length || (ristorante !== undefined && !selected);
  const moduleResult = selected ? await db.rpc("swm_service_modules", { target_restaurant: selected.id }) : null;
  const modules: (ServiceModule | "pairings")[] = ((moduleResult?.data ?? []) as ServiceModule[]).filter(kind => Object.hasOwn(serviceModules, kind));
  if (selected?.can_pairings) modules.push("pairings");
  const kind = params.modulo === undefined ? modules[0] : modules.find(key => key === params.modulo);
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const category = typeof params.categoria === "string" && serviceUuid.test(params.categoria) ? params.categoria.toLowerCase() : "";
  const availability = typeof params.stato === "string" && (["available", "suspended", "unavailable"].includes(params.stato)
    || (kind === "glass" && params.stato === "no_price"))
    ? params.stato : "all";
  const requestedPage = typeof params.pagina === "string" && /^\d{1,5}$/.test(params.pagina) ? Number(params.pagina) : 1;
  const page = Math.min(10000, Math.max(1, requestedPage));
  const pairingFilter = params.abbinati === "with" || params.abbinati === "without" ? params.abbinati : "all";
  const scoped = kind === "dishes" || kind === "pairings";
  const menusResult = selected && scoped ? await db.rpc("swm_service_menus", { target_restaurant: selected.id }) : null;
  const menus = (menusResult?.data ?? []) as Pick<OrdinaryMenu, "id" | "name_it" | "active">[];
  const menuId = menus.find(menu => menu.id === params.menu)?.id ?? menus[0]?.id;
  const pairingResult = selected && kind === "pairings" ? await db.rpc("swm_service_pairing_dishes", {
    target_restaurant: selected.id, search_text: q, target_category: category || null,
    pairing_filter: pairingFilter, page_number: page, target_menu: menuId ?? null,
  }) : null;
  const pairings = pairingResult?.data as PairingData | undefined;
  const listResult = selected && kind && kind !== "pairings" ? await db.rpc("swm_service_list", {
    target_restaurant: selected.id, target_kind: kind, search_text: q,
    target_category: category || null, availability, page_number: page,
    ...(kind === "dishes" ? { target_menu: menuId ?? null } : {}),
  }) : null;
  const list = listResult?.data as ServiceList | null | undefined;
  const pages = Math.max(1, Math.ceil((pairings?.total ?? list?.total ?? 0) / 25));
  const link = (modulo: ServiceModule | "pairings", pagina?: number) => {
    const query = new URLSearchParams({ ristorante: selected?.id ?? "", modulo });
    if (pagina) {
      query.set("pagina", String(pagina));
      if (scoped && menuId) query.set("menu", menuId);
      if (q) query.set("q", q);
      if (category) query.set("categoria", category);
      if (availability !== "all") query.set("stato", availability);
      if (pairingFilter !== "all") query.set("abbinati", pairingFilter);
    }
    return `/servizio?${query}`;
  };

  return <GlassPriceDraftProvider key={selected?.id ?? "selection"}>
    <ServiceRuntime version={serviceVersion()} restaurant={selected?.id}>
      <main className="min-h-dvh bg-[#faf8f8] px-4 py-5 sm:py-10">
    {result && !result.error && !moduleResult?.error && !menusResult?.error && !listResult?.error && !pairingResult?.error
      && <ServiceSnapshot id={crypto.randomUUID()} />}
    <div className="mx-auto grid max-w-2xl gap-4">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h1 className="font-serif text-xl leading-tight text-bordeaux sm:text-3xl">SuPeR Smart Service</h1>
        <ServiceActionForm run={serviceLogout}><ServiceLogoutButton /></ServiceActionForm>
      </header>
      <GlassPriceDraftNotice />
      {(!result || result.error) ? <p className="error" role="alert">Verifica degli accessi non disponibile. Riprova tra poco.</p>
        : denied && <p className="error" role="alert">Accesso non autorizzato o revocato. Per assistenza contatta SuPeR.</p>}
      {!selected && restaurants.length > 1 && <RestaurantChooser restaurants={restaurants} />}
      {selected && <section className="panel grid min-w-0 gap-3">
        {restaurants.length > 1 && <BackToRestaurants />}
        <h2 className="min-w-0 wrap-break-word font-serif text-2xl leading-tight text-bordeaux sm:text-3xl">{selected.name}</h2>
        <ServiceTabs key={selected.id} active={kind} tabs={modules.map(key => ({
          id: key, href: link(key), label: key === "pairings" ? "Abbinamenti" : serviceModules[key],
        }))}>
        {scoped && menus.length > 1 && <ServiceMenuSelector key={`${selected.id}:${kind}:${menuId}`}
          restaurant={selected.id} kind={kind} menuId={menuId} menus={menus} query={q}
          availability={availability} pairingFilter={pairingFilter} />}
        {menusResult?.error ? <p className="error" role="alert">Elenco dei menù non disponibile.</p> : pairings && kind === "pairings" ? <>
          <Form action="/servizio" prefetch={false} key={`${selected.id}:${menuId}:${q}:${category}:${pairingFilter}`} className="grid gap-3">
            <input type="hidden" name="ristorante" value={selected.id} />
            <input type="hidden" name="modulo" value="pairings" />
            {menuId && <input type="hidden" name="menu" value={menuId} />}
            <label>Cerca piatto<input type="search" name="q" maxLength={100} defaultValue={q} /></label>
            <div className="fields">
              <label>Categoria<select name="categoria" defaultValue={category}><option value="">Tutte</option>
                {pairings.categories.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select></label>
              <label>Abbinamenti<select name="abbinati" defaultValue={pairingFilter}>
                <option value="all">Tutti</option><option value="with">Con abbinamenti</option><option value="without">Senza abbinamenti</option>
              </select></label>
            </div>
            <button className="secondary justify-self-start">Applica filtri</button>
          </Form>
          <PairingList key={`${selected.id}:${menuId}:${page}:${q}:${category}:${pairingFilter}`} restaurant={selected.id} dishes={pairings.items} />
        </> : list && kind && kind !== "pairings" ? <>
          <Form action="/servizio" prefetch={false} key={`${selected.id}:${kind}:${menuId}:${q}:${category}:${availability}`} className="grid gap-3">
            <input type="hidden" name="ristorante" value={selected.id} />
            <input type="hidden" name="modulo" value={kind} />
            {menuId && <input type="hidden" name="menu" value={menuId} />}
            <label>Cerca<input name="q" type="search" maxLength={100} defaultValue={q}
              placeholder={kind === "wines" || kind === "glass" ? "Nome o cantina" : "Nome del prodotto"} /></label>
            <div className="fields">
              <label>Categoria<select name="categoria" defaultValue={category}>
                <option value="">Tutte</option>
                {list.categories.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
              </select></label>
              <label>Disponibilità<select name="stato" defaultValue={availability === "no_price" && !list.can_edit_price ? "all" : availability}>
                <option value="all">Tutti</option><option value="available">Disponibili</option>
                <option value="suspended">Sospesi</option><option value="unavailable">Bloccati</option>
                {kind === "glass" && list.can_edit_price && <option value="no_price">Senza prezzo</option>}
              </select></label>
            </div>
            <button className="secondary justify-self-start">Applica filtri</button>
          </Form>
          <ServiceProductList key={`${selected.id}:${kind}:${menuId}:${page}:${q}:${category}:${availability}`}
            restaurant={selected.id} kind={kind} list={list} />
        </> : moduleResult?.error || listResult?.error || pairingResult?.error
          ? <p className="error" role="alert">Modulo non disponibile o accesso revocato. Ricarica la pagina.</p>
          : <p className="note">{modules.length ? "Questo modulo non è autorizzato per il locale."
            : "SuPeR non ha ancora abilitato funzionalità operative per questo ristorante."}</p>}
          {kind && (list || pairings) && (pages > 1 || page > 1) && <nav className="flex flex-wrap items-center gap-2" aria-label="Paginazione referenze">
            {page > 1 && <Link prefetch={false} className="secondary compact" href={link(kind, Math.min(page - 1, pages))}>Precedente</Link>}
            <span className="note">Pagina {page} di {pages}</span>
            {page < pages && page < 10000 && <Link prefetch={false} className="secondary compact" href={link(kind, page + 1)}>Successiva</Link>}
          </nav>}
        </ServiceTabs>
      </section>}
    </div>
      </main>
    </ServiceRuntime>
  </GlassPriceDraftProvider>;
}
