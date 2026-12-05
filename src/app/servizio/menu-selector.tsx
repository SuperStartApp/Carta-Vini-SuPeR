"use client";

import Form from "next/form";
import type { OrdinaryMenu } from "../../lib/menu";
import { useServiceRuntime } from "./runtime";

export function ServiceMenuSelector({ restaurant, kind, menuId, menus, query, availability, pairingFilter }: {
  restaurant: string; kind: "dishes" | "pairings"; menuId?: string;
  menus: Pick<OrdinaryMenu, "id" | "name_it" | "active">[];
  query: string; availability: string; pairingFilter: string;
}) {
  const { canNavigate, hasDrafts } = useServiceRuntime();
  return <Form action="/servizio" prefetch={false} className="flex flex-wrap items-end gap-2"
    onSubmit={event => {
      if (!canNavigate || !navigator.onLine || (hasDrafts && !window.confirm("Ci sono modifiche non salvate o da verificare. Cambiare menù?"))) {
        event.preventDefault();
      }
    }}>
    <input type="hidden" name="ristorante" value={restaurant} />
    <input type="hidden" name="modulo" value={kind} />
    {query && <input type="hidden" name="q" value={query} />}
    {availability !== "all" && <input type="hidden" name="stato" value={availability} />}
    {pairingFilter !== "all" && <input type="hidden" name="abbinati" value={pairingFilter} />}
    <label>Menù <select aria-label="Menù" name="menu" defaultValue={menuId}>
      {menus.map(menu => <option key={menu.id} value={menu.id}>{menu.name_it}{!menu.active && " · Inattivo"}</option>)}
    </select></label>
    <button className="secondary compact" disabled={!canNavigate}>Seleziona menù</button>
  </Form>;
}
