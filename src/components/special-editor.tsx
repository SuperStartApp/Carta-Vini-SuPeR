"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { searchSpecialWine, writeSpecial } from "../app/admin/special-actions";
import { allergenLegend } from "../lib/allergen-legend";
import { specialStatus, type BookingKind, type CatalogWine, type SpecialGroup, type SpecialItem, type SpecialMenu, type SpecialOccasion } from "../lib/special-menus";

const blankOccasion: SpecialOccasion = { id: "", slug: "", title_it: "", active: false, revision: 0, position: 0, menus: [] };
const newId = () => `new-${crypto.randomUUID()}`;
const euro = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

function Field({ label, value, onChange, type = "text", maxLength, required }: {
  label: string; value?: string | number; onChange: (value: string) => void; type?: string; maxLength?: number; required?: boolean;
}) {
  return <label className="grid gap-1 text-sm">{label}{type === "textarea"
    ? <textarea rows={2} value={value ?? ""} maxLength={maxLength} onChange={e => onChange(e.target.value)} />
    : <input type={type} value={value ?? ""} maxLength={maxLength} required={required} min={type === "number" ? 0 : undefined}
      step={type === "number" ? "any" : undefined} onChange={e => onChange(e.target.value)} />}</label>;
}

function LanguageFields({ label, it, en, onChange, long = false, limit, required }: {
  label: string; it?: string; en?: string; onChange: (language: "it" | "en", value: string) => void;
  long?: boolean; limit?: number; required?: boolean;
}) {
  return <div className="grid gap-2 sm:grid-cols-2">
    {(["it", "en"] as const).map(lang => <Field key={lang} label={`${label} ${lang.toUpperCase()}`} value={lang === "it" ? it : en}
      type={long ? "textarea" : "text"} maxLength={limit ?? (long ? 3000 : 160)}
      required={required && lang === "it"} onChange={value => onChange(lang, value)} />)}
  </div>;
}

function Ordered<T extends { id: string }>({ items, onChange, summary, render }: {
  items: T[]; onChange: (items: T[]) => void; summary: (item: T, index: number) => ReactNode;
  render: (item: T, patch: (patch: Partial<T>) => void) => ReactNode;
}) {
  function move(from: number, to: number) {
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  }
  return items.map((item, index) => <details key={item.id} open={item.id.startsWith("new-")} className="rounded-lg border border-current/15">
    <summary className="cursor-pointer px-3 py-2 font-medium wrap-break-word">{summary(item,index)}</summary>
    <div className="grid gap-2 border-t border-current/10 p-3">
    <div className="flex justify-end gap-2">
      <button type="button" className="secondary" aria-label="Sposta su" disabled={!index} onClick={() => move(index, index - 1)}><ArrowUp size={16} /></button>
      <button type="button" className="secondary" aria-label="Sposta giù" disabled={index === items.length - 1} onClick={() => move(index, index + 1)}><ArrowDown size={16} /></button>
      <button type="button" className="secondary" aria-label="Rimuovi" onClick={() => onChange(items.filter(entry => entry.id !== item.id))}><Trash2 size={16} /></button>
    </div>
    {render(item, patch => onChange(items.map(entry => entry.id === item.id ? { ...entry, ...patch } : entry)))}
    </div>
  </details>);
}

