"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { parseGlassPrice, type ServiceProduct } from "../../lib/service";

type Draft = { input: string; baseline: ServiceProduct };
type Drafts = Record<string, Draft>;

export function glassPriceChanged(draft: Draft) {
  const baseline = (draft.baseline.price ?? 0) > 0 ? draft.baseline.price : null;
  return parseGlassPrice(draft.input) !== baseline;
}

export const GlassPriceDrafts = createContext<{
  drafts: Drafts;
  update: (key: string, draft?: Draft, expected?: Draft) => void;
  clear: () => void;
} | null>(null);

export function GlassPriceDraftNotice() {
  const context = useContext(GlassPriceDrafts);
  const count = Object.values(context?.drafts ?? {}).filter(glassPriceChanged).length;
  if (!count) return null;
  return <div className="note flex flex-wrap items-center gap-2">
    <span role="status">Prezzi non salvati: {count}. Le modifiche restano in bozza mentre consulti il pannello.</span>
    <button type="button" className="secondary compact" onClick={() => {
      if (window.confirm("Scartare tutte le modifiche ai prezzi non salvate?")) context?.clear();
    }}>Scarta bozze</button>
  </div>;
}

export function ServiceLogoutButton() {
  const context = useContext(GlassPriceDrafts);
  return <button className="secondary compact" onClick={event => {
    if (context && Object.values(context.drafts).some(glassPriceChanged)
      && !window.confirm("Uscire e scartare i prezzi non salvati?")) event.preventDefault();
  }}>Esci</button>;
}

export function GlassPriceDraftProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return pathname === "/servizio" ? <DraftState>{children}</DraftState> : children;
}

function DraftState({ children }: { children: ReactNode }) {
  const [drafts, setDrafts] = useState<Drafts>({});
  const count = Object.values(drafts).filter(glassPriceChanged).length;

  useEffect(() => {
    if (!count) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [count]);

  function update(key: string, draft?: Draft, expected?: Draft) {
    setDrafts(current => {
      if (expected && current[key] !== expected) return current;
      const next = { ...current };
      if (draft) next[key] = draft;
      else delete next[key];
      return next;
    });
  }

  return <GlassPriceDrafts.Provider value={{ drafts, update, clear: () => setDrafts({}) }}>
    {children}
  </GlassPriceDrafts.Provider>;
}
