
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Wine, Utensils, Martini, Smartphone,
  CalendarDays, Mail, ArrowRight, Check,
  QrCode, Globe, Printer, FileSpreadsheet
} from "lucide-react";

export const metadata: Metadata = {
  title: "SuPeR Wine & Menu | Carta vini e menù digitali",
  description:
    "La tua cantina, a portata di click. Carte vini, menù digitali e strumenti professionali per la ristorazione.",
};

const demo = "/r/vino-vero-cucina-sincera";
const contact = "https://wa.me/393934533500";

const features = [
  {
    icon: Wine,
    title: "Carta vini digitale",
    text: "Fotografie, vitigni, territori, affinamenti e note di degustazione. Ogni bottiglia racconta la propria identità.",
  },
  {
    icon: Utensils,
    title: "Menù & abbinamenti",
    text: "Menù personalizzati, allergeni, traduzioni e abbinamenti enogastronomici direttamente consultabili.",
  },
  {
    icon: Martini,
    title: "Drink List",
    text: "Cocktail, distillati, aperitivi e proposte analcoliche in una presentazione elegante e intuitiva.",
  },
  {
    icon: CalendarDays,
    title: "Esperienze & formule",
    text: "Degustazioni, breakfast, brunch, formule a prezzo fisso e menù dedicati alle occasioni speciali.",
  },
  {
    icon: Smartphone,
    title: "Smart Service",
    text: "La tua carta sempre sotto controllo. Gestisci disponibilità, calici e abbinamenti direttamente dallo smartphone.",
  },
  {
    icon: Mail,
    title: "Newsletter Studio",
    text: "Mantieni il contatto con i tuoi ospiti attraverso la raccolta dei consensi e la gestione dei contatti.",
  },
];

const primary =
  "inline-flex items-center justify-center gap-3 rounded-sm bg-[#781b37] px-7 py-4 text-sm font-semibold text-white transition hover:bg-[#561027]";

const secondary =
  "inline-flex items-center justify-center gap-3 rounded-sm border border-[#781b37] px-7 py-4 text-sm font-semibold text-[#781b37] transition hover:bg-[#781b37]/5";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-5 text-xs font-bold uppercase tracking-[0.23em] text-[#781b37]">
      {children}
    </p>
  );
}

