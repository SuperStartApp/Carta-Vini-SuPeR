"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Bell, CalendarDays, ChartNoAxesCombined, ClipboardCheck, LayoutDashboard, LockKeyhole, MapPin, Martini, NotebookPen, Search, ShoppingBasket, Utensils, Wallet, Wine } from "lucide-react";

// Public, immutable demonstration dataset. No API, authentication, user ID, or production connection.
// Wine names/counts are an allowlisted snapshot of the existing fictional SuPeR Osteria.
// Staff, shifts, financial values and other operational examples below are invented.
const stock = [
  {
    "min": 3,
    "name": "Barolo DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2019,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 12
  },
  {
    "min": 2,
    "name": "Barolo DOCG",
    "site": "Roma Centro",
    "format": 1500,
    "target": 4,
    "vintage": 2019,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 2
  },
  {
    "min": 3,
    "name": "Barolo DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2020,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 4
  },
  {
    "min": 3,
    "name": "Cerasuolo d’Abruzzo DOC",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2025,
    "category": "Rosati",
    "producer": "Costa Demo",
    "quantity": 3
  },
  {
    "min": 5,
    "name": "Chianti Classico DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 24,
    "vintage": 2022,
    "category": "Rossi",
    "producer": "Poggio Demo",
    "quantity": 21
  },
  {
    "min": 3,
    "name": "Etna Rosso DOC",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2022,
    "category": "Rossi",
    "producer": "Terre Demo",
    "quantity": 1
  },
  {
    "min": 4,
    "name": "Fiano di Avellino DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2024,
    "category": "Bianchi",
    "producer": "Vigna Demo",
    "quantity": 6
  },
  {
    "min": 3,
    "name": "Franciacorta Brut DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": null,
    "category": "Bollicine",
    "producer": "Lago Demo",
    "quantity": 8
  },
  {
    "min": 2,
    "name": "Moscato d’Asti DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 6,
    "vintage": 2025,
    "category": "Dolci",
    "producer": "Colline Demo",
    "quantity": 5
  },
  {
    "min": 2,
    "name": "Orange Wine",
    "site": "Roma Centro",
    "format": 750,
    "target": 6,
    "vintage": 2023,
    "category": "Orange",
    "producer": "Anfora Demo",
    "quantity": 2
  },
  {
    "min": 6,
    "name": "Prosecco Superiore DOCG",
    "site": "Roma Centro",
    "format": 750,
    "target": 24,
    "vintage": null,
    "category": "Bollicine",
    "producer": "Valle Demo",
    "quantity": 24
  },
  {
    "min": 3,
    "name": "Verdicchio dei Castelli di Jesi DOC",
    "site": "Roma Centro",
    "format": 750,
    "target": 12,
    "vintage": 2025,
    "category": "Bianchi",
    "producer": "Collina Demo",
    "quantity": 0
  },
  {
    "min": 3,
    "name": "Barolo DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2019,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 10
  },
  {
    "min": 3,
    "name": "Barolo DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2020,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 4
  },
  {
    "min": 2,
    "name": "Barolo DOCG",
    "site": "Roma Prati",
    "format": 1500,
    "target": 4,
    "vintage": 2019,
    "category": "Rossi",
    "producer": "Colline Demo",
    "quantity": 2
  },
  {
    "min": 3,
    "name": "Cerasuolo d’Abruzzo DOC",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2025,
    "category": "Rosati",
    "producer": "Costa Demo",
    "quantity": 3
  },
  {
    "min": 5,
    "name": "Chianti Classico DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 24,
    "vintage": 2022,
    "category": "Rossi",
    "producer": "Poggio Demo",
    "quantity": 19
  },
  {
    "min": 3,
    "name": "Etna Rosso DOC",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2022,
    "category": "Rossi",
    "producer": "Terre Demo",
    "quantity": 1
  },
  {
    "min": 4,
    "name": "Fiano di Avellino DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2024,
    "category": "Bianchi",
    "producer": "Vigna Demo",
    "quantity": 4
  },
  {
    "min": 3,
    "name": "Franciacorta Brut DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": null,
    "category": "Bollicine",
    "producer": "Lago Demo",
    "quantity": 6
  },
  {
    "min": 2,
    "name": "Moscato d’Asti DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 6,
    "vintage": 2025,
    "category": "Dolci",
    "producer": "Colline Demo",
    "quantity": 5
  },
  {
    "min": 2,
    "name": "Orange Wine",
    "site": "Roma Prati",
    "format": 750,
    "target": 6,
    "vintage": 2023,
    "category": "Orange",
    "producer": "Anfora Demo",
    "quantity": 2
  },
  {
    "min": 6,
    "name": "Prosecco Superiore DOCG",
    "site": "Roma Prati",
    "format": 750,
    "target": 24,
    "vintage": null,
    "category": "Bollicine",
    "producer": "Valle Demo",
    "quantity": 22
  },
  {
    "min": 3,
    "name": "Verdicchio dei Castelli di Jesi DOC",
    "site": "Roma Prati",
    "format": 750,
    "target": 12,
    "vintage": 2025,
    "category": "Bianchi",
    "producer": "Collina Demo",
    "quantity": 0
  }
] as const;
const sites = ["Roma Centro", "Roma Prati"] as const;
type Site = typeof sites[number];
const modules = [
  { id: "overview", label: "Panoramica", icon: LayoutDashboard, description: "Il tuo locale a colpo d’occhio." },
  { id: "turno", label: "InTurno", icon: CalendarDays, description: "Turni settimanali e presenze." },
  { id: "cassa", label: "InCassa", icon: Wallet, description: "Chiusure e quadrature di cassa." },
  { id: "spesa", label: "InSpesa", icon: ShoppingBasket, description: "Richieste di acquisto e riordini." },
  { id: "cantina", label: "InCantina & Carta Vini", icon: Wine, description: "Giacenze per annata e formato, sottoscorta e riordino." },
  { id: "check", label: "InCheck", icon: ClipboardCheck, description: "Checklist di apertura, servizio e chiusura." },
  { id: "diario", label: "InDiario", icon: NotebookPen, description: "Passaggi di consegne e comunicazioni." },
  { id: "scadenza", label: "InScadenza", icon: Bell, description: "Scadenze, manutenzioni e promemoria." },
  { id: "controllo", label: "InControllo", icon: ChartNoAxesCombined, description: "Indicatori sintetici della sede." },
  { id: "wine", label: "Carta Vini", icon: Wine, description: "Prezzi, servizio al calice e disponibilità in carta: esempio illustrativo." },
  { id: "food", label: "Menù Digitale", icon: Utensils, description: "Prezzi e disponibilità dei piatti: esempio illustrativo." },
  { id: "drink", label: "Drink List", icon: Martini, description: "Prezzi e disponibilità delle bevande: esempio illustrativo." },
] as const;
type ModuleId = typeof modules[number]["id"];
type Table = { columns: string[]; rows: string[][]; badges?: number; };

