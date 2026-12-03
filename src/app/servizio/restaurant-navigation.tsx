"use client";

import Image from "next/image";
import { ArrowLeft, ChevronRight, Store } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { ServiceRestaurant } from "../../lib/service";
import { useServiceRuntime } from "./runtime";

function RestaurantLink({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const { hasDrafts, canNavigate, leave } = useServiceRuntime();
  const [confirm, setConfirm] = useState(false);
  return <>
    <a href={href} className={`${className} aria-disabled:cursor-not-allowed aria-disabled:opacity-60`}
      aria-disabled={!canNavigate || undefined} onClick={event => {
      if (!canNavigate || !navigator.onLine) {
        event.preventDefault();
        return;
      }
      if (!hasDrafts || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setConfirm(true);
    }}>{children}</a>
    {confirm && <div role="group" aria-label="Conferma cambio ristorante" className="grid gap-2 rounded-lg border border-line p-3">
      <p className="note">Ci sono modifiche non salvate o da verificare. Tornando alla selezione verranno scartate. Le operazioni già inviate al server non verranno annullate.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="secondary compact" onClick={() => setConfirm(false)}>Resta qui</button>
        <button type="button" className="primary compact" disabled={!canNavigate}
          onClick={() => leave(href)}>Scarta e torna ai ristoranti</button>
      </div>
    </div>}
  </>;
}

function logoUrl(url: string | null | undefined) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? parsed.href : null;
  } catch { return null; }
}

function RestaurantLogo({ url }: { url?: string | null }) {
  const src = logoUrl(url);
  const [failed, setFailed] = useState(false);
  return <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#f7eef1] text-bordeaux">
    {src && !failed ? <Image src={src} width={40} height={40} alt="" unoptimized
      className="size-full object-contain" onError={() => setFailed(true)} />
      : <Store size={19} aria-hidden="true" />}
  </span>;
}

export function RestaurantChooser({ restaurants }: { restaurants: ServiceRestaurant[] }) {
  return <section className="grid min-w-0 gap-4">
    <div>
      <h2 className="font-serif text-3xl leading-tight text-bordeaux">I tuoi ristoranti</h2>
      <p className="note mt-1">Seleziona il locale da gestire</p>
    </div>
    <nav aria-label="Ristoranti autorizzati">
      <ul className="grid gap-2">{restaurants.map(restaurant => <li key={restaurant.id}>
        <RestaurantLink href={`/servizio?ristorante=${encodeURIComponent(restaurant.id)}`}
          className="grid min-h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-line bg-white p-3 hover:border-bordeaux focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordeaux">
          <RestaurantLogo url={restaurant.logo_url} />
          <strong className="min-w-0 wrap-break-word text-sm sm:text-base">{restaurant.name}</strong>
          <ChevronRight className="text-bordeaux" size={19} aria-hidden="true" />
        </RestaurantLink>
      </li>)}</ul>
    </nav>
  </section>;
}

export function BackToRestaurants() {
  return <div className="grid gap-2">
    <RestaurantLink href="/servizio" className="secondary compact w-fit gap-2">
      <ArrowLeft size={16} aria-hidden="true" /> Ristoranti
    </RestaurantLink>
  </div>;
}