function WinePicker({ item, update }: { item: SpecialItem; update: (patch: Partial<SpecialItem>) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CatalogWine[]>();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const name = (wine: CatalogWine) => [wine.name, wine.winery, wine.vintage, wine.volume_ml ? `${wine.volume_ml} ml` : null].filter(Boolean).join(" · ");
  return <div className="grid gap-2">
    {item.wine && <p className="font-semibold">{name(item.wine)}</p>}
    <Field label="Nome vino a catalogo" value={query} onChange={setQuery} />
    <button className="secondary justify-self-start" type="button" disabled={query.trim().length < 2 || pending} onClick={() => start(async () => {
      setError(false);
      try { setResults(await searchSpecialWine(query)); } catch { setError(true); }
    })}>{pending ? "Ricerca…" : "Cerca vino"}</button>
    {error && <p role="alert">Ricerca non disponibile.</p>}
    {results && !results.length && <p role="status">Nessuna referenza trovata.</p>}
    {results?.map(wine => <button key={wine.id} className="secondary justify-self-start" type="button"
      onClick={() => { update({ wine_id: wine.id, wine }); setResults(undefined); }}>{name(wine)}</button>)}
  </div>;
}

function ItemEditor({ item, update }: { item: SpecialItem; update: (patch: Partial<SpecialItem>) => void }) {
  return <>
    <label className="grid gap-1 text-sm">Tipo di contenuto
      <select value={item.kind} onChange={e => update({ kind: e.target.value as SpecialItem["kind"], title_it: "",
        title_en: "", description_it: "", description_en: "", allergens: [], wine_id: undefined, wine: undefined })}>
        <option value="dish">Piatto</option><option value="wine">Vino</option><option value="text">Testo libero</option>
      </select>
    </label>
    {item.kind === "wine" ? <WinePicker item={item} update={update} /> : <>
      <LanguageFields label={item.kind === "dish" ? "Nome piatto" : "Titolo"} it={item.title_it} en={item.title_en}
        required={item.kind === "dish"} onChange={(lang, value) => update({ [`title_${lang}`]: value })} />
      <LanguageFields label="Descrizione" long it={item.description_it} en={item.description_en}
        onChange={(lang, value) => update({ [`description_${lang}`]: value })} />
    </>}
    {item.kind === "dish" && <fieldset className="grid gap-1 sm:grid-cols-2">
      <legend>Allergeni</legend>
      {allergenLegend.map(a => <label key={a.id} className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={item.allergens.includes(a.id)} onChange={e => update({
          allergens: e.target.checked ? [...item.allergens, a.id] : item.allergens.filter(id => id !== a.id),
        })} />{a.id}. {a.name_it}
      </label>)}
    </fieldset>}
  </>;
}

function GroupEditor({ group, update }: { group: SpecialGroup; update: (patch: Partial<SpecialGroup>) => void }) {
  return <>
    <LanguageFields label="Titolo gruppo" it={group.title_it} en={group.title_en} required
      onChange={(lang, value) => update({ [`title_${lang}`]: value })} />
    <Ordered items={group.items} onChange={items => update({ items })}
      summary={(item, index) => item.wine?.name || item.title_it || (item.kind === "text" && item.description_it?.slice(0,70)) || `Contenuto ${index + 1}`}
      render={(item, patch) => <ItemEditor item={item} update={patch} />} />
    <button type="button" className="secondary justify-self-start" disabled={group.items.length >= 40}
      onClick={() => update({ items: [...group.items, { id: newId(), kind: "dish", title_it: "", allergens: [] }] })}>Aggiungi contenuto</button>
  </>;
}

function MenuEditor({ menu, update }: { menu: SpecialMenu; update: (patch: Partial<SpecialMenu>) => void }) {
  return <>
    <LanguageFields label="Titolo percorso" it={menu.title_it} en={menu.title_en} required
      onChange={(lang, value) => update({ [`title_${lang}`]: value })} />
    <LanguageFields label="Descrizione percorso" long it={menu.description_it} en={menu.description_en}
      onChange={(lang, value) => update({ [`description_${lang}`]: value })} />
    <LanguageFields label="Inclusioni" long it={menu.inclusions_it} en={menu.inclusions_en}
      onChange={(lang, value) => update({ [`inclusions_${lang}`]: value })} />
    <Field label="Prezzo complessivo (€)" type="number" value={menu.price} onChange={price => update({ price })} />
    <LanguageFields label="Dicitura prezzo" limit={100} it={menu.price_label_it} en={menu.price_label_en}
      onChange={(lang, value) => update({ [`price_label_${lang}`]: value })} />
    <label className="flex items-center gap-2"><input type="checkbox" checked={menu.active}
      onChange={e => update({ active: e.target.checked })} /> Percorso attivo</label>
    <Ordered items={menu.groups} onChange={groups => update({ groups })}
      summary={(group,index) => <>{group.title_it || `Gruppo ${index + 1}`} <small className="note">· {group.items.length} {group.items.length === 1 ? "contenuto" : "contenuti"}</small></>}
      render={(group, patch) => <GroupEditor group={group} update={patch} />} />
    <button type="button" className="secondary justify-self-start" disabled={menu.groups.length >= 16}
      onClick={() => update({ groups: [...menu.groups, { id: newId(), title_it: "", items: [] }] })}>Aggiungi gruppo</button>
  </>;
}

export function SpecialEditor({ restaurant, initial, base, publicUrl }: {
  restaurant: string; initial?: SpecialOccasion; base: string; publicUrl: string;
}) {
  const router = useRouter();
  const [record, setRecord] = useState(initial ?? blankOccasion);
  const [pending, start] = useTransition();
  const [feedback, setFeedback] = useState("");
  const update = (patch: Partial<SpecialOccasion>) => setRecord(current => ({ ...current, ...patch }));
  function submit(operation: "save" | "duplicate" | "delete") {
    if (operation === "delete" && !window.confirm(`Eliminare definitivamente «${initial?.title_it}» e tutti i suoi percorsi?`)) return;
    setFeedback("");
    start(async () => {
      try {
        const result = await writeSpecial(restaurant, operation, record);
        if (!result.id) { setFeedback(result.error ?? "Operazione non riuscita."); return; }
        setFeedback("Operazione completata.");
        if (operation === "save" && record.id) router.refresh();
        else router.replace(operation === "delete" ? base : `${base}&occasione=${result.id}`);
      } catch { setFeedback("Operazione non riuscita. Riprova."); }
    });
  }
  return <form className="panel" onSubmit={e => { e.preventDefault(); submit("save"); }} onInvalidCapture={event => {
    for (let node = (event.target as Element).closest("details"); node; node = node.parentElement?.closest("details") ?? null) node.open = true;
  }}>
    <fieldset disabled={pending} className="grid gap-4">
      <legend className="mb-2 font-semibold">{initial ? "Modifica occasione" : "Nuova occasione"}</legend>
      <details open={!initial} className="rounded-lg border border-current/15">
        <summary className="cursor-pointer px-3 py-2 font-medium">Impostazioni generali
          {initial?.publication_status && <small className="note"> · {specialStatus[initial.publication_status]}</small>}
        </summary>
        <div className="grid gap-3 border-t border-current/10 p-3">
      <LanguageFields label="Titolo occasione" it={record.title_it} en={record.title_en} required
        onChange={(lang, value) => update({ [`title_${lang}`]: value })} />
      {initial ? <a className="break-all underline" href={`${publicUrl}/speciali/${record.slug}`} target="_blank" rel="noopener noreferrer">
        {publicUrl}/speciali/{record.slug}</a> :
        <Field label="Slug pubblico" value={record.slug} required maxLength={80} onChange={slug => update({ slug })} />}
      <LanguageFields label="Introduzione" long it={record.description_it} en={record.description_en}
        onChange={(lang, value) => update({ [`description_${lang}`]: value })} />
      <LanguageFields label="Date, orari e condizioni" long it={record.conditions_it} en={record.conditions_en}
        onChange={(lang, value) => update({ [`conditions_${lang}`]: value })} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Validità da" type="date" value={record.valid_from} onChange={valid_from => update({ valid_from })} />
        <Field label="Validità fino al" type="date" value={record.valid_until} onChange={valid_until => update({ valid_until })} />
        <Field label="Pubblica da (ora italiana)" type="datetime-local" value={record.publish_from} onChange={publish_from => update({ publish_from })} />
        <Field label="Ritira da (ora italiana)" type="datetime-local" value={record.publish_until} onChange={publish_until => update({ publish_until })} />
        <Field label="Ordinamento occasione" type="number" value={record.position} onChange={position => update({ position: Number(position) })} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={record.active}
          onChange={e => update({ active: e.target.checked })} /> Occasione attiva</label>
      </div>
      <label className="grid gap-1 text-sm">Prenotazione
        <select value={record.booking_kind ?? ""} onChange={e => update({ booking_kind: e.target.value as BookingKind | "", booking_value: "" })}>
          <option value="">Nessuna</option><option value="web">Link HTTPS</option><option value="whatsapp">WhatsApp</option>
          <option value="phone">Telefono</option><option value="email">Email</option>
        </select>
      </label>
      {record.booking_kind && <>
        <Field label={record.booking_kind === "web" ? "URL HTTPS" : record.booking_kind === "email" ? "Indirizzo email" : "Numero internazionale con +"}
          value={record.booking_value} maxLength={1000} required onChange={booking_value => update({ booking_value })} />
        <LanguageFields label="Testo pulsante" limit={100} it={record.booking_it} en={record.booking_en}
          onChange={(lang, value) => update({ [`booking_${lang}`]: value })} />
      </>}
        </div>
      </details>
      <h3 className="font-semibold">Percorsi</h3>
      <Ordered items={record.menus} onChange={menus => update({ menus })}
        summary={(menu,index) => <>{menu.title_it || `Percorso ${index + 1}`}
          {menu.price != null && menu.price !== "" && <small className="note"> · {euro.format(Number(menu.price))}</small>}</>}
        render={(menu, patch) => <MenuEditor menu={menu} update={patch} />} />
      <button type="button" className="secondary justify-self-start" disabled={record.menus.length >= 12}
        onClick={() => update({ menus: [...record.menus, { id: newId(), title_it: "", active: true, groups: [] }] })}>Aggiungi percorso</button>
      <div className="sticky bottom-0 z-10 flex flex-wrap gap-2 border-t border-current/15 bg-white py-3">
        <button type="submit" className="primary">{pending ? "Elaborazione…" : "Salva occasione"}</button>
        {initial && <button type="button" className="secondary" onClick={() => submit("duplicate")}>Duplica come bozza</button>}
        {initial && <button type="button" className="secondary" onClick={() => submit("delete")}>Elimina occasione</button>}
        {feedback && <p className="self-center text-sm" role="status">{feedback}</p>}
      </div>
    </fieldset>
  </form>;
}
