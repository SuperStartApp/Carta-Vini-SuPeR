"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Circle, Cylinder, Droplets, Grape, Leaf, Search, Sparkles, Wine, WineOff } from "lucide-react";
import type { Label } from "../lib/models";
import { publicOrdinaryMenus, type PublicCocktailCategory, type PublicMenuCategory, type PublicOrdinaryMenu } from "../lib/menu";
import { searchable } from "../lib/search";
import { regionRank } from "../lib/wine-geography";
import type { ServingMode } from "../lib/pairing-mode";
import { emptyFilters, selectFilters, WineFilterPanel, type FilterOptions, type SelectFilter, type WineFilters } from "./public-wine-filters";
import { PublicDishes } from "./public-dishes";
import { PublicFooter } from "./public-footer";
import type { NewsletterSettings } from "../lib/newsletter";
import { ExternalImage, safeImage, translated, type Language } from "./public-presentation";
import { PublicSpecials, specialLabels } from "./public-specials";
import { specialPath, type SpecialPublic } from "../lib/special-menus";
import Link from "next/link";

type Named = { id: string; name: string };
export type PublicWine = {
  id: string; name: string; category_id: string; winery: Named;
  country: Label & { code: string }; region: Label; bottle_price: number; glass_price?: number;
  image_url?: string; vintage?: number; volume_ml?: number; alcohol_pct?: number;
  nose_it?: string; nose_en?: string; palate_it?: string; palate_en?: string;
  grapes: (Named & { percentage?: number })[]; aging: Label[];
  appellation?: Named; appellation_detail?: string; characteristics?: Label[];
};
export type PublicMenu = {
  restaurant: { name: string; slug: string; logo_url?: string; primary_color: string; instagram_url?: string; show_glass_section?: boolean; newsletter?: NewsletterSettings | null };
  wine_categories: Label[];
  wines: PublicWine[];
  menu: PublicMenuCategory[];
  menus?: PublicOrdinaryMenu[];
  cocktails?: PublicCocktailCategory[];
  has_special_menus?: boolean;
};

const copy = {
  it: {
    list: "Carta vini", search: "Cerca nella carta", filter: "Filtri", all: "Tutti",
    country: "Nazione", region: "Regione", winery: "Cantina", grape: "Vitigno", aging: "Affinamento",
    price: "Prezzo bottiglia", glass: "Disponibile al calice", reset: "Azzera filtri", categories: "Categorie della carta",
    bottle: "Bottiglia", glassPrice: "Calice", none: "Nessun vino corrisponde alla ricerca.", empty: "La carta vini è in aggiornamento.",
    grapes: "Vitigni", nose: "Olfatto", palate: "Gusto", from: "Da", under: "Meno di", language: "Lingua",
    close: "Chiudi", remove: "Rimuovi", findOption: "Cerca opzione", showWines: "Mostra vini",
    menu: "Menù", navigation: "Profilo del ristorante", backToDish: "Torna al piatto",
    drink: "Drink",
    byGlass: "Vini al calice",
    appellation: "Denominazione", characteristics: "Caratteristiche",
  },
  en: {
    list: "Wine list", search: "Search the wine list", filter: "Filters", all: "All",
    country: "Country", region: "Region", winery: "Winery", grape: "Grape", aging: "Ageing",
    price: "Bottle price", glass: "Available by the glass", reset: "Clear filters", categories: "Wine categories",
    bottle: "Bottle", glassPrice: "Glass", none: "No wines match your search.", empty: "The wine list is being updated.",
    grapes: "Grapes", nose: "Nose", palate: "Palate", from: "From", under: "Under", language: "Language",
    close: "Close", remove: "Remove", findOption: "Find option", showWines: "Show wines",
    menu: "Menu", navigation: "Restaurant sections", backToDish: "Back to the dish",
    drink: "Drink",
    byGlass: "Wines by the glass",
    appellation: "Appellation", characteristics: "Wine characteristics",
  },
};

function label(item: Label, lang: Language) {
  return translated(item.name_it, item.name_en, lang);
}