const euro = (value: number) => value.toLocaleString("it-IT", {style:"currency",currency:"EUR"});
const names = { "Roma Centro": ["Ada Demo","Luca Demo","Marta Demo","Nico Demo","Sara Demo","Leo Demo"], "Roma Prati": ["Eva Demo","Marco Demo","Nina Demo","Teo Demo","Anna Demo","Piero Demo"] };
const purchases = [
  ["Farina tipo 0","10 kg","Cucina","Da acquistare"],["Olio extravergine","6 l","Cucina","Ordinato"],["Etna Rosso DOC","6 bott.","Cantina","Da acquistare"],
  ["Verdicchio DOC","12 bott.","Cantina","Da acquistare"],["Acqua naturale","24 bott.","Sala","Ricevuto"],["Tovaglioli","4 conf.","Sala","Ordinato"],
];
const checklist = [
  ["Controllo temperature frigoriferi","Apertura","Completato"],["Verifica mise en place","Apertura","Completato"],["Controllo vini al calice","Servizio","Completato"],["Verifica allergeni del giorno","Servizio","Da fare"],["Sanificazione postazioni","Chiusura","Da fare"],["Controllo chiusura locale","Chiusura","Da fare"]
];
const diary = [
  ["Servizio serale","Sala","Controllare l'allestimento per il gruppo di 8 ospiti.","Aperto"],
  ["Riordino vini","Cantina","Verificare il prossimo ordine delle referenze sottoscorta.","Aperto"],
  ["Consegna del mattino","Cucina","Consegna controllata e registrata.","Risolto"],
];
const deadlines = [
  ["Controllo estintori","Manutenzione","Fra 5 giorni","Da fare"],["Verifica scadenze alimenti","HACCP","Domani","Da fare"],["Revisione attrezzature","Manutenzione","Fra 14 giorni","Da fare"],["Controllo pulizie periodiche","Igiene","Oggi","Completato"]
];
const food = [["Tartare di manzo","Antipasti",euro(14),"Disponibile"],["Risotto ai funghi","Primi",euro(16),"Disponibile"],["Tagliata di manzo","Secondi",euro(22),"Disponibile"],["Tiramisù","Dessert",euro(7),"Non disponibile"],["Verdure di stagione","Contorni",euro(6),"Disponibile"]];
const drinks = [["Spritz","Aperitivi",euro(8),"Disponibile"],["Negroni","Cocktail",euro(10),"Disponibile"],["Tonica al limone","Analcolici",euro(5),"Disponibile"],["Birra artigianale","Birre",euro(7),"Non disponibile"]];

