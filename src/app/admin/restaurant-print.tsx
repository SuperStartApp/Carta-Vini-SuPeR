"use client";

import { useRef, useState, type FormEvent } from "react";
import { printLabels, printSections, type PrintSection } from "../../lib/print-wine-options";

export function RestaurantPrint({ id, published }: { id: string; published: boolean }) {
  const [pending,setPending] = useState(false);
  const [sections,setSections] = useState<PrintSection[]>(["wines"]);
  const inFlight = useRef(false);
  const [notice,setNotice] = useState<{ error?: string; success?: string }>({});

  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    if (!form.has("section")) { setNotice({ error: "Seleziona almeno una sezione." }); return; }
    inFlight.current = true;
    setPending(true);
    setNotice({});
    try {
      const response = await fetch("/admin/print", { method: "POST", body: form });
      if (!response.ok || response.headers.get("content-type") !== "application/pdf") {
        setNotice({ error: (response.headers.get("content-type") ?? "").startsWith("text/plain")
          ? await response.text() : "Download non riuscito. Verifica la sessione e riprova." });
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = response.headers.get("content-disposition")?.match(/filename="([a-z0-9-]+\.pdf)"/)?.[1] ?? "carta.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),30_000);
      const omitted = (response.headers.get("x-print-omitted") ?? "").split(",");
      const labels = printSections.filter(section => omitted.includes(section)).map(section => printLabels.it[section]);
      setNotice({ success: ["PDF scaricato.", labels.length ? `Sezioni vuote o nascoste omesse. ${labels.join(", ")}.` : "",
        response.headers.get("x-print-logo-skipped") === "1" ? "Logo non disponibile per la stampa." : "",
        response.headers.get("x-print-qr-skipped") === "1" ? "QR ufficiale non disponibile." : ""].filter(Boolean).join(" ") });
    } catch { setNotice({ error: "Download non riuscito. Riprova." }); }
    finally { inFlight.current = false; setPending(false); }
  }

  return <section className="panel grid gap-3">
    <h2>SuPeR Print Studio</h2>
    <p className="note">PDF A4 verticale{!published && " · Bozza"}</p>
    <form action="/admin/print" method="post" onSubmit={download} aria-busy={pending}>
      <fieldset disabled={pending} className="grid gap-4 min-w-0">
        <input type="hidden" name="restaurant" value={id} />
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Sezioni da stampare</legend>
          {printSections.map(section => <label key={section} className="check-field">
            <input type="checkbox" name="section" value={section} checked={sections.includes(section)} onChange={event => {
              const checked = event.target.checked;
              setSections(current => checked ? [...current,section] : current.filter(item => item !== section));
            }} /> {printLabels.it[section]}
          </label>)}
        </fieldset>
        <label>Lingua<select name="language"><option value="it">Italiano</option><option value="en">Inglese</option></select></label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Opzioni di stampa</legend>
          <label className="check-field"><input type="checkbox" name="descriptions" /> Descrizioni</label>
          <label className="check-field"><input type="checkbox" name="pairings" defaultChecked /> Abbinamenti gastronomici</label>
          <label className="check-field"><input type="checkbox" name="separate_pages" disabled={sections.length < 2} /> Inizia ogni sezione su una nuova pagina</label>
          {published && <label className="check-field"><input type="checkbox" name="qr" /> QR Code ufficiale</label>}
        </fieldset>
        <details className="details"><summary className="cursor-pointer font-semibold">Titoli personalizzati</summary>
          <div className="fields mt-3">{printSections.map(section => <label key={section}>{printLabels.it[section]}
            <input name={`title_${section}`} maxLength={70} />
          </label>)}</div>
        </details>
        <button className="primary justify-self-start">{pending ? "Generazione in corso…" : "Scarica PDF"}</button>
      </fieldset>
    </form>
    {pending && <p role="status" className="note">Generazione del PDF in corso…</p>}
    {notice.error && <p role="alert" className="error">{notice.error}</p>}
    {notice.success && <p role="status" className="note">{notice.success}</p>}
  </section>;
}