function EditorialSection({
  eyebrow, title, description, items, image, alt, reverse = false,
}: {
  eyebrow: string;
  title: string;
  description: string;
  items: string[];
  image: string;
  alt: string;
  reverse?: boolean;
}) {
  return (
    <section className={reverse ? "bg-white" : "bg-[#f3eee6]"}>
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:px-12 lg:gap-24 lg:py-28">
        <div className={reverse ? "md:order-2" : ""}>
          <Image
            src={image}
            alt={alt}
            width={1100}
            height={1350}
            className="mx-auto h-auto max-h-[650px] w-full object-contain"
          />
        </div>
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">
            {title}
          </h2>
          <p className="mt-6 text-base leading-relaxed text-[#625b56] md:text-lg">
            {description}
          </p>
          <ul className="mt-8 space-y-4">
            {items.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm leading-relaxed md:text-base">
                <Check className="mt-1 size-4 shrink-0 text-[#781b37]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#28231f]">

      {/* NAVIGAZIONE */}
      <header className="border-b border-[#e5ded4] bg-[#faf8f4]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-6 py-6 md:px-12">
          <Link href="/" className="no-underline">
            <span className="block text-3xl font-extrabold tracking-tight text-[#781b37]">
              SuPeR
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em]">
              Wine &amp; Menu
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm">
            <a href="#funzionalita" className="hidden hover:text-[#781b37] sm:inline">
              Funzionalità
            </a>
            <Link href="/servizio/login" className="hover:text-[#781b37]">
              Smart Service
            </Link>
            <a href={contact} className="font-semibold text-[#781b37]">
              Contattaci
            </a>
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#241912]">
        <Image
          src="/marketing/hero.webp.png"
          alt="Carta vini digitale SuPeR sul tavolo di un ristorante"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/10" />
        <div className="relative mx-auto flex min-h-[650px] max-w-7xl items-center px-6 py-24 md:px-12 lg:min-h-[730px]">
          <div className="max-w-2xl text-white">
            <p className="mb-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#e8d0b1]">
              SuPeR Wine &amp; Menu · Ristorazione digitale
            </p>
            <h1 className="font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">
              La tua cantina,
              <br />
              a portata di click.
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-white/85">
              Carta vini, menù digitali e strumenti professionali.
              Un unico ecosistema per raccontare la tua offerta,
              valorizzare il tuo locale e semplificare il servizio.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href={demo} className={primary}>
                Esplora la demo <ArrowRight className="size-4" />
              </Link>
              <a href="#funzionalita" className="inline-flex items-center justify-center rounded-sm border border-white/60 px-7 py-4 text-sm font-semibold text-white hover:bg-white/10">
                Scopri le funzionalità
              </a>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-white/85">
              <span className="flex items-center gap-2">
                <QrCode className="size-4" /> Accesso tramite QR
              </span>
              <span className="flex items-center gap-2">
                <Globe className="size-4" /> Italiano e inglese
              </span>
              <span className="flex items-center gap-2">
                <Smartphone className="size-4" /> Nessuna app per gli ospiti
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FUNZIONALITA */}
      <section id="funzionalita" className="scroll-mt-8 bg-white px-6 py-24 md:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <Eyebrow>Un unico ecosistema</Eyebrow>
            <h2 className="font-serif text-4xl tracking-tight md:text-5xl">
              Molto più di una carta digitale.
            </h2>
            <p className="mt-5 leading-relaxed text-[#625b56]">
              Ogni proposta del tuo locale trova il suo spazio,
              con un’esperienza coerente e personalizzata per i tuoi ospiti.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-sm border border-[#e5ded4] bg-[#faf8f4] p-8 transition hover:border-[#781b37]/50">
                <Icon className="mb-6 size-8 text-[#781b37]" strokeWidth={1.4} />
                <h3 className="font-serif text-2xl">{title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-[#625b56]">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CARTA VINI */}
      <EditorialSection
        eyebrow="La cultura del vino"
        title="Ogni bottiglia ha una storia. Raccontala."
        description="Non soltanto un elenco di etichette e prezzi, ma una vera carta dei vini digitale, pensata per accompagnare l’ospite nella scelta."
        image="/marketing/wine-menu.webp.png"
        alt="Carta vini, menù e menù speciali SuPeR"
        items={[
          "Organizzazione per tipologia, nazione e regione",
          "Schede dei vini con fotografie e caratteristiche",
          "Ricerca e filtri per esplorare la cantina",
          "Annate, formati, prezzi a bottiglia e al calice",
          "Identità grafica personalizzata per il tuo locale",
        ]}
      />

      {/* MENU */}
      <EditorialSection
        eyebrow="Il vino incontra la cucina"
        title="Dal piatto al calice, in un solo gesto."
        description="Trasforma il menù in uno strumento di racconto e consiglio. Accompagna i tuoi ospiti nella scelta dei piatti e dei vini da abbinare."
        image="/marketing/allergens.webp.png"
        alt="Menù digitale con legenda degli allergeni"
        reverse
        items={[
          "Categorie, descrizioni e traduzioni",
          "Allergeni con icone e legenda dedicata",
          "Abbinamenti enogastronomici interattivi",
          "Menù indipendenti per breakfast, brunch e altre proposte",
          "Formule a prezzo fisso e menù degustazione",
        ]}
      />

      {/* SMART SERVICE */}
      <EditorialSection
        eyebrow="SuPeR Smart Service"
        title="Il controllo della carta. Anche durante il servizio."
        description="Un’app dedicata ai professionisti della ristorazione. Intervieni sulla tua offerta direttamente dalla sala, senza interrompere il servizio."
        image="/marketing/smart-service.webp.png"
        alt="Applicazione SuPeR Smart Service per ristoratori"
        items={[
          "App installabile su smartphone",
          "Disponibilità di vini, piatti e drink",
          "Attivazione e sospensione delle proposte al calice",
          "Gestione dei prezzi al calice con permessi dedicati",
          "Aggiornamento degli abbinamenti",
          "Accesso a più ristoranti con un unico account",
        ]}
      />

      {/* ESPERIENZE */}
      <section className="bg-[#781b37] px-6 py-24 text-white md:px-12">
        <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.23em] text-[#e7c8b7]">
              Oltre il menù
            </p>
            <h2 className="font-serif text-4xl leading-tight md:text-6xl">
              Non solo menù.
              <br />Vere esperienze.
            </h2>
            <p className="mt-6 max-w-lg leading-relaxed text-white/80">
              Una degustazione, una serata a tema, una cena con il produttore.
              Dai a ogni occasione uno spazio dedicato.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              "Menù degustazione",
              "Wine pairing",
              "Eventi e festività",
              "Formule a prezzo fisso",
            ].map((item) => (
              <div key={item} className="border border-white/25 p-6 font-serif text-xl">
                <CalendarDays className="mb-4 size-6 text-[#e7c8b7]" strokeWidth={1.4} />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STRUMENTI PROFESSIONALI */}
      <section className="bg-white px-6 py-24 md:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-3xl text-center">
            <Eyebrow>Dietro le quinte</Eyebrow>
            <h2 className="font-serif text-4xl md:text-5xl">
              Strumenti pensati per chi lavora.
            </h2>
            <p className="mt-5 text-[#625b56]">
              La tecnologia non sostituisce la professionalità.
              La valorizza.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                icon: Printer,
                title: "Print Studio",
                text: "Carte vini e menù in PDF, pronti per la stampa e coordinati con l’identità del locale.",
              },
              {
                icon: FileSpreadsheet,
                title: "Export Studio",
                text: "Esportazioni Excel organizzate per consultare e gestire le informazioni del ristorante.",
              },
              {
                icon: QrCode,
                title: "QR Studio",
                text: "QR Code personalizzati, in alta risoluzione e formato vettoriale, per i tuoi supporti fisici.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <article key={title} className="border-t border-[#781b37]/40 pt-7">
                <Icon className="mb-5 size-8 text-[#781b37]" strokeWidth={1.4} />
                <h3 className="font-serif text-2xl">{title}</h3>
                <p className="mt-4 leading-relaxed text-[#625b56]">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* DEMO */}
      <section className="bg-[#f3eee6] px-6 py-24 md:px-12">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>Enosteria · Esperienza dimostrativa</Eyebrow>
          <h2 className="font-serif text-4xl leading-tight md:text-6xl">
            Non te lo raccontiamo soltanto.
            <br />Te lo facciamo provare.
          </h2>
          <p className="mx-auto mt-7 max-w-xl leading-relaxed text-[#625b56]">
            Esplora la carta dei vini, scopri i piatti,
            consulta gli abbinamenti e vivi l’esperienza
            digitale dal punto di vista dei tuoi ospiti.
          </p>
          <Link href={demo} className={`${primary} mt-9`}>
            Entra in Enosteria <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* CONTATTI */}
      <section className="px-6 py-24 text-center md:px-12">
        <div className="mx-auto max-w-3xl">
          <Eyebrow>Un progetto SuPeR</Eyebrow>
          <h2 className="font-serif text-4xl leading-tight md:text-5xl">
            La tecnologia al servizio della tua passione.
          </h2>
          <p className="mt-6 leading-relaxed text-[#625b56]">
            Per ristoranti, enoteche, bistrot e wine bar.
            Costruiamo insieme un’esperienza digitale
            che racconti davvero il tuo locale.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <a href={contact} className={primary}>
              Parliamo del tuo locale
            </a>
            <a href="https://superstart.it" className={secondary}>
              Scopri SuPeR
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#28231f] px-6 py-12 text-white md:px-12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8">
          <div>
            <p className="text-3xl font-extrabold">SuPeR</p>
            <p className="mt-2 text-xs uppercase tracking-[0.2em] text-white/60">
              Wine &amp; Menu
            </p>
            <p className="mt-4 text-sm text-white/60">
              Un progetto di SuPeR · superstart.it
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-white/80">
            <a href="mailto:info@superstart.it">Contatti</a>
            <Link href="/servizio/login">Smart Service</Link>
            <Link href="/admin">Area gestionale</Link>
          </div>
        </div>
      </footer>

    </main>
  );
}