function Metric({label,value,detail}:{label:string;value:string|number;detail?:string}){
  return <div className="min-w-0 rounded-xl border border-[#e5ded4] bg-white p-4 sm:p-5"><p className="text-xs font-medium text-[#746b66]">{label}</p><p className="mt-2 text-2xl font-bold tracking-tight text-[#272321] sm:text-3xl">{value}</p>{detail&&<p className="mt-2 text-xs text-[#746b66]">{detail}</p>}</div>;
}
function Status({value}:{value:string}){
  const good=["Disponibile","Completato","Ricevuto","Quadrata","Risolto","Presente","Chiusa"].includes(value);
  const attention=["Sottoscorta","Esaurito","Da acquistare","Da fare","Non disponibile","Aperto","Da verificare"].includes(value);
  return <span className={"inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium "+(good?"bg-[#e6f3eb] text-[#216548]":attention?"bg-[#fff0db] text-[#875317]":"bg-[#f0ecea] text-[#5e5650]")}>{value}</span>;
}
function Records({table,query}:{table:Table;query:string}){
  const needle=query.trim().toLocaleLowerCase("it");
  const rows=table.rows.filter(row=>row.join(" ").toLocaleLowerCase("it").includes(needle));
  return <div className="overflow-hidden rounded-xl border border-[#e5ded4] bg-white"><div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-[#faf7f4] text-xs text-[#625b56]"><tr>{table.columns.map(c=><th key={c} scope="col" className="px-4 py-4 font-semibold sm:px-5">{c}</th>)}</tr></thead><tbody className="divide-y divide-[#eee8e2]">{rows.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j} className={"px-4 py-4 sm:px-5 "+(j===0?"font-semibold text-[#302821]":"text-[#625b56]")}>{table.badges===j?<Status value={value}/>:value}</td>)}</tr>)}</tbody></table></div>{rows.length===0&&<p className="p-8 text-center text-sm text-[#625b56]">Nessun risultato. Prova a cambiare il filtro.</p>}<p className="border-t border-[#eee8e2] px-5 py-3 text-xs text-[#746b66]">{rows.length} risultati · sola consultazione</p></div>;
}
function stockStatus(qty:number,min:number){return qty===0?"Esaurito":qty<=min?"Sottoscorta":"Regolare";}
function closures(site:Site){
  const base=site==="Roma Centro"?[1380,1625,1790,1560,2210,2640,1890]:[1050,1240,1430,1360,1870,2140,1660];
  return base.map((total,i)=>({day:["Lun","Mar","Mer","Gio","Ven","Sab","Dom"][i],total,cash:Math.round(total*.28),card:total-Math.round(total*.28),diff:i===2?5:0}));
}
function moduleTable(id:ModuleId,site:Site,lowOnly:boolean):Table{
  const wines=stock.filter(w=>w.site===site);
  switch(id){
    case "cantina": return {columns:["Vino","Annata / formato","Giacenza","Soglia","Da riordinare","Stato"],badges:5,rows:wines.filter(w=>!lowOnly||w.quantity<=w.min).map(w=>[w.name+" · "+w.producer,(w.vintage??"S.A.")+" / "+w.format+" ml",String(w.quantity),String(w.min),String(w.quantity<=w.min?Math.max(0,w.target-w.quantity):0),stockStatus(w.quantity,w.min)])};
    case "turno": return {columns:["Collaboratore","Ruolo","Giorno","Orario","Presenza"],badges:4,rows:names[site].flatMap((n,i)=>["Lun","Mar","Mer","Gio","Ven","Sab","Dom"].filter((_,j)=>(i+j)%7!==0).map((day,j)=>[n,["Sala","Cucina","Sala","Bar","Cucina","Sala"][i],day,i%2===0?"10:00–15:00":"17:00–23:00",j===0?"Presente":"Programmato"]))};
    case "cassa": return {columns:["Giorno","Incasso","Contanti","POS","Differenza","Esito"],badges:5,rows:closures(site).map(c=>[c.day,euro(c.total),euro(c.cash),euro(c.card),euro(c.diff),c.diff?"Da verificare":"Quadrata"])};
    case "spesa": return {columns:["Prodotto","Quantità","Reparto","Stato"],rows:purchases,badges:3};
    case "check": return {columns:["Attività","Fase","Stato"],rows:checklist,badges:2};
    case "diario": return {columns:["Oggetto","Reparto","Passaggio di consegne","Stato"],rows:diary,badges:3};
    case "scadenza": return {columns:["Scadenza","Categoria","Termine demo","Stato"],rows:deadlines,badges:3};
    case "wine": return {columns:["Vino","Bottiglia","Calice","In carta"],badges:3,rows:wines.slice(0,8).map((w,i)=>[w.name+" · "+(w.vintage??"S.A."),euro([58,95,60,25,32,31,27,45][i]),i===3||i===4?euro(7):"—",i===5?"Non disponibile":"Disponibile"])};
    case "food": return {columns:["Piatto","Categoria","Prezzo","In carta"],rows:food,badges:3};
    case "drink": return {columns:["Drink","Categoria","Prezzo","In carta"],rows:drinks,badges:3};
    default:return {columns:[],rows:[]};
  }
}
function RevenueChart({site}:{site:Site}){
 const days=closures(site);const max=Math.max(...days.map(d=>d.total));
 return <div className="rounded-xl border border-[#e5ded4] bg-white p-5"><h2 className="text-base font-semibold">Incassi della settimana demo</h2><p className="mt-1 text-xs text-[#746b66]">Valori illustrativi · non sono dati fiscali reali</p><div className="mt-6 grid gap-3">{days.map(d=><div key={d.day} className="grid grid-cols-[2rem_minmax(0,1fr)_6.5rem] items-center gap-3 text-sm"><span>{d.day}</span><div className="h-5 rounded bg-[#f3eee9]"><div className="h-5 rounded bg-[#781b37]" style={{width:100*d.total/max+"%"}}/></div><span className="text-right font-medium tabular-nums">{euro(d.total)}</span></div>)}</div></div>;
}

export default function Demo(){
 const [site,setSite]=useState<Site>("Roma Centro");
 const [active,setActive]=useState<ModuleId>("overview");
 const [query,setQuery]=useState("");
 const [lowOnly,setLowOnly]=useState(false);
 const module=modules.find(m=>m.id===active)!;
 const wines=stock.filter(w=>w.site===site);
 const low=wines.filter(w=>w.quantity<=w.min).length;
 const bottles=wines.reduce((sum,w)=>sum+w.quantity,0);
 const total=closures(site).reduce((sum,c)=>sum+c.total,0);
 const shiftCount=moduleTable("turno",site,false).rows.length;
 const choose=(next:ModuleId)=>{setActive(next);setQuery("");setLowOnly(false);};
 const overview=active==="overview";
 const control=active==="controllo";
 const Icon=module.icon;
 return <main className="min-h-screen bg-[#f6f4f0] text-[#282321]">
   <header className="border-b border-[#e5ded4] bg-white"><div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
     <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#781b37]"><ArrowLeft className="size-4"/> Torna al sito</Link>
     <div className="flex items-center gap-2 text-xs font-semibold text-[#781b37]"><LockKeyhole className="size-4"/> Demo in sola lettura</div>
     <a className="rounded-lg bg-[#781b37] px-4 py-2 text-sm font-semibold text-white" href="https://wa.me/393934533500">Richiedi una demo</a>
   </div></header>
   <div className="mx-auto grid max-w-[1500px] lg:grid-cols-[245px_minmax(0,1fr)]">
     <aside className="border-b border-[#e5ded4] bg-white px-4 py-5 lg:min-h-[calc(100vh-70px)] lg:border-r lg:border-b-0 lg:py-7">
       <div className="flex items-center gap-3 px-2"><div className="grid size-12 place-items-center rounded-xl bg-[#781b37] text-white"><Utensils className="size-7"/></div><div><div className="text-xs font-bold tracking-widest">SuPeR</div><div className="text-2xl font-extrabold leading-tight">InLocale</div></div></div>
       <p className="mx-2 mt-5 text-xs font-semibold uppercase tracking-wide text-[#746b66]">Moduli demo</p>
       <nav aria-label="Moduli dimostrativi" className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:grid lg:gap-1 lg:overflow-visible">
         {modules.map(({id,label,icon:I})=><button type="button" key={id} aria-current={active===id?"page":undefined} onClick={()=>choose(id)} className={"flex shrink-0 items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium "+(active===id?"bg-[#f5e8ec] text-[#781b37]":"text-[#625b56] hover:bg-[#f6f4f0]")}><I className="size-5 shrink-0"/>{label}</button>)}
       </nav><p className="hidden px-2 pt-8 text-xs leading-relaxed text-[#746b66] lg:block">Ambiente dimostrativo separato. Non richiede account e non è collegato ai dati operativi dei clienti.</p>
     </aside>
     <div className="min-w-0 p-4 sm:p-7 lg:p-10">
       <div className="flex flex-wrap items-center justify-between gap-4">
         <div><p className="text-sm font-medium text-[#746b66]">SuPeR Osteria · DEMO</p><h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{module.label}</h1><p className="mt-2 text-sm text-[#746b66]">{module.description}</p></div>
         <label className="flex items-center gap-2 rounded-xl border border-[#e5ded4] bg-white px-3 text-sm"><MapPin className="size-4 text-[#781b37]"/><span className="sr-only">Sede</span><select aria-label="Sede" className="!w-auto !border-0 !bg-white !text-sm" value={site} onChange={e=>{setSite(e.target.value as Site);setQuery("");}}>{sites.map(s=><option key={s}>{s}</option>)}</select></label>
       </div>
       <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#e7d8cc] bg-[#fffaf2] p-3 text-sm text-[#665145]"><LockKeyhole className="mt-0.5 size-4 shrink-0"/> Esplora liberamente: nessun dato è modificabile. Giacenze copiate dalla cantina demo, altri contenuti illustrativi.</div>
       {(overview||control)&&<>
         <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
           <Metric label="Referenze in cantina" value={wines.length}/><Metric label="Bottiglie in cantina" value={bottles}/><Metric label="Sotto scorta o esaurite" value={low}/><Metric label="Incassi settimana demo" value={euro(total)}/>
         </div>
         <div className="mt-6 grid gap-4 xl:grid-cols-2"><RevenueChart site={site}/><div className="rounded-xl border border-[#e5ded4] bg-white p-5"><h2 className="font-semibold">Attività operative</h2><div className="mt-5 grid grid-cols-2 gap-3"><Metric label="Turni programmati" value={shiftCount}/><Metric label="Richieste da acquistare" value={purchases.filter(p=>p[3]==="Da acquistare").length}/><Metric label="Checklist da fare" value={checklist.filter(c=>c[2]==="Da fare").length}/><Metric label="Scadenze da fare" value={deadlines.filter(d=>d[3]==="Da fare").length}/></div></div></div>
         {overview&&<div className="mt-8"><h2 className="text-xl font-semibold">Esplora i moduli</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{modules.filter(m=>m.id!=="overview").map(({id,label,description,icon:I})=><button type="button" onClick={()=>choose(id)} key={id} className="flex items-center gap-3 rounded-xl border border-[#e5ded4] bg-white p-4 text-left hover:border-[#781b37]"><I className="size-6 shrink-0 text-[#781b37]"/><span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-1 block text-xs text-[#746b66]">{description}</span></span><ArrowRight className="size-4 shrink-0 text-[#781b37]"/></button>)}</div></div>}
       </>}
       {!overview&&!control&&<>
         {active==="cantina"&&<div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"><Metric label="Varianti di vino" value={wines.length}/><Metric label="Bottiglie in cantina" value={bottles}/><Metric label="Sottoscorta o esaurite" value={low}/></div>}
         {active==="cassa"&&<div className="mt-6 grid grid-cols-2 gap-3"><Metric label="Incassi settimanali demo" value={euro(total)}/><Metric label="Chiusure da verificare" value={closures(site).filter(c=>c.diff!==0).length}/></div>}
         <div className="mt-6 flex flex-wrap items-center gap-3"><div className="flex min-w-[190px] flex-1 items-center gap-2 rounded-xl border border-[#e5ded4] bg-white px-3"><Search className="size-4 text-[#746b66]"/><label className="flex-1"><span className="sr-only">Cerca nel modulo</span><input aria-label="Cerca nel modulo" className="!border-0" placeholder="Cerca…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
         {active==="cantina"&&<div className="flex gap-2"><button type="button" aria-pressed={!lowOnly} onClick={()=>setLowOnly(false)} className={"rounded-lg border px-4 py-3 text-sm "+(!lowOnly?"bg-[#781b37] text-white":"bg-white border-[#e5ded4]")}>Tutti</button><button type="button" aria-pressed={lowOnly} onClick={()=>setLowOnly(true)} className={"rounded-lg border px-4 py-3 text-sm "+(lowOnly?"bg-[#781b37] text-white":"bg-white border-[#e5ded4]")}>Sottoscorta</button></div>}</div>
         <div className="mt-4"><Records table={moduleTable(active,site,lowOnly)} query={query}/></div>
         {(active==="wine"||active==="food"||active==="drink")&&<Link href="/r/vino-vero-cucina-sincera" className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#781b37] px-4 py-3 text-sm font-semibold text-[#781b37]">Esplora la carta pubblica demo (altro locale) <ArrowRight className="size-4"/></Link>}
       </>}
       <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5ded4] pt-5 text-xs text-[#746b66]"><span><Icon className="mr-1 inline size-4"/> SuPeR Wine &amp; Menu · InLocale · Dati dimostrativi</span><a href="tel:+393934533500" className="font-semibold text-[#781b37]">+39 393 453 3500</a></div>
     </div>
   </div>
 </main>;
}
