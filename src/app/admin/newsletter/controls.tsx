"use client";

import { useState } from "react";
import { ActionForm } from "../../../components/action-form";
import { revokeNewsletter } from "./actions";

export function RevokeNewsletter({ id }: { id: string }) {
  return <ActionForm run={() => window.confirm("Revocare il consenso di questo contatto?")
    ? revokeNewsletter(id) : Promise.resolve()}>
    <button className="secondary compact">Revoca consenso</button>
  </ActionForm>;
}

export function CopyNewsletter({ exportUrl }: { exportUrl: string }) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function copy() {
    setPending(true);
    setMessage("");
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") throw new Error();
      // Start the clipboard operation during the click, including on Safari.
      const content = fetch(`${exportUrl}&format=text`, { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error();
        const text = await response.text();
        if (!text) throw new Error();
        return new Blob([text], { type: "text/plain" });
      });
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": content })]);
      setMessage("Indirizzi copiati.");
    } catch {
      setMessage("Copia non disponibile. Usa il download CSV.");
    } finally {
      setPending(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-2">
    <button className="secondary" type="button" disabled={pending || !exportUrl} onClick={copy}>Copia indirizzi email</button>
    {message && <span className="note" role="status">{message}</span>}
  </div>;
}
