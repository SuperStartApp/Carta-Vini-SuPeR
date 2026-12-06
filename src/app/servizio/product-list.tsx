"use client";

import { useContext, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { changeServiceAvailability, saveServiceGlassPrice } from "./actions";
import { parseGlassPrice, type ServiceList, type ServiceModule, type ServiceProduct } from "../../lib/service";
import { glassPriceChanged, GlassPriceDrafts } from "./glass-price-drafts";
import { useServiceRuntime } from "./runtime";

const money = new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" });

export function ServiceProductList({ restaurant, kind, list }: {
  restaurant: string; kind: ServiceModule; list: ServiceList;
}) {
  const router = useRouter();
  const priceDrafts = useContext(GlassPriceDrafts);
  const { blocked, run: runOnline } = useServiceRuntime();
  const pending = useRef(new Set<string>());
  const [saving, setSaving] = useState<string[]>([]);
  const [refreshing, refresh] = useTransition();
  const [notice, setNotice] = useState<{ error?: string; success?: string }>();

  async function run(row: ServiceProduct, action: () => Promise<{ error?: string; success?: string }>) {
    if (blocked || !navigator.onLine || pending.current.has(row.id)) return;
    pending.current.add(row.id);
    setSaving([...pending.current]);
    setNotice(undefined);
    const outcome = await runOnline(action);
    setNotice(outcome ?? undefined);
    pending.current.delete(row.id);
    setSaving([...pending.current]);
    if (!outcome?.uncertain) refresh(() => router.refresh());
  }

  return <div className="grid gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="note">{list.available} disponibili · {list.suspended} sospesi · {list.blocked} bloccati
        {kind === "glass" && list.can_edit_price && ` · ${list.no_price} senza prezzo`}</p>
      <button type="button" className="secondary compact" disabled={refreshing || saving.length > 0}
        onClick={() => { setNotice(undefined); refresh(() => router.refresh()); }}>
        <RefreshCw size={15} aria-hidden="true" /> Aggiorna elenco
      </button>
    </div>
    {notice?.error && <p role="alert" className="error">{notice.error}</p>}
    {notice?.success && <p role="status" className="note">{notice.success}</p>}
    {refreshing && <p role="status" className="note">Aggiornamento elenco in corso…</p>}
    {list.items.length ? <ul className="record-list">{list.items.map(row => {
      const glass = kind === "glass";
      const withoutPrice = glass && (row.price ?? 0) <= 0;
      const available = row.status === "available" && !withoutPrice;
      const busy = saving.includes(row.id);
      const key = `${restaurant}:${row.id}`;
      const draft = glass ? priceDrafts?.drafts[key] : undefined;
      const changed = draft ? glassPriceChanged(draft) : false;
      const currentPrice = withoutPrice || row.price === null ? "" : String(row.price).replace(".", ",");
      const stale = draft && (draft.baseline.price !== row.price || draft.baseline.expected !== row.expected
        || draft.baseline.status !== row.status || draft.baseline.blocked !== row.blocked);
      const conflict = changed && stale;
      const facts = [row.winery, row.vintage, row.volume_ml ? `${row.volume_ml} ml` : null].filter(Boolean);
      const availabilityLabel = row.blocked
        ? kind === "glass" && row.status === "suspended" ? "Vino sospeso"
          : row.status === "unavailable" ? "Bloccato da SuPeR" : "Sospensione riservata a SuPeR"
        : available ? "Disponibile" : "Sospeso";
      return <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3" key={row.id}>
        <div className="min-w-0 wrap-break-word">
          <strong>{row.name}</strong>
          {row.formula_name && <p className="note">Formula · {row.formula_name}</p>}
          {facts.length > 0 && <p className="note">{facts.join(" · ")}</p>}
          <p className="text-sm">{withoutPrice ? `Senza prezzo${row.blocked ? ` · ${availabilityLabel}` : ""}`
            : `${row.price !== null ? money.format(row.price) + " · " : ""}${availabilityLabel}`}</p>
        </div>
        <div className={glass && list.can_edit_price ? "col-span-full flex flex-wrap items-end gap-2" : "flex"}>
        {glass && list.can_edit_price && priceDrafts && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
          event.preventDefault();
          if (!draft || !changed || conflict || refreshing || parseGlassPrice(draft.input) === undefined) return;
          void run(row, async () => {
            const result = await saveServiceGlassPrice(restaurant, row.id, draft.input, {
              price: draft.baseline.price, expected: draft.baseline.expected,
              status: draft.baseline.blocked ? draft.baseline.status : "available",
            });
            if (result.success) priceDrafts.update(key, undefined, draft);
            return result;
          });
        }}>
          <label className="w-34 text-sm">Prezzo al calice (€)
            <input inputMode="decimal" maxLength={9} value={stale && !changed ? currentPrice : draft?.input ?? currentPrice}
              disabled={busy || refreshing || Boolean(conflict)}
              onBlur={() => { if (!changed) priceDrafts.update(key); }}
              onChange={event => {
                const input = event.target.value;
                const baseline = draft && !stale ? draft.baseline : row;
                priceDrafts.update(key, { input, baseline });
              }} />
          </label>
          <button className="secondary compact" disabled={blocked || !draft || !changed || busy || refreshing || Boolean(conflict)
            || parseGlassPrice(draft.input) === undefined}>Salva prezzo</button>
          {changed && <button className="secondary compact" type="button" disabled={busy}
            onClick={() => priceDrafts.update(key)}>{conflict ? "Usa prezzo attuale" : "Annulla"}</button>}
          {conflict && <p role="alert" className="note basis-full">La referenza è cambiata. Riparti dai valori aggiornati.</p>}
          {draft && !conflict && parseGlassPrice(draft.input) === undefined && <p className="note basis-full">
            Inserisci un importo positivo con al massimo due decimali, oppure lascia vuoto per rimuoverlo.
          </p>}
        </form>}
        {(!glass || list.can_toggle_glass) && <button type="button" role="switch" aria-checked={available}
          aria-label={`Disponibilità di ${row.name}${row.vintage ? ` · ${row.vintage}` : ""}${row.volume_ml ? ` · ${row.volume_ml} ml` : ""}`}
          disabled={blocked || row.blocked || withoutPrice || changed || busy || refreshing}
          onClick={() => run(row, () => changeServiceAvailability(restaurant, kind, row.id, row.expected))}
          className="secondary min-h-11 min-w-19 px-2 aria-checked:border-bordeaux aria-checked:text-bordeaux">
          {busy ? "Salvo…" : row.blocked ? "Bloccato" : withoutPrice ? "Senza prezzo"
            : glass ? (available ? "Sospendi" : "Attiva") : available ? "Attivo" : "Sospeso"}
        </button>}
        </div>
      </li>;
    })}</ul> : <p className="note">Nessuna referenza corrisponde ai filtri.</p>}
  </div>;
}
