"use client";

import { useRef, useState, type FormEvent } from "react";
import { printLabels, printSections, type PrintSection } from "../../lib/print-wine-options";
import type { OrdinaryMenu } from "../../lib/menu";
import { specialStatus, type SpecialAdminIndex } from "../../lib/special-menus";

export function RestaurantPrint({ id, published, menus, occasions = [] }: { id: string; published: boolean; menus: OrdinaryMenu[]; occasions?: SpecialAdminIndex[] }) {
  const [pending,setPending] = useState(false);
  const [sections,setSections] = useState<PrintSection[]>(["wines"]);
  const inFlight = useRef(false);
  const [notice,setNotice] = useState<{ error?: string; success?: string }>({});
  const [ordinaryDraft, setOrdinaryDraft] = useState(!published);
  const [selectedMenus, setSelectedMenus] = useState(() => menus.filter(menu => ordinaryDraft || menu.active).map(menu => menu.id));
  const printableMenus = menus.filter(menu => ordinaryDraft || menu.active);
  const includedMenus = printableMenus.filter(menu => selectedMenus.includes(menu.id));
  const multipleOrdinaryMenus = sections.includes("menu") && includedMenus.length > 1;
  const [special, setSpecial] = useState(false);
  const [occasionId, setOccasion] = useState("");
  const [menuId, setMenu] = useState("all");
  const occasion = occasions.find(item => item.id === occasionId);
  const draft = occasion?.publication_status !== "published" || occasion.menus.find(menu => menu.id === menuId)?.active === false;

  async function download(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    if (!special && !form.has("section")) { setNotice({ error: "Seleziona almeno una sezione." }); return; }
    if (!special && form.has("select_menus") && !form.has("ordinary_menu")) {
      setNotice({ error: "Seleziona almeno un menù ordinario." });
      return;
    }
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
    {occasions.length > 0 && <div className="tabs" aria-label="Tipo di documento">
      <button type="button" aria-pressed={!special} disabled={pending} onClick={() => { setSpecial(false); setNotice({}); }}>Carta del ristorante</button>
      <button type="button" aria-pressed={special} disabled={pending} onClick={() => { setSpecial(true); setNotice({}); }}>Menù Speciali</button>
    </div>}
    <form action="/admin/print" method="post" onSubmit={download} aria-busy={pending}>
      <fieldset disabled={pending} className="grid gap-4 min-w-0">
        <input type="hidden" name="restaurant" value={id} />
        {special ? <>
          <input type="hidden" name="document" value="special" />
          <label>Occasione speciale<select name="occasion" required value={occasionId} onChange={event => { setOccasion(event.target.value); setMenu("all"); }}>
            <option value="">Seleziona un’occasione</option>
            {occasions.map(item => <option key={item.id} value={item.id}>{item.title_it} · {specialStatus[item.publication_status]}</option>)}
          </select></label>
          <label>Percorso<select name="menu" value={menuId} onChange={event => setMenu(event.target.value)}>
            <option value="all">Tutti i percorsi</option>
            {occasion?.menus.map(menu => <option value={menu.id} key={menu.id}>{menu.title_it}{!menu.active && " · Inattivo"}</option>)}
          </select></label>
          <label>Lingua<select name="language"><option value="it">Italiano</option><option value="en">Inglese</option></select></label>
          {occasion && (draft ? <p className="note">Il documento sarà generato come bozza.</p> :
            <label className="check-field"><input type="checkbox" name="qr" /> QR Code dell’occasione</label>)}
        </> : <>
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Sezioni da stampare</legend>
          {printSections.map(section => <label key={section} className="check-field">
            <input type="checkbox" name="section" value={section} checked={sections.includes(section)} onChange={event => {
              const checked = event.target.checked;
              setSections(current => checked ? [...current,section] : current.filter(item => item !== section));
            }} /> {printLabels.it[section]}
          </label>)}
        </fieldset>
        {published && sections.includes("menu") && <label className="check-field">
          <input type="checkbox" name="draft" checked={ordinaryDraft}
            onChange={event => setOrdinaryDraft(event.target.checked)} /> Stampa come bozza
        </label>}
        {sections.includes("menu") && menus.length > 1 && <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Menù ordinari da stampare</legend>
          <input type="hidden" name="select_menus" value="1" />
          {printableMenus.map(menu => <label key={menu.id} className="check-field">
            <input type="checkbox" name="ordinary_menu" value={menu.id} checked={selectedMenus.includes(menu.id)} onChange={event => {
              const checked = event.target.checked;
              setSelectedMenus(current => checked ? [...current, menu.id] : current.filter(id => id !== menu.id));
            }} /> {menu.name_it}{!menu.active && " · Inattivo"}
          </label>)}
          {!printableMenus.length && <p className="note">Per includere un menù inattivo, seleziona la stampa in bozza.</p>}
        </fieldset>}
        <label>Lingua<select name="language"><option value="it">Italiano</option><option value="en">Inglese</option></select></label>
        <fieldset className="grid gap-2">
          <legend className="mb-2 font-semibold">Opzioni di stampa</legend>
          <label className="check-field"><input type="checkbox" name="descriptions" /> Descrizioni</label>
          <label className="check-field"><input type="checkbox" name="pairings" defaultChecked /> Abbinamenti gastronomici</label>
          <label className="check-field"><input type="checkbox" name="separate_pages" disabled={sections.length < 2 && !multipleOrdinaryMenus} /> Inizia ogni sezione su una nuova pagina</label>
          {published && !(sections.includes("menu") && ordinaryDraft) && <label className="check-field"><input type="checkbox" name="qr" /> QR Code ufficiale</label>}
        </fieldset>
        <details className="details"><summary className="cursor-pointer font-semibold">Titoli personalizzati</summary>
          <div className="fields mt-3">
            {printSections.filter(section => section !== "menu" || !multipleOrdinaryMenus).map(section => <label key={section}>{printLabels.it[section]}
              <input name={`title_${section}`} maxLength={70} />
            </label>)}
            {multipleOrdinaryMenus && includedMenus.map(menu => <label key={menu.id}>{menu.name_it}
              <input name={`title_menu_${menu.id}`} maxLength={70} />
            </label>)}
          </div>
        </details>
        </>}
        <button className="primary justify-self-start">{pending ? "Generazione in corso…" : "Scarica PDF"}</button>
      </fieldset>
    </form>
    {pending && <p role="status" className="note">Generazione del PDF in corso…</p>}
    {notice.error && <p role="alert" className="error">{notice.error}</p>}
    {notice.success && <p role="status" className="note">{notice.success}</p>}
  </section>;
}
