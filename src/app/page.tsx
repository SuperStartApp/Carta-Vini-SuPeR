
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  Wine, Utensils, Martini, Smartphone,
  CalendarDays, Mail, ArrowRight, Check,
  QrCode, Globe, Printer, FileSpreadsheet, Wallet, ShoppingBasket, ClipboardCheck, NotebookPen, Bell, ChartNoAxesCombined, LayoutDashboard, MapPin, Phone
} from "lucide-react";

export const metadata: Metadata = {
  title: "Carta vini digitale, menù QR e gestionale ristorazione | SuPeR",
  description:
    "Carta vini digitale, menù QR e gestionale modulare InLocale: cantina, turni, cassa, acquisti e organizzazione del ristorante. Scopri le demo SuPeR.",
};

const demo = "/r/vino-vero-cucina-sincera";
const contact = "https://wa.me/393934533500";
const managementDemo = "/demo";
const login = "https://inlocale.superstart.it/";
const modules = [
  { icon: Wine, name: "InCantina", text: "Giacenze, prezzi al calice, disponibilità e sottoscorta, con aggiornamento manuale." },
  { icon: CalendarDays, name: "InTurno", text: "Organizza i turni, monitora le presenze e consulta il calendario del personale." },
  { icon: Wallet, name: "InCassa", text: "Chiusure quotidiane, incassi e quadrature, in un unico spazio." },
  { icon: ShoppingBasket, name: "InSpesa", text: "Acquisti, fornitori, richieste e riordino della cantina." },
  { icon: ClipboardCheck, name: "InCheck", text: "Checklist di apertura, servizio e chiusura del locale." },
  { icon: NotebookPen, name: "InDiario", text: "Passaggi di consegne e comunicazioni operative tra i collaboratori." },
  { icon: Bell, name: "InScadenza", text: "Promemoria e scadenze organizzati per sede." },
  { icon: ChartNoAxesCombined, name: "InControllo", text: "Una panoramica degli indicatori gestionali per prendere decisioni consapevoli." },
];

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
    title: "Gestione durante il servizio",
    text: "Aggiorna disponibilità, prezzi e proposte al calice con i permessi del personale, dal gestionale InLocale.",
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
              Wine &amp; Menu · InLocale
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-5 text-sm">
            <a href="#funzionalita" className="hidden hover:text-[#781b37] sm:inline">
              Funzionalità
            </a>
            <a href="#inlocale" className="hover:text-[#781b37]">InLocale</a>
            <a href="#demo" className="hover:text-[#781b37]">Demo</a>
            <a href={login} className="hover:text-[#781b37]">Area clienti</a>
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
              SuPeR Wine &amp; Menu · InLocale
            </p>
            <h1 className="font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">
              Dalla carta dei vini<br />alla gestione del<br className="hidden md:block" /> tuo locale.
            </h1>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-white/85">
              Carta vini, menù digitali e gestione della ristorazione. Un unico ecosistema, una sola credenziale per il personale, solo i moduli che ti servono.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href={managementDemo} className={primary}>
                Esplora il gestionale <ArrowRight className="size-4" />
              </Link>
              <a href="#demo" className="inline-flex items-center justify-center rounded-sm border border-white/60 px-7 py-4 text-sm font-semibold text-white hover:bg-white/10">
                Scopri le demo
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
              Due anime. Un unico ecosistema.
            </h2>
            <p className="mt-5 leading-relaxed text-[#625b56]">
              Wine & Menu valorizza l’esperienza degli ospiti. InLocale organizza il lavoro di chi sta dietro le quinte.
            </p>
          </div>
          <div className="mb-14 grid gap-5 md:grid-cols-2">
            <a href="#wine-menu" className="group relative grid min-h-[250px] content-end overflow-hidden rounded-lg bg-[#312219] p-8 text-white">
              <Image src="/marketing/wine-menu.webp.png" alt="" fill sizes="(min-width:768px) 50vw,100vw" className="object-cover opacity-45 transition group-hover:scale-105"/>
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-black/20"/>
              <div className="relative"><Wine className="mb-4 size-8"/><h3 className="font-serif text-3xl">SuPeR Wine &amp; Menu</h3><p className="mt-2 text-white/85">L’esperienza dei tuoi ospiti.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">Scopri Wine &amp; Menu <ArrowRight className="size-4"/></span></div>
            </a>
            <a href="#inlocale" className="group relative grid min-h-[250px] content-end overflow-hidden rounded-lg bg-[#781b37] p-8 text-white">
              <div className="absolute right-8 top-8 grid w-1/2 grid-cols-2 gap-3 opacity-35" aria-hidden="true">{[Wine,Wallet,CalendarDays,ShoppingBasket].map((Icon,i)=><div key={i} className="rounded-lg border border-white/50 bg-white/10 p-4"><Icon className="size-7"/></div>)}</div>
              <div className="relative"><LayoutDashboard className="mb-4 size-8"/><h3 className="font-serif text-3xl">SuPeR InLocale</h3><p className="mt-2 text-white/85">L’organizzazione del tuo locale.</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">Scopri InLocale <ArrowRight className="size-4"/></span></div>
            </a>
          </div>
          <div id="wine-menu" className="scroll-mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

      <section id="inlocale" className="scroll-mt-8 bg-[#f3eee6] px-6 py-24 md:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <Eyebrow>SuPeR InLocale</Eyebrow>
              <h2 className="font-serif text-4xl leading-tight md:text-5xl">Il locale sotto controllo. Senza complicarti la vita.</h2>
              <p className="mt-6 text-lg leading-relaxed text-[#625b56]">La carta digitale e l’organizzazione quotidiana si incontrano. Gestisci il servizio, le giacenze e il lavoro di squadra con un solo accesso. I moduli si attivano in base alle necessità di ogni locale.</p>
              <ul className="mt-6 space-y-3 text-sm">{["Una credenziale, più sedi e permessi per il personale","Giacenze manuali e disponibilità in carta indipendenti","Attiva i moduli che ti servono, quando ti servono"].map(t=><li key={t} className="flex items-start gap-3"><Check className="size-5 shrink-0 text-[#781b37]"/>{t}</li>)}</ul>
              <Link href={managementDemo} className={primary+" mt-8"}>Esplora la demo InLocale <ArrowRight className="size-4"/></Link>
            </div>
            <Link href={managementDemo} className="block rounded-2xl border border-[#e5ded4] bg-white p-5 shadow-xl sm:p-8" aria-label="Esplora la demo gestionale">
              <div className="flex items-center justify-between gap-2 border-b border-[#e5ded4] pb-5"><div><p className="text-xl font-extrabold text-[#781b37]">SuPeR InLocale</p><p className="text-sm text-[#625b56]">SuPeR Osteria · DEMO</p></div><div className="rounded-full bg-[#f3eee6] px-3 py-1 text-xs"><MapPin className="mr-1 inline size-3"/>Roma Centro</div></div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {[{n:"12",l:"Referenze in cantina"},{n:"88",l:"Bottiglie in cantina"},{n:"5",l:"Sotto scorta o esaurite"},{n:"8",l:"Moduli InLocale"}].map(t=><div key={t.l} className="rounded-xl border border-[#e5ded4] p-4"><div className="font-serif text-3xl text-[#781b37]">{t.n}</div><div className="mt-2 text-xs text-[#625b56]">{t.l}</div></div>)}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">{modules.slice(0,4).map(({icon:Icon,name})=><div key={name} className="flex items-center gap-2 rounded-lg bg-[#faf8f4] p-3 text-sm font-semibold"><Icon className="size-5 text-[#781b37]"/>{name}</div>)}</div><p className="mt-5 text-center text-xs text-[#625b56]">Anteprima illustrativa · Esplora la demo interattiva</p>
            </Link>
          </div>
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map(({icon:Icon,name,text})=><article key={name} className="rounded-lg border border-[#e5ded4] bg-white p-6"><Icon className="mb-4 size-7 text-[#781b37]" strokeWidth={1.5}/><h3 className="font-serif text-2xl">{name}</h3><p className="mt-3 text-sm leading-relaxed text-[#625b56]">{text}</p></article>)}
          </div>
        </div>
      </section>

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
      <section id="demo" className="scroll-mt-8 bg-[#f3eee6] px-6 py-24 md:px-12">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>Due esperienze dimostrative</Eyebrow>
          <h2 className="font-serif text-4xl leading-tight md:text-6xl">
            Non te lo raccontiamo soltanto.
            <br />Te lo facciamo provare.
          </h2>
          <p className="mx-auto mt-7 max-w-xl leading-relaxed text-[#625b56]">
            Esplora la carta dei vini, scopri i piatti,
            consulta gli abbinamenti e vivi l’esperienza
            digitale dal punto di vista dei tuoi ospiti.
          </p>
          <div className="mt-10 grid gap-5 text-left sm:grid-cols-2">
            <article className="rounded-lg border border-[#e5ded4] bg-white p-7"><Utensils className="mb-4 size-8 text-[#781b37]"/><h3 className="font-serif text-2xl">Sono un ospite</h3><p className="mt-3 text-sm leading-relaxed text-[#625b56]">Vino Vero, Cucina Sincera: consulta menù, vini, drink e abbinamenti dal punto di vista del cliente.</p><Link href={demo} className={secondary+" mt-6 w-full"}>Apri la carta demo <ArrowRight className="size-4"/></Link></article>
            <article className="rounded-lg border border-[#e5ded4] bg-white p-7"><LayoutDashboard className="mb-4 size-8 text-[#781b37]"/><h3 className="font-serif text-2xl">Sono un ristoratore</h3><p className="mt-3 text-sm leading-relaxed text-[#625b56]">SuPeR Osteria: esplora i moduli InLocale in sola lettura. Nessuna registrazione, solo dati dimostrativi.</p><Link href={managementDemo} className={primary+" mt-6 w-full"}>Apri il gestionale demo <ArrowRight className="size-4"/></Link></article>
          </div>
        </div>
      </section>

      {/* CONTATTI */}
      <section className="px-6 py-24 text-center md:px-12">
        <div className="mx-auto max-w-3xl">
          <Eyebrow>Un progetto SuPeR</Eyebrow>
          <h2 className="font-serif text-4xl leading-tight md:text-5xl">
            Tu occupati dei tuoi ospiti. Al resto pensiamo insieme.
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
            <a href="tel:+393934533500" className={secondary}><Phone className="size-4"/> +39 393 453 3500</a>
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
              Wine &amp; Menu · InLocale
            </p>
            <p className="mt-4 text-sm text-white/60">
              Un progetto di SuPeR · superstart.it
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-white/80">
            <a href="mailto:info@superstart.it">Contatti</a>
            <a href={contact}>WhatsApp +39 393 453 3500</a>
            <a href={login}>Area clienti</a>
            <Link href={managementDemo}>Demo InLocale</Link>
          </div>
        </div>
      </footer>

    </main>
  );
}
