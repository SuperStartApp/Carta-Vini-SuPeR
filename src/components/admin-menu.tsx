"use client";

import { useRef, useState } from "react";
import { Check, Copy, Plus, Trash2, X } from "lucide-react";
import { saveDish, changeDish, saveMenuCategory, saveOrdinaryMenu, initCocktailCategories } from "../app/admin/menu-actions";
import type { Allergen, Dish, ListKind, MenuCategory, OrdinaryMenu, PairingOption } from "../lib/menu";
import { statuses } from "../lib/models";
import { searchable } from "../lib/search";
import { ActionForm } from "./action-form";
import { AllergenIcon } from "./allergen-icon";
import { PairingModeSelect } from "./pairing-mode-select";
import type { ServingMode } from "../lib/pairing-mode";
import { CategoryTabs, countByCategory, ListPagination, ListStatus, ResultCount, useAdminList } from "./admin-list-controls";

const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

function StatusOptions() {
  return Object.entries(statuses).map(([status, label]) => <option key={status} value={status}>{label}</option>);
}

function PriceInput({ value, optional = false }: { value?: number | null; optional?: boolean }) {
  return <input name="price" type="number" min="0" max="999999.99" step="0.01" defaultValue={value ?? undefined}
    required={!optional} placeholder={optional ? "Non impostato" : undefined} />;
}

function PositionInput({ value }: { value: number }) {
  return <input name="position" type="number" min={0} max={2147483647} step={1} defaultValue={value} required />;
}

function PairingPicker({ options, selected, onChange, modes, onMode }: {
  options: PairingOption[]; selected: string[]; onChange: (ids: string[]) => void;
  modes: Record<string, ServingMode>; onMode: (id: string, mode: ServingMode) => void;
}) {
  const [query, setQuery] = useState("");
  const byId = new Map(options.map(option => [option.wine_id, option]));
  const matching = options.filter(option => !selected.includes(option.wine_id)
    && searchable(`${option.name} ${option.winery}`).includes(searchable(query)));
  return <>
    <p className="note">{selected.length} di 2 vini scelti</p>
    {selected.map(id => <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line p-2" key={id}>
      <input type="hidden" name="wine" value={id} />
      <input type="hidden" name="serving_mode" value={modes[id] ?? "bottle"} />
      <span>{byId.get(id)?.name ?? "Vino non più assegnato"}</span>
      {byId.get(id)?.status !== "available" && <span className="note">{statuses[byId.get(id)?.status ?? "unavailable"]}</span>}
      <PairingModeSelect mode={modes[id] ?? "bottle"} canGlass={byId.get(id)?.glass_enabled === true && (byId.get(id)?.glass_price ?? 0) > 0}
        onChange={mode => onMode(id, mode)} />
      <button type="button" className="secondary compact" aria-label={`Rimuovi ${byId.get(id)?.name ?? "vino"}`}
        onClick={() => onChange(selected.filter(item => item !== id))}><X size={16} /></button>
    </div>)}
    <label>Cerca nella carta<input type="search" placeholder="Nome vino o cantina" value={query} onChange={event => setQuery(event.target.value)} /></label>
    <div className="max-h-60 overflow-y-auto divide-y divide-line">
      {!matching.length && <p className="note py-2">Nessun altro vino trovato nella carta.</p>}
      {matching.map(option => <button type="button" key={option.wine_id} disabled={selected.length >= 2}
        className="flex w-full items-center justify-between gap-2 py-2 text-left hover:bg-neutral-50"
        onClick={() => onChange([...selected, option.wine_id])}>
        <span><strong>{option.name}</strong><span className="note block">
          {[option.winery, option.category, statuses[option.status]].filter(Boolean).join(" · ")}
        </span><span className="note block">
          Bottiglia {money.format(option.bottle_price)}{option.glass_price != null ? ` · Calice ${money.format(option.glass_price)}` : ""}
        </span></span>
        <Plus size={17} aria-hidden="true" className="shrink-0" />
      </button>)}
    </div>
  </>;
}