function groups(wines: PublicWine[]) {
  const countries = new Map<string, {
    country: PublicWine["country"];
    regions: Map<string, { region: Label; wines: PublicWine[] }>;
  }>();
  for (const wine of wines) {
    const country = countries.get(wine.country.id) ?? { country: wine.country, regions: new Map() };
    countries.set(wine.country.id, country);
    const region = country.regions.get(wine.region.id) ?? { region: wine.region, wines: [] };
    country.regions.set(wine.region.id, region);
    region.wines.push(wine);
  }
  return [...countries.values()].map(({ country, regions }) => ({
    country,
    regions: [...regions.values()].sort((a, b) =>
      (country.code === "IT" ? regionRank(a.region.name_it) - regionRank(b.region.name_it) : 0)
      || a.region.name_it.localeCompare(b.region.name_it, "it") || a.region.id.localeCompare(b.region.id)),
  }));
}

function options(items: { id: string; name: string }[], lang: Language) {
  return [...new Map(items.map(item => [item.id, item.name]))].sort((a, b) => a[1].localeCompare(b[1], lang));
}

function flag(code: string) {
  return /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...Array.from(code, char => char.charCodeAt(0) + 127397)) : "";
}

function categoryIcon(category: Label) {
  const names = searchable(`${category.name_it} ${category.name_en ?? ""}`);
  if (/\b(bollicine|spumant[ei]|sparkling|champagne|prosecco)\b/.test(names)) return Sparkles;
  if (/\b(ross[oi]|red[s]?|rosat[oi]|rose)\b/.test(names)) return Wine;
  if (/\b(bianc[oh]|bianchi|white[s]?)\b/.test(names)) return Droplets;
  if (/\b(analcolic[oi]|alcohol.free)\b/.test(names)) return WineOff;
  return Circle;
}

function accentColors(hex: string) {
  const rgb = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));
  const luminance = (channels: number[]) => channels.reduce((total, channel, index) => {
    const s = channel / 255;
    const linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    return total + linear * [0.2126, 0.7152, 0.0722][index];
  }, 0);
  const whiteContrast = (channels: number[]) => 1.05 / (luminance(channels) + 0.05);
  let ink = rgb;
  const washLight = luminance([243, 240, 233]) + 0.05;
  while (washLight / (luminance(ink) + 0.05) < 4.5) {
    ink = ink.map(channel => Math.floor(channel * 0.95));
  }
  return {
    "--restaurant-accent": hex,
    "--accent-ink": `rgb(${ink.join(", ")})`,
    "--accent-tab-text": whiteContrast(rgb) >= 4.5 ? "#fff" : "#000",
  } as CSSProperties;
}

function WineRow({ wine, lang, money, onBack, glassOnly, mode }: { wine: PublicWine; lang: Language; money: Intl.NumberFormat; onBack?: () => void; glassOnly?: boolean; mode?: ServingMode }) {
  const t = copy[lang];
  const nose = translated(wine.nose_it, wine.nose_en, lang);
  const palate = translated(wine.palate_it, wine.palate_en, lang);
  const image = safeImage(wine.image_url);
  const number = new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-IE");
  const facts = [
    wine.vintage != null && String(wine.vintage),
    wine.volume_ml != null && `${number.format(wine.volume_ml)} ml`,
    wine.alcohol_pct != null && `${number.format(wine.alcohol_pct)}% vol`,
  ].filter(Boolean);
  const grapes = wine.grapes.map(grape =>
    grape.percentage == null ? grape.name : `${grape.name} ${number.format(grape.percentage)}%`).join(", ");
  const aging = wine.aging.map(method => label(method, lang)).filter(Boolean).join(", ");
  const detail = wine.appellation_detail?.trim();
  const classification = [
    detail && searchable(detail) !== searchable(wine.name) ? detail : "",
    wine.appellation?.name,
  ].filter(Boolean).join(" ");
  const characteristics = (wine.characteristics ?? []).map(item => ({ id: item.id, name: label(item, lang) })).filter(item => item.name);
  const notes = [
    { title: t.grapes, value: grapes, Icon: Grape },
    { title: t.aging, value: aging, Icon: Cylinder },
    { title: t.nose, value: nose, Icon: Leaf },
    { title: t.palate, value: palate, Icon: Droplets },
  ].filter(note => note.value);
  const Title = glassOnly ? "h5" : "h4";
  return <article className={glassOnly ? "wine-row wine-row-glass" : "wine-row"} id={`wine-${wine.id}`} tabIndex={-1}>
    <div className="wine-overview">
      {image && <ExternalImage key={image} url={image} alt={wine.name} className="wine-image" />}
      <div className="wine-info">
        <p className="wine-winery">{wine.winery.name}</p>
        <Title className="wine-name">{wine.name}</Title>
        {classification && <p className="wine-appellation">{classification}</p>}
        {facts.length > 0 && <p className="wine-facts">{facts.join(" · ")}</p>}
        {characteristics.length > 0 && <ul className="wine-characteristics" aria-label={t.characteristics}>
          {characteristics.map(item => <li key={item.id}>{item.name}</li>)}
        </ul>}
        <dl className="wine-prices">
          {!glassOnly && mode !== "glass" && <div><dt>{t.bottle}</dt><dd>{money.format(wine.bottle_price)}</dd></div>}
          {mode !== "bottle" && wine.glass_price != null && wine.glass_price > 0 && <div><dt>{t.glassPrice}</dt><dd>{money.format(wine.glass_price)}</dd></div>}
        </dl>
      </div>
    </div>
    {notes.length > 0 && <dl className="wine-notes">{notes.map(({ title, value, Icon }) =>
      <div key={title}><dt><Icon size={13} aria-hidden="true" />{title}</dt><dd>{value}</dd></div>,
    )}</dl>}
    {onBack && <button className="boutique-filter-button mt-3" type="button" onClick={onBack}>{t.backToDish}</button>}
  </article>;
}

