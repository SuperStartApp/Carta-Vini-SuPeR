"use client";

import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";

type InstallPrompt = Event & { prompt(): Promise<unknown> };

export function InstallServiceApp() {
  const [standalone, setStandalone] = useState<boolean>();
  const [prompt, setPrompt] = useState<InstallPrompt>();
  const [instructions, setInstructions] = useState(false);

  useEffect(() => {
    const display = window.matchMedia("(display-mode: standalone)");
    function syncDisplay() {
      setStandalone(display.matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
    }
    function capturePrompt(event: Event) {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    }
    function installed() {
      setPrompt(undefined);
      setInstructions(false);
    }
    syncDisplay();
    display.addEventListener("change", syncDisplay);
    window.addEventListener("beforeinstallprompt", capturePrompt);
    window.addEventListener("appinstalled", installed);
    return () => {
      display.removeEventListener("change", syncDisplay);
      window.removeEventListener("beforeinstallprompt", capturePrompt);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  if (standalone !== false) return null;
  return <div className="mt-4">
    <button type="button" className="note inline-flex items-center gap-2 underline underline-offset-3"
      aria-controls="service-install-instructions" aria-expanded={instructions} onClick={async () => {
        if (!prompt) {
          setInstructions(open => !open);
          return;
        }
        setPrompt(undefined);
        try { await prompt.prompt(); }
        catch { setInstructions(true); }
      }}>
      <Smartphone size={16} aria-hidden="true" /> Installa l’app
    </button>
    <div id="service-install-instructions" hidden={!instructions} className="note mt-2 space-y-2">
      <p><strong>Android</strong> · In Chrome apri il menu ⋮, scegli Installa app o Aggiungi a schermata Home e conferma.</p>
      <p><strong>iPhone</strong> · In Safari tocca Condividi, poi Aggiungi alla schermata Home. Attiva Apri come app web se presente e tocca Aggiungi.</p>
    </div>
  </div>;
}
