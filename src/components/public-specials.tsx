"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { allergenLegend } from "../lib/allergen-legend";
import { bookingHref, specialDates, specialPath, type SpecialPublic } from "../lib/special-menus";
import { AllergenIcon } from "./allergen-icon";
import { ExternalImage, safeImage, translated, type Language } from "./public-presentation";

export const specialLabels = { it: "Menù Speciali", en: "Special Menus" };

export function PublicSpecials({ data, lang, onOccasion, canonical }: {
  data: SpecialPublic; lang: Language; onOccasion: (slug: string) => void; canonical?: string | null;
}) {
  const occasion = data.occasion;
  const [selected, setSelected] = useState("");
  const [share, setShare] = useState<{ copied?: boolean; url?: string }>({});
  const menu = occasion?.menus.find(entry => entry.id === selected) ?? occasion?.menus[0];
  if (!occasion || !menu) return null;
  const tr = (it?: string, en?: string) => translated(it, en, lang);
  const locale = lang === "it" ? "it-IT" : "en-IE";
  const dates = specialDates(occasion, locale);
  const number = new Intl.NumberFormat(locale);
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" });
  const price = (entry: typeof menu) => entry.price == null ? "" : money.format(Number(entry.price));
  const href = bookingHref(occasion.booking_kind, occasion.booking_value);
  const used = new Set(menu.groups.flatMap(group => group.items.flatMap(item => item.allergens)));
  const allergens = allergenLegend.filter(allergen => used.has(allergen.id));
  const inclusions = tr(menu.inclusions_it, menu.inclusions_en);
  const shareLabel = tr("Condividi l’occasione", "Share this occasion");

  async function shareOccasion() {
    if (!occasion) return;
    const url = canonical ? `${canonical}/speciali/${occasion.slug}`
      : new URL(specialPath(data.restaurant.slug, occasion.slug), window.location.origin).href;
    setShare({});
    if (navigator.share) {
      try { await navigator.share({ title: tr(occasion.title_it, occasion.title_en), url }); return; }
      catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setShare({ copied: true }); }
    catch { setShare({ url }); }
  }

  return <section className="public-results special-public">
    {data.occasions.length > 1 && <nav className="tabs public-tabs" aria-label={tr("Occasioni", "Occasions")}>
      {data.occasions.map(entry => <button type="button" key={entry.slug}
        aria-pressed={entry.slug === occasion.slug} onClick={() => { if (entry.slug !== occasion.slug) onOccasion(entry.slug); }}>{tr(entry.title_it, entry.title_en)}</button>)}
    </nav>}
    <header className="special-intro">
      {dates && <p className="special-dates">{dates}</p>}
      <h2>{tr(occasion.title_it, occasion.title_en)}</h2>
      {tr(occasion.description_it, occasion.description_en) && <p className="whitespace-pre-line">{tr(occasion.description_it, occasion.description_en)}</p>}
      {tr(occasion.conditions_it, occasion.conditions_en) && <p className="dish-description">{tr(occasion.conditions_it, occasion.conditions_en)}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {href && <a className="special-book" href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
          {tr(occasion.booking_it, occasion.booking_en) || tr("Prenota", "Book now")}
        </a>}
        <button type="button" className="boutique-filter-button" onClick={() => void shareOccasion()}><Share2 size={15} aria-hidden="true" />{shareLabel}</button>
      </div>
      {share.copied && <p role="status" className="text-sm">{tr("Link copiato.", "Link copied.")}</p>}
      {share.url && <label className="text-sm">{tr("Copia il link", "Copy the link")}
        <input type="url" readOnly value={share.url} onFocus={event => event.target.select()} /></label>}
    </header>
    {occasion.menus.length > 1 && <nav className="tabs special-paths" aria-label={tr("Percorsi", "Menus")}>
      {occasion.menus.map(entry => <button type="button" key={entry.id} aria-pressed={entry.id === menu.id}
        onClick={() => setSelected(entry.id)}><span>{tr(entry.title_it, entry.title_en)}</span>{price(entry) && <strong>{price(entry)}</strong>}</button>)}
    </nav>}
    <section className="special-menu">
      <div className="special-menu-title">
        <h3>{tr(menu.title_it, menu.title_en)}</h3>
        {(price(menu) || tr(menu.price_label_it, menu.price_label_en)) && <p>
          {price(menu) && <strong>{price(menu)}</strong>} {tr(menu.price_label_it, menu.price_label_en)}
        </p>}
      </div>
      {tr(menu.description_it, menu.description_en) && <p className="dish-description">{tr(menu.description_it, menu.description_en)}</p>}
      {inclusions && <p className="special-inclusions"><strong>{tr("Inclusioni", "What’s included")}</strong> {inclusions}</p>}
      {menu.groups.map(group => <section className="special-group" key={group.id}>
        <h4 className="region-title">{tr(group.title_it, group.title_en)}</h4>
        {group.items.map(item => {
          const wine = item.wine;
          const image = safeImage(wine?.image_url);
          const grapes = wine?.grapes?.map(grape => grape.percentage == null ? grape.name : `${grape.name} ${number.format(grape.percentage)}%`).join(", ");
          return <article className="special-course" key={item.id}>
            {image && wine && <ExternalImage url={image} alt={wine.name} className="special-bottle" />}
            <div className="min-w-0">
              {wine && <p className="wine-winery">{wine.winery}</p>}
              {(wine || tr(item.title_it, item.title_en)) && <h5 className="wine-name">{wine?.name ?? tr(item.title_it, item.title_en)}</h5>}
              {wine && <p className="wine-facts">{[wine.appellation, wine.appellation_detail, tr(wine.region_it, wine.region_en),
                wine.vintage, wine.volume_ml && `${number.format(wine.volume_ml)} ml`, wine.alcohol_pct && `${number.format(wine.alcohol_pct)}% vol`].filter(Boolean).join(" · ")}</p>}
              {tr(item.description_it, item.description_en) && <p className="dish-description">{tr(item.description_it, item.description_en)}</p>}
              {wine && <p className="wine-facts">{[grapes, tr(wine.nose_it, wine.nose_en),
                tr(wine.palate_it, wine.palate_en)].filter(Boolean).join(" · ")}</p>}
              {item.allergens.length > 0 && <ul className="dish-allergens mt-2" aria-label={tr("Allergeni", "Allergens")}>
                {allergens.filter(a => item.allergens.includes(a.id)).map(a => <li className="dish-allergen-badge" key={a.id}>
                  <AllergenIcon id={a.id} size={13} />{a.id}<span className="sr-only"> {tr(a.name_it, a.name_en)}</span>
                </li>)}
              </ul>}
            </div>
          </article>;
        })}
      </section>)}
    </section>
    {allergens.length > 0 && <details className="mt-5">
      <summary className="boutique-filter-button cursor-pointer">{tr("Legenda allergeni", "Allergen guide")}</summary>
      <dl className="allergen-guide">{allergens.map(a => <div key={a.id}>
        <dt><AllergenIcon id={a.id} />{a.id}. {tr(a.name_it, a.name_en)}</dt><dd>{tr(a.description_it, a.description_en)}</dd>
      </div>)}</dl>
      <p className="dish-warning">{tr("In caso di allergie o intolleranze, chiedi al personale ulteriori informazioni e verifica il rischio di contaminazioni crociate.",
        "If you have an allergy or intolerance, ask our staff for more information and to check the risk of cross-contact.")}</p>
    </details>}
  </section>;
}