function priceBand(price: number) {
  return price < 25 ? "under25" : price < 50 ? "25to50" : "50up";
}

function matchesFilters(wine: PublicWine, filters: WineFilters, ignore?: SelectFilter) {
  return (!filters.country || ignore === "country" || wine.country.id === filters.country)
    && (!filters.region || ignore === "region" || wine.region.id === filters.region)
    && (!filters.winery || ignore === "winery" || wine.winery.id === filters.winery)
    && (!filters.grape || ignore === "grape" || wine.grapes.some(grape => grape.id === filters.grape))
    && (!filters.aging || ignore === "aging" || wine.aging.some(aging => aging.id === filters.aging))
    && (!filters.price || ignore === "price" || priceBand(wine.bottle_price) === filters.price)
    && (!filters.appellation || ignore === "appellation" || wine.appellation?.id === filters.appellation)
    && filters.characteristics.every(id => wine.characteristics?.some(item => item.id === id))
    && (!filters.glass || (wine.glass_price ?? 0) > 0);
}

export function PublicWineList({ menu, initialSpecial, initialView, initialLanguage = "it", canonical }: {
  menu: PublicMenu; initialSpecial?: SpecialPublic; initialView?: string;
  initialLanguage?: Language; canonical?: string | null;
}) {
  const ordinaryMenus = publicOrdinaryMenus(menu);
  const cocktails = menu.cocktails ?? [];
  const hasCocktails = cocktails.length > 0;
  const hasWine = menu.wines.length > 0;
  const requestedMenu = ordinaryMenus.find(item => initialView === item.id || (initialView === "menu" && item.is_default))
    ?? (initialView === "menu" ? ordinaryMenus[0] : undefined);
  const [view, setView] = useState(
    initialSpecial ? "special" : requestedMenu?.id ?? (initialView === "cocktail" && hasCocktails ? "cocktail"
      : initialView === "wine" && hasWine ? "wine"
        : hasWine ? "wine" : ordinaryMenus[0]?.id ?? (hasCocktails ? "cocktail" : "wine")),
  );
  const [special, setSpecial] = useState(initialSpecial);
  const [specialStatus, setSpecialStatus] = useState<"ready" | "loading" | "empty" | "error">("ready");
  const [pairing, setPairing] = useState<{ wineId: string; dishId: string; mode: ServingMode; menuId: string }>();
  const [destination, setDestination] = useState<{ id: string }>();
  const [lang, setLang] = useState<Language>(initialLanguage);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const sectionTabs = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!destination) return;
    const target = document.getElementById(destination.id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }, [destination]);
  useEffect(() => {
    const nav = sectionTabs.current;
    const active = nav?.querySelector('[aria-current="page"],[aria-pressed="true"]');
    if (!nav || !active) return;
    const bounds = nav.getBoundingClientRect();
    const tab = active.getBoundingClientRect();
    if (tab.left < bounds.left) nav.scrollLeft += tab.left - bounds.left;
    else if (tab.right > bounds.right) nav.scrollLeft += tab.right - bounds.right;
  }, [view, lang]);
  const t = copy[lang];
  const currentMenu = ordinaryMenus.find(item => item.id === view);
  const shownMenu = currentMenu ?? ordinaryMenus.find(item => item.id === pairing?.menuId);
  const menuName = (item: PublicOrdinaryMenu) => (lang === "en" && item.name_en?.trim()) || item.name_it;
  const subtitle = currentMenu && ((lang === "en" && currentMenu.subtitle_en?.trim()) || currentMenu.subtitle_it);
  async function loadSpecial(occasion?: string) {
    setView("special");
    setSpecialStatus("loading");
    try {
      const query = occasion ? `?occasione=${encodeURIComponent(occasion)}` : "";
      const response = await fetch(`${specialPath(menu.restaurant.slug)}${query}`, { cache: "no-store" });
      if (response.status === 404) {
        setSpecial(undefined);
        setSpecialStatus("empty");
        return;
      }
      if (!response.ok) throw new Error();
      setSpecial(await response.json() as SpecialPublic);
      setSpecialStatus("ready");
    } catch {
      setSpecial(undefined);
      setSpecialStatus("error");
    }
  }
  const money = new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-IE", { style: "currency", currency: "EUR" });
  const query = searchable(search);
  const glassWines = menu.wines.filter(wine => (wine.glass_price ?? 0) > 0);
  const hasGlass = menu.restaurant.show_glass_section !== false && glassWines.length > 0;
  const glassTab = hasGlass && category === "glass";
  const searched = menu.wines.filter(w => {
    const text = [w.name, w.winery.name, label(w.country, lang), label(w.region, lang), w.vintage,
      w.appellation?.name, w.appellation_detail, ...(w.characteristics ?? []).map(item => label(item, lang)),
      ...w.grapes.map(g => g.name), ...w.aging.map(a => label(a, lang))].join(" ");
    return searchable(text).includes(query);
  });
  const scoped = Boolean(filters.appellation || filters.characteristics.length);
  const unscoped = (current: WineFilters) => ({ ...current, appellation: "", characteristics: [] });
  const base = searched.filter(w => matchesFilters(w, unscoped(filters)));
  const categoryIds = new Set(base.map(w => w.category_id));
  // Una combinazione senza risultati resta nella sua categoria e può essere rimossa.
  const tabs = menu.wine_categories.filter(c => categoryIds.has(c.id) || (scoped && c.id === category));
  const active = tabs.find(c => c.id === category)?.id ?? tabs[0]?.id;
  const searchScope = glassTab ? searched.filter(w => (w.glass_price ?? 0) > 0) : searched;
  const matching = (current: WineFilters) => searchScope.filter(w =>
    (glassTab || !(current.appellation || current.characteristics.length) || w.category_id === active) && matchesFilters(w, current));

  function getOptions(current: WineFilters): FilterOptions {
    const relevant = (key: SelectFilter) => searchScope.filter(w => matchesFilters(w, unscoped(current), key));
    const names = (key: SelectFilter, getItems: (wine: PublicWine) => Named[]) => {
      const items = relevant(key).flatMap(getItems);
      if (current[key]) {
        const selected = menu.wines.flatMap(getItems).find(item => item.id === current[key]);
        if (selected) items.push(selected);
      }
      return options(items, lang);
    };
    const localized = (item: Label) => ({ id: item.id, name: label(item, lang) });
    const prices: [string, string][] = [
      ["under25", `${t.under} ${money.format(25)}`],
      ["25to50", `${money.format(25)} – < ${money.format(50)}`],
      ["50up", `${t.from} ${money.format(50)}`],
    ];
    const bands = new Set<string>(relevant("price").map(w => priceBand(w.bottle_price)));
    const categoryWines = glassTab ? glassWines : menu.wines.filter(w => w.category_id === active);
    return {
      country: names("country", w => [localized(w.country)]),
      region: names("region", w => [localized(w.region)]),
      winery: names("winery", w => [w.winery]),
      grape: names("grape", w => w.grapes),
      aging: names("aging", w => w.aging.map(localized)),
      price: prices.filter(([id]) => id === current.price || bands.has(id)),
      appellation: options(categoryWines.flatMap(w => w.appellation ? [w.appellation] : []), lang),
      characteristics: options(categoryWines.flatMap(w => (w.characteristics ?? []).map(localized)), lang),
    };
  }
  const visible = matching(filters);
  function renderGroups(wines: PublicWine[], glassOnly = false) {
    const Country = glassOnly ? "h3" : "h2";
    const Region = glassOnly ? "h4" : "h3";
    return groups(wines).map(({ country, regions }) => <section className="country-group" key={country.id}>
      <Country className="country-title"><span aria-hidden="true">{flag(country.code)}</span>{label(country, lang)}</Country>
      {regions.map(({ region, wines }) => <section className="region-group" key={region.id}>
        <Region className="region-title">{label(region, lang)}</Region>
        {wines.map(wine => <WineRow key={wine.id} wine={wine} lang={lang} money={money} glassOnly={glassOnly}
          mode={pairing?.wineId === wine.id ? pairing.mode : undefined}
          onBack={pairing?.wineId === wine.id ? () => {
            setView(pairing.menuId); setDestination({ id: `dish-${pairing.dishId}` }); setPairing(undefined);
          } : undefined} />)}
      </section>)}
    </section>);
  }
  const accent = /^#[0-9a-f]{6}$/i.test(menu.restaurant.primary_color) ? menu.restaurant.primary_color : "#711f3a";
  const logo = safeImage(menu.restaurant.logo_url);
  const brandIcon = <Wine size={29} aria-hidden="true" />;
  function selectCategory(id: string) {
    if ((glassTab ? "glass" : active) === id) return;
    const bar = tabsRef.current;
    const list = listRef.current;
    if (bar && list && bar.getBoundingClientRect().top <= 1) {
      window.scrollTo(0, window.scrollY + list.getBoundingClientRect().top - bar.offsetHeight);
    }
    setFilters(current => id === "glass" ? { ...unscoped(current), price: "", glass: false } : unscoped(current));
    setCategory(id);
  }

  return <main className="public-page" lang={lang} style={accentColors(accent)}>
    <div className="public-wrap">
      <div className="public-languages" aria-label={t.language} role="group">
        {(["it", "en"] as const).map(item => <button key={item} lang={item} type="button" aria-pressed={lang === item} onClick={() => setLang(item)}>
          {item.toUpperCase()}
        </button>)}
      </div>
      <header className="public-header">
        <div className="public-logo">{logo ? <ExternalImage key={logo} url={logo} alt="" className="max-h-20 max-w-44 object-contain" fallback={brandIcon} /> : brandIcon}</div>
        <p>{menu.restaurant.name}</p>
        <h1>{view === "special" ? specialLabels[lang] : view === "cocktail" ? "Drink List" : currentMenu ? menuName(currentMenu) : t.list}</h1>
        {subtitle && <p className="public-menu-subtitle">{subtitle}</p>}
        <div className="boutique-ornament" aria-hidden="true"><Grape size={15} /></div>
      </header>
      {(ordinaryMenus.length > 0 || hasCocktails || menu.has_special_menus) && <nav ref={sectionTabs} className="tabs public-section-tabs" aria-label={t.navigation}>
        {initialSpecial ? (["wine", "menu", "cocktail"] as const).map(section => initialSpecial.sections?.[section] &&
          <Link key={section} href={`/r/${menu.restaurant.slug}?sezione=${section}&lingua=${lang}`} prefetch={false}>
            {section === "wine" ? t.list : section === "menu" ? t.menu : t.drink}
          </Link>) : <>
          {hasWine && <button type="button" aria-pressed={view === "wine"} onClick={() => setView("wine")}>{t.list}</button>}
          {ordinaryMenus.map(item => <a key={item.id} aria-current={view === item.id ? "page" : undefined}
            href={`${canonical ?? `/r/${menu.restaurant.slug}`}?sezione=${item.id}&lingua=${lang}`}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
              event.preventDefault();
              setPairing(undefined);
              setView(item.id);
            }}>{menuName(item)}</a>)}
          {hasCocktails && <button type="button" aria-pressed={view === "cocktail"} onClick={() => setView("cocktail")}>{t.drink}</button>}
        </>}
        {menu.has_special_menus && <button type="button" aria-pressed={view === "special"} disabled={specialStatus === "loading"}
          onClick={() => { if (view !== "special" || specialStatus !== "ready") void loadSpecial(); }}>{specialLabels[lang]}</button>}
      </nav>}
      {view === "special" && <>
        {specialStatus === "loading" && <p className="public-empty" role="status">{lang === "it" ? "Caricamento…" : "Loading…"}</p>}
        {specialStatus === "empty" && <p className="public-empty" role="status">{lang === "it" ? "Nessuna occasione disponibile." : "No occasions available."}</p>}
        {specialStatus === "error" && <p className="public-empty" role="alert">{lang === "it" ? "Menù speciali temporaneamente non disponibili." : "Special menus temporarily unavailable."}</p>}
        {specialStatus === "ready" && special && <PublicSpecials key={special.occasion?.id} data={special} lang={lang}
          onOccasion={slug => void loadSpecial(slug)} canonical={canonical} />}
        {(specialStatus === "empty" || specialStatus === "error") && <button type="button" className="boutique-filter-button"
          onClick={() => void loadSpecial()}>{lang === "it" ? "Riprova" : "Try again"}</button>}
      </>}
      {hasCocktails && <div hidden={view !== "cocktail"}><PublicDishes kind="cocktail" lang={lang} money={money}
        categories={cocktails.map(category => ({ ...category, dishes: category.cocktails }))} /></div>}
      {shownMenu && <div key={shownMenu.id} hidden={!currentMenu}><PublicDishes categories={shownMenu.categories} wines={menu.wines} lang={lang} money={money}
        onWine={(wine, dishId, mode) => {
          if (!searched.some(result => result.id === wine.id)) setSearch("");
          setFilters(current => {
            const compatible = { ...emptyFilters, glass: current.glass && (wine.glass_price ?? 0) > 0 };
            for (const key of selectFilters) {
              if (matchesFilters(wine, { ...emptyFilters, [key]: current[key] })) compatible[key] = current[key];
            }
            compatible.characteristics = current.characteristics.filter(id => wine.characteristics?.some(item => item.id === id));
            return compatible;
          });
          setCategory(mode === "glass" && hasGlass ? "glass" : wine.category_id);
          setPairing({ wineId: wine.id, dishId, mode, menuId: shownMenu.id }); setView("wine"); setDestination({ id: `wine-${wine.id}` });
        }} /></div>}
      <div hidden={view !== "wine"}>
      {menu.wines.length > 0 && <>
        <div className="public-tools">
          <label className="search-public"><Search size={18} aria-hidden="true" />
            <input type="search" value={search} placeholder={t.search} aria-label={t.search} onChange={e => setSearch(e.target.value)} />
          </label>
          <WineFilterPanel active={filters} glassOnly={glassTab} count={draft => matching(draft).length}
            options={getOptions} onApply={draft => {
              if (!glassTab && (draft.appellation || draft.characteristics.length) && active) setCategory(active);
              setFilters(draft);
            }} copy={t} />
        </div>
        {(tabs.length > 0 || hasGlass) && <nav ref={tabsRef} className="tabs public-tabs" aria-label={t.categories}>
          {tabs.map(c => {
            const Icon = categoryIcon(c);
            return <button type="button" key={c.id} aria-pressed={!glassTab && c.id === active} onClick={() => selectCategory(c.id)}>
              <Icon size={14} aria-hidden="true" />{label(c, lang)}
            </button>;
          })}
          {hasGlass && <button type="button" aria-pressed={glassTab} onClick={() => selectCategory("glass")}>
            <Wine size={14} aria-hidden="true" />{t.byGlass}
          </button>}
        </nav>}
      </>}
      {!visible.length && <p className="public-empty" role="status">{menu.wines.length ? t.none : t.empty}</p>}
      <div ref={listRef} className="public-results">{glassTab ? menu.wine_categories.map(category => {
        const wines = visible.filter(wine => wine.category_id === category.id);
        return wines.length > 0 && <section className="glass-group" key={category.id}>
          <h2>{label(category, lang)}</h2>
          {renderGroups(wines, true)}
        </section>;
      }) : renderGroups(visible.filter(wine => wine.category_id === active))}</div>
      </div>
      <PublicFooter lang={lang} instagramUrl={menu.restaurant.instagram_url} slug={menu.restaurant.slug}
        newsletter={menu.restaurant.newsletter} />
    </div>
  </main>;
}