function DishEditor({ restaurantId, kind, menuId, dish, categories, allergens, options, initialCategory, notice, onSaved, onNew, onCancel, onDirtyChange, onPendingChange }: {
  restaurantId: string; kind: ListKind; menuId?: string; dish?: Dish; categories: MenuCategory[]; allergens: Allergen[];
  options: PairingOption[]; initialCategory: string; notice: string;
  onSaved: (id: string, notice: string) => void; onNew: () => void; onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void; onPendingChange: (pending: boolean) => void;
}) {
  const [categoryId, setCategoryId] = useState(dish?.category_id ?? (initialCategory || categories[0]?.id || ""));
  const formula = kind === "menu" && categories.find(category => category.id === categoryId)?.formula_enabled === true;
  const [allergenIds, setAllergens] = useState(dish?.allergen_ids ?? []);
  const [wineIds, setWines] = useState(dish?.wine_ids ?? []);
  const [modes, setModes] = useState<Record<string, ServingMode>>(() => Object.fromEntries(
    dish?.wine_ids.map((id, i) => [id,dish.serving_modes[i] ?? "bottle"]) ?? []));
  const drink = kind === "cocktail";
  return <section className="panel">
    <h2 className="mb-3">{dish?.name_it ?? (drink ? "Nuova bevanda" : "Nuovo piatto")}</h2>
    {notice && <p className="note mb-3" role="status">{notice}</p>}
    <ActionForm onDirtyChange={onDirtyChange} onPendingChange={onPendingChange} run={async form => {
      const result = await saveDish(restaurantId, dish?.id ?? null, form, kind, menuId);
      if ("error" in result) return result;
      onSaved(result.id, result.success);
      return result;
    }}>
      {dish && <input type="hidden" name="expected_status" value={dish.status} />}
      {dish && kind === "menu" && <>
        <input type="hidden" name="expected_pairings" value={JSON.stringify(dish.wine_ids)} />
        <input type="hidden" name="expected_modes" value={JSON.stringify(dish.serving_modes)} />
      </>}
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-semibold">{drink ? "Informazioni della bevanda" : "Informazioni del piatto"}</legend>
        <div className="fields">
          <label>Categoria<select name="category_id" required value={categoryId} onChange={event => setCategoryId(event.target.value)}>
            {!categories.length && <option value="">Crea prima una categoria</option>}
            {categories.map(category => <option key={category.id} value={category.id}>{category.name_it}</option>)}
          </select></label>
          <label>Stato<select name="status" defaultValue={dish?.status ?? "available"}><StatusOptions /></select></label>
          <label>Nome italiano<input name="name_it" defaultValue={dish?.name_it} required /></label>
          <label>Nome inglese<input name="name_en" defaultValue={dish?.name_en ?? ""} /></label>
          <label>Descrizione italiana<textarea name="description_it" rows={2} defaultValue={dish?.description_it ?? ""} /></label>
          <label>Descrizione inglese<textarea name="description_en" rows={2} defaultValue={dish?.description_en ?? ""} /></label>
          <label>{formula ? "Prezzo individuale (€)" : "Prezzo (€)"}<PriceInput value={dish?.price} optional={formula} />
            {formula && <span className="note">Facoltativo. Se presente, resta memorizzato per il menù alla carta.</span>}</label>
        </div>
      </fieldset>
      <fieldset className="grid gap-2 border-t border-line pt-3">
        <legend className="font-semibold">Allergeni</legend>
        <p className="note" aria-live="polite">{allergenIds.length} selezionati</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {allergens.map(item => {
            const selected = allergenIds.includes(item.id);
            return <label key={item.id} className={`relative flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border p-2 text-sm ${selected ? "border-bordeaux bg-[#f8eef1] text-bordeaux" : "border-line"}`}>
              <input className="peer sr-only" name="allergen" type="checkbox" value={item.id} checked={selected}
                onChange={event => setAllergens(event.target.checked ? [...allergenIds, item.id] : allergenIds.filter(id => id !== item.id))} />
              <span className="pointer-events-none absolute inset-0 rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-bordeaux" />
              <AllergenIcon id={item.id} />
              <span>{item.id}. {item.name_it}</span>
              {selected && <Check size={14} className="ml-auto shrink-0" aria-hidden="true" />}
            </label>;
          })}
        </div>
      </fieldset>
      {kind === "menu" && <fieldset className="grid gap-2 border-t border-line pt-3">
        <legend className="font-semibold">Abbinamenti consigliati</legend>
        <PairingPicker options={options} selected={wineIds} modes={modes} onMode={(id, mode) => {
          setModes({ ...modes, [id]: mode });
          onDirtyChange(true);
        }} onChange={ids => {
          setWines(ids);
          onDirtyChange(true);
        }} />
      </fieldset>}
      <div className="flex flex-wrap gap-2">
        <button className="primary" disabled={!categories.length}>{dish ? "Salva modifiche" : drink ? "Salva bevanda" : "Salva piatto"}</button>
        {dish && <button type="button" className="secondary" onClick={onNew}><Plus size={16} />{drink ? "Nuova bevanda" : "Nuovo piatto"}</button>}
        <button type="button" className="secondary" onClick={onCancel}>Torna all’elenco</button>
      </div>
    </ActionForm>
  </section>;
}

