"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ActionForm, type ActionResult } from "../../components/action-form";
import { glassPriceChanged, GlassPriceDrafts } from "./glass-price-drafts";

type ServiceResult = ActionResult & { uncertain?: boolean };
type Runtime = {
  blocked: boolean;
  hasDrafts: boolean;
  canNavigate: boolean;
  leave: (href: string) => void;
  run: (action: () => Promise<ServiceResult | void>) => Promise<ServiceResult | void>;
  reportDraft: (id: string, dirty: boolean) => void;
  reportSnapshot: (id: string) => void;
};

const ServiceRuntimeContext = createContext<Runtime>(null!);
export const useServiceRuntime = () => useContext(ServiceRuntimeContext);

export function ServiceRuntime({ version, restaurant, children }: { version: string; restaurant?: string; children: ReactNode }) {
  const router = useRouter();
  const glass = useContext(GlassPriceDrafts);
  const page = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const [loadedVersion] = useState(version);
  const [offline, setOffline] = useState(false);
  const [unreachable, setUnreachable] = useState(false);
  const [outdated, setOutdated] = useState(false);
  const [writes, setWrites] = useState(0);
  const [uncertain, setUncertain] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [drafts, setDrafts] = useState<ReadonlySet<string>>(new Set());
  const [refreshing, refresh] = useTransition();
  const [verifyAfter, setVerifyAfter] = useState<string>();
  const [snapshotId, setSnapshotId] = useState("");
  const [retry, setRetry] = useState(0);
  const dirty = drafts.size > 0 || formDirty || Object.values(glass?.drafts ?? {}).some(glassPriceChanged);
  const recovered = verifyAfter !== undefined && snapshotId !== verifyAfter && snapshotId !== "";
  const needsVerification = uncertain && !recovered;
  const blocked = offline || unreachable || needsVerification || refreshing || (outdated && !dirty);
  const canNavigate = !offline && !writes && !refreshing;
  const guardExit = dirty || writes > 0 || needsVerification;

  useEffect(() => {
    if (!guardExit) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (leaving.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [guardExit]);

  useEffect(() => {
    let active = true;
    let request: AbortController | undefined;

    async function check() {
      request?.abort();
      const online = navigator.onLine;
      setOffline(!online);
      if (!online) return;
      const current = new AbortController();
      request = current;
      const timeout = window.setTimeout(() => {
        if (active && !current.signal.aborted) {
          setUnreachable(true);
          current.abort();
        }
      }, 7000);
      try {
        const response = await fetch("/servizio/versione", { cache: "no-store",
          signal: current.signal });
        if (!response.ok) throw new Error("Verifica della connessione non riuscita");
        const latest = (await response.json()) as { version: string };
        if (active && !current.signal.aborted) {
          setUnreachable(false);
          setOutdated(latest.version !== loadedVersion);
          if (page.current?.hidden) router.refresh();
        }
      } catch {
        if (active && !current.signal.aborted) setUnreachable(true);
      } finally { window.clearTimeout(timeout); }
    }

    function disconnect() {
      request?.abort();
      setOffline(true);
    }
    function visibility() {
      if (document.visibilityState === "visible") void check();
    }
    function restore(event: PageTransitionEvent) {
      if (!event.persisted) return;
      if (restaurant) {
        leaving.current = true;
        window.location.reload();
      } else void check();
    }
    function conceal(event: PageTransitionEvent) {
      if (event.persisted && page.current) page.current.hidden = true;
    }

    void check();
    window.addEventListener("offline", disconnect);
    window.addEventListener("online", check);
    window.addEventListener("pageshow", restore);
    window.addEventListener("pagehide", conceal);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      active = false;
      request?.abort();
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("online", check);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("pagehide", conceal);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [retry, router, loadedVersion, restaurant]);

  useEffect(() => {
    if (outdated && !dirty && !writes && !needsVerification && !offline && !unreachable && !refreshing) {
      window.location.reload();
    }
  }, [outdated, dirty, writes, needsVerification, offline, unreachable, refreshing]);

  async function run(action: () => Promise<ServiceResult | void>) {
    if (blocked || !navigator.onLine) return { error: "Operazione sospesa. Verifica la connessione o lo stato aggiornato." };
    setWrites(current => current + 1);
    let result: ServiceResult | void;
    try { result = await action(); }
    catch { result = { error: "Esito non confermato. Verifica lo stato prima di proseguire.", uncertain: true }; }
    finally { setWrites(current => current - 1); }
    if (result?.uncertain) {
      setVerifyAfter(undefined);
      setUncertain(true);
    }
    return result;
  }

  const reportDraft = useCallback((id: string, changed: boolean) => {
    setDrafts(current => {
      if (current.has(id) === changed) return current;
      const next = new Set(current);
      if (changed) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const reportSnapshot = useCallback((id: string) => {
    if (page.current) page.current.hidden = false;
    setSnapshotId(id);
  }, []);

  function leave(href: string) {
    if (!canNavigate || !navigator.onLine) return;
    leaving.current = true;
    window.location.assign(href);
  }

  return <ServiceRuntimeContext.Provider value={{ blocked, hasDrafts: dirty || needsVerification, canNavigate,
    leave, run, reportDraft, reportSnapshot }}>
    <div onChangeCapture={event => {
      const target = event.target;
      if (target instanceof HTMLInputElement && target.form?.querySelector('input[type="password"]')) {
        setFormDirty(Array.from(target.form.elements).some(field =>
          field instanceof HTMLInputElement && ["email", "password"].includes(field.type) && field.value !== ""));
      }
    }}>
      {(offline || unreachable || outdated || needsVerification) && <aside className="panel mx-auto my-2 max-w-2xl" aria-live="polite">
        {offline ? <p>Connessione assente. Riconnettiti per continuare.</p>
          : unreachable ? <div className="flex flex-wrap items-center gap-2">
            <p>Smart Service non è raggiungibile. Verifica la connessione.</p>
            <button type="button" className="secondary compact" onClick={() => setRetry(current => current + 1)}>Riprova connessione</button>
          </div> : null}
        {outdated && <p>Aggiornamento disponibile. Completa o annulla le modifiche in corso per caricare la nuova versione.</p>}
        {needsVerification && <div className="grid gap-2">
          <p>Esito del salvataggio incerto. Verifica lo stato sul server prima di riprovare.</p>
          {snapshotId && <button type="button" className="secondary compact justify-self-start"
            disabled={offline || unreachable || refreshing} onClick={() => {
              setVerifyAfter(snapshotId);
              refresh(() => router.refresh());
            }}>Verifica stato</button>}
        </div>}
      </aside>}
      <div ref={page}>{children}</div>
    </div>
  </ServiceRuntimeContext.Provider>;
}

export function ServiceSnapshot({ id }: { id: string }) {
  const { reportSnapshot } = useServiceRuntime();
  useEffect(() => { reportSnapshot(id); }, [id, reportSnapshot]);
  return null;
}

export function ServiceActionForm({ run: action, children }: {
  run: (form: FormData) => Promise<ServiceResult | void>;
  children: ReactNode;
}) {
  const { blocked, run } = useServiceRuntime();
  return <ActionForm run={form => run(() => action(form))}>
    <fieldset disabled={blocked} className="grid min-w-0 gap-3">{children}</fieldset>
  </ActionForm>;
}
