"use client";

import { useId, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { newsletterConsentVersion, type NewsletterSettings } from "../lib/newsletter";
import type { Language } from "./public-presentation";

const copy = {
  it: {
    title: "Restiamo in contatto", intro: "Novità, eventi e degustazioni del ristorante",
    email: "Il tuo indirizzo email",
    consent: "Acconsento a ricevere via email la newsletter e le comunicazioni promozionali del ristorante.",
    privacy: "Informativa privacy", submit: "Iscriviti",
    received: "Abbiamo ricevuto la tua richiesta.", retry: "Impossibile inviare la richiesta. Riprova più tardi.",
    limited: "Troppi tentativi. Riprova tra qualche minuto.", stale: "Aggiorna la carta e riprova.",
  },
  en: {
    title: "Let's stay in touch", intro: "News, events and tastings at the restaurant",
    email: "Your email address",
    consent: "I agree to receive the restaurant’s newsletter and promotional emails.",
    privacy: "Privacy notice", submit: "Subscribe",
    received: "We received your request.", retry: "We couldn't send your request. Try again later.",
    limited: "Too many attempts. Try again in a few minutes.", stale: "Refresh the menu and try again.",
  },
};

export function PublicNewsletter({ settings, slug, lang }: { settings: NewsletterSettings; slug: string; lang: Language }) {
  const title = useId();
  const email = useId();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<"received" | "retry" | "limited" | "stale">();
  const t = copy[lang];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new URLSearchParams();
    for (const [name, value] of new FormData(form)) if (typeof value === "string") fields.append(name, value);
    fields.set("slug", slug);
    fields.set("language", lang);
    fields.set("version", newsletterConsentVersion);
    fields.set("privacy_url", settings.privacy_url);
    setPending(true);
    setResult(undefined);
    try {
      const response = await fetch("/api/newsletter", { method: "POST", body: fields });
      if (response.status === 204) {
        form.reset();
        setResult("received");
      } else setResult(response.status === 429 ? "limited" : response.status === 409 ? "stale" : "retry");
    } catch {
      setResult("retry");
    } finally {
      setPending(false);
    }
  }

  return <section className="boutique-newsletter" aria-labelledby={title}>
    <Mail className="boutique-newsletter-icon" size={20} aria-hidden="true" />
    <h2 id={title}>{t.title}</h2>
    <p>{t.intro}</p>
    <form method="post" action="/api/newsletter" onSubmit={submit}>
      <div className="boutique-newsletter-fields">
        <label className="sr-only" htmlFor={email}>{t.email}</label>
        <input id={email} name="email" type="email" autoComplete="email" placeholder={t.email} maxLength={254} required />
        <button type="submit" disabled={pending}>{t.submit}</button>
      </div>
      <div hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="boutique-newsletter-consent"><input name="consent" type="checkbox" required />{t.consent}</label>
      <a href={settings.privacy_url} target="_blank" rel="noopener noreferrer">{t.privacy}</a>
      {result && <p role="status">{t[result]}</p>}
    </form>
  </section>;
}