function CategoryForm({ restaurantId, kind, menuId, category, used, initialPosition, onDirtyChange, onPendingChange }: {
  restaurantId: string; kind: ListKind; menuId?: string; category?: MenuCategory; used?: boolean; initialPosition: number;
  onDirtyChange: (dirty: boolean) => void; onPendingChange: (pending: boolean) => void;
}) {
  const [formulaEnabled, setFormulaEnabled] = useState(category?.formula_enabled === true);
  return <ActionForm onDirtyChange={onDirtyChange} onPendingChange={onPendingChange} run={form => {
    if (form.get("operation") === "delete" && !window.confirm("Eliminare questa categoria?")) return Promise.resolve();
    return saveMenuCategory(restaurantId, category?.id ?? null, form, kind, menuId);
  }}>
    <div className="fields three">
      <label>Nome italiano<input name="name_it" required defaultValue={category?.name_it} /></label>
      <label>Nome inglese<input name="name_en" defaultValue={category?.name_en ?? ""} /></label>
      <label>Posizione<PositionInput value={category?.position ?? initialPosition} /></label>
    </div>
    {kind === "menu" && <>
      <label className="check-field"><input type="checkbox" name="formula_enabled" checked={formulaEnabled}
        onChange={event => setFormulaEnabled(event.target.checked)} /> Formula a prezzo fisso</label>
      <div hidden={!formulaEnabled} className={formulaEnabled ? "fields" : undefined}>
        <label>Prezzo complessivo (€)<input type="number" name="formula_price" min="0.01" max="999999.99"
          step="0.01" required={formulaEnabled} defaultValue={category?.formula_price ?? undefined} /></label>
        <label>Descrizione italiana della formula<textarea name="formula_description_it" rows={2}
          defaultValue={category?.formula_description_it ?? ""} /></label>
        <label>Descrizione inglese della formula<textarea name="formula_description_en" rows={2}
          defaultValue={category?.formula_description_en ?? ""} /></label>
      </div>
    </>}
    <div className="flex flex-wrap gap-2">
      <button className="secondary compact">{category ? "Salva categoria" : "Aggiungi categoria"}</button>
      {category && <button disabled={used} title={used ? "La categoria contiene voci" : undefined}
        formNoValidate className="secondary compact" name="operation" value="delete"><Trash2 size={14} /> Elimina categoria</button>}
    </div>
  </ActionForm>;
}

export function MenuBoard({ restaurantId, kind, dishes: allDishes, categories: allCategories, menus, publicUrl, allergens, options }: {
  restaurantId: string; kind: ListKind; dishes: Dish[]; categories: MenuCategory[]; menus: OrdinaryMenu[]; publicUrl?: string | null;
  allergens: Allergen[]; options: PairingOption[];
}) {
  const [editor, setEditor] = useState<string>();
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const list = useAdminList();
  const [selectedMenu, setSelectedMenu] = useState("");
  const menu = menus.find(item => item.id === selectedMenu) ?? menus.find(item => item.is_default) ?? menus[0];
  const categories = menu ? allCategories.filter(category => category.menu_id === menu.id) : allCategories;
  const categoryIds = new Set(categories.map(category => category.id));
  const dishes = allDishes.filter(dish => categoryIds.has(dish.category_id));
  const track = (id: string) => ({
    onDirtyChange: (dirty: boolean) => list.reportDirty(id, dirty),
    onPendingChange: (pending: boolean) => list.reportPending(id, pending),
  });
  const listScroll = useRef(0);
  const editing = dishes.find(dish => dish.id === editor);
  const drink = kind === "cocktail";
  const nextPosition = Math.min(2147483647, Math.max(-10, ...categories.map(category => category.position)) + 10);
  const counts = countByCategory(dishes, dish => dish.category_id);
  const categoryOrder = new Map(categories.map((category, index) => [category.id, index]));
  const matches = dishes.filter(dish => (!list.category || dish.category_id === list.category)
    && (!status || dish.status === status) && searchable(`${dish.name_it} ${dish.name_en ?? ""}`).includes(searchable(query)))
    .sort((a, b) => (categoryOrder.get(a.category_id) ?? Infinity) - (categoryOrder.get(b.category_id) ?? Infinity));
  const page = list.paginate(matches);

  function openEditor(id: string) {
    if (!list.canLeave()) return;
    listScroll.current = window.scrollY;
    setNotice("");
    setEditor(id);
    window.scrollTo(0, 0);
  }

  function closeEditor() {
    setEditor(undefined);
    requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, listScroll.current)));
  }

  if (editor === "new" || editing) return <DishEditor key={editor} restaurantId={restaurantId} kind={kind} menuId={menu?.id} dish={editing}
    categories={categories} allergens={allergens} options={options} initialCategory={list.category} notice={notice}
    onDirtyChange={changed => list.reportDirty("editor", changed)}
    onPendingChange={pending => list.reportPending("editor", pending)}
    onCancel={() => { if (list.canLeave()) closeEditor(); }}
    onNew={() => {
      if (!list.canLeave()) return;
      setNotice("");
      setEditor("new");
      window.scrollTo(0, 0);
    }}
    onSaved={(id, message) => {
      if (editor === "new") {
        setNotice(message);
        setEditor(id);
        window.scrollTo(0, 0);
      } else setNotice("");
    }} />;

  return <div className="grid gap-4">
    {!drink && <section className="panel grid gap-3">
      {menus.length > 1 && <label>Menù <select aria-label="Menù" value={menu?.id ?? ""} onChange={event => {
        const id = event.target.value;
        list.reset(() => { setSelectedMenu(id); setQuery(""); setStatus(""); });
      }}>
        {menus.map(item => <option key={item.id} value={item.id}>{item.name_it}{!item.active && " · Inattivo"}</option>)}
      </select></label>}
      <details>
        <summary className="font-semibold">Gestisci i menù</summary>
        {[...menus, null].map(item => <details className="mt-3" key={item?.id ?? "new"}>
          <summary>{item ? item.name_it : "Nuovo menù"}{item && !item.active && " · Inattivo"}</summary>
          {item?.active && publicUrl && <a className="underlined note" href={`${publicUrl}?sezione=${item.id}`} target="_blank" rel="noreferrer">Apri il menù pubblico</a>}
          <ActionForm key={list.revision} {...track(`menu:${item?.id ?? "new"}`)}
            run={saveOrdinaryMenu.bind(null, restaurantId, item?.id ?? null)}>
            <div className="fields">
              <label>Nome italiano<input name="name_it" required defaultValue={item?.name_it} /></label>
              <label>Nome inglese<input name="name_en" defaultValue={item?.name_en ?? ""} /></label>
              <label>Sottotitolo italiano<input name="subtitle_it" defaultValue={item?.subtitle_it ?? ""} /></label>
              <label>Sottotitolo inglese<input name="subtitle_en" defaultValue={item?.subtitle_en ?? ""} /></label>
              <label>Posizione<PositionInput value={item?.position ?? Math.min(2147483647, Math.max(-10, ...menus.map(row => row.position)) + 10)} /></label>
              <label className="check-field"><input name="active" type="checkbox" defaultChecked={item?.active ?? true} /> Attivo</label>
            </div>
            <button className="secondary compact justify-self-start">{item ? "Salva menù" : "Crea menù"}</button>
          </ActionForm>
        </details>)}
      </details>
    </section>}
    {drink && !categories.length && <section className="panel">
      <ActionForm run={initCocktailCategories.bind(null, restaurantId)}>
        <button className="secondary justify-self-start">Prepara le categorie iniziali</button>
      </ActionForm>
    </section>}
    <details className="panel">
      <summary className="font-semibold">{drink ? "Categorie Drink List" : "Categorie del menù"}</summary>
      <p className="note my-3">Le posizioni più basse vengono mostrate per prime. Una categoria si elimina quando è vuota.</p>
      <ul className="record-list">{categories.map(category => <li key={category.id} className="py-2">
        <details><summary>{category.name_it} <span className="note">· {category.position}{category.formula_enabled ? " · Formula" : ""}</span></summary>
          <div className="mt-2"><CategoryForm key={list.revision} {...track(`category:${category.id}`)} restaurantId={restaurantId} kind={kind} menuId={menu?.id} category={category}
            initialPosition={nextPosition} used={dishes.some(dish => dish.category_id === category.id)} /></div>
        </details>
      </li>)}</ul>
      <div className="mt-3"><CategoryForm key={`${menu?.id}:${list.revision}`} {...track("category:new")}
        restaurantId={restaurantId} kind={kind} menuId={menu?.id} initialPosition={nextPosition} /></div>
    </details>
    <section className="panel grid min-w-0 gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2>{drink ? "Bevande del ristorante" : menus.length > 1 ? "Piatti del menù" : "Piatti del ristorante"}</h2>
        <button className="primary compact" type="button" onClick={() => openEditor("new")} disabled={!categories.length}><Plus size={16} /> {drink ? "Nuova bevanda" : "Nuovo piatto"}</button>
      </header>
      {notice && <p className="note" role="status">{notice}</p>}
      <CategoryTabs categories={categories} selected={list.category} counts={counts} total={dishes.length} onSelect={list.selectCategory} />
      <div className="fields">
        <label>{drink ? "Cerca bevanda" : "Cerca piatto"}<input type="search" value={query}
          onChange={event => list.change(() => setQuery(event.target.value))} /></label>
        <ListStatus value={status} onChange={value => list.change(() => setStatus(value))} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ResultCount start={page.start} count={page.items.length} total={page.total} />
        <button type="button" className="secondary compact" onClick={() => list.reset(() => { setQuery(""); setStatus(""); })}>Azzera filtri</button>
      </div>
      {categories.map(category => {
        const group = page.items.filter(dish => dish.category_id === category.id);
        if (!group.length) return null;
        return <section key={category.id} className="grid gap-2">
          <h3 className="text-sm font-semibold text-bordeaux">{category.name_it}</h3>
          {group.map(dish => <article className="rounded-xl border border-line p-3" key={`${dish.id}:${list.revision}`}>
            <button className="mb-2 font-semibold hover:underline" type="button" onClick={() => openEditor(dish.id)}>{dish.name_it}</button>
            <ActionForm onDirtyChange={changed => list.reportDirty(dish.id, changed)}
              onPendingChange={pending => list.reportPending(dish.id, pending)}
              savesDraft={form => form.get("operation") !== "duplicate"} run={form => {
              if (form.get("operation") === "delete" && !window.confirm(`Eliminare «${dish.name_it}»?`)) return Promise.resolve();
              return changeDish(restaurantId, dish.id, form, kind);
            }}>
              <input type="hidden" name="expected_status" value={dish.status} />
              <div className="fields three">
                <label>{category.formula_enabled ? "Prezzo individuale (€)" : "Prezzo (€)"}
                  <PriceInput value={dish.price} optional={category.formula_enabled === true} /></label>
                <label>Stato<select name="status" defaultValue={dish.status}><StatusOptions /></select></label>
                <label>Posizione<PositionInput value={dish.position} /></label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="secondary compact">Aggiorna</button>
                <button type="button" className="secondary compact" onClick={() => openEditor(dish.id)}>{drink ? "Modifica bevanda" : "Apri scheda"}</button>
                <button formNoValidate className="secondary compact" name="operation" value="duplicate"><Copy size={14} /> {drink ? "Duplica bevanda" : "Duplica"}</button>
                <button formNoValidate className="secondary compact" name="operation" value="delete"><Trash2 size={14} /> {drink ? "Elimina bevanda" : "Elimina"}</button>
              </div>
            </ActionForm>
          </article>)}
        </section>;
      })}
      {!page.total && <p className="note">{drink ? "Nessuna bevanda da mostrare." : "Nessun piatto da mostrare."}</p>}
      <ListPagination {...page} />
    </section>
  </div>;
}
