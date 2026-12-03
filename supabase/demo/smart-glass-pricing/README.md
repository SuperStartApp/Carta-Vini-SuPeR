# Demo locale Smart Glass Pricing · Fase 8.2

Il database PGlite gira in memoria su dati fittizi. Il trasporto HTTP e il login sono simulati su loopback. Le migrazioni, i permessi SQL, RLS e gli aggiornamenti girano in PostgreSQL. Il riavvio del server demo ripristina i dati iniziali.

| Accesso | Utente | Permessi |
| --- | --- | --- |
| [Smart Service](http://127.0.0.1:3082/servizio/login) | `calici@example.test` | Prezzi, disponibilità e abbinamenti dell’Osteria Dimostrativa |
| [Smart Service](http://127.0.0.1:3082/servizio/login) | `prezzi@example.test` | Solo prezzi all’Enosteria del Gallo |
| [Smart Service](http://127.0.0.1:3082/servizio/login) | `disponibilita@example.test` | Solo disponibilità alla Locanda Dimostrativa |
| [Smart Service](http://127.0.0.1:3082/servizio/login) | `senza-permessi@example.test` | Associazione attiva senza permessi operativi |
| [Gestionale SuPeR](http://127.0.0.1:3082/login) | `studio@example.test` | Configurazione, storico, Print Studio, Export Studio e Newsletter Studio |

La password dimostrativa comune è `Calici-Demo-82!`. La [carta pubblica dell’Osteria](http://127.0.0.1:3082/r/osteria-dimostrativa) parte con un solo calice a 6,50 €. La carta contiene anche referenze senza prezzo, una sospesa e una indisponibile. Il menù contiene tre abbinamenti allo stesso vino con modalità Bottiglia, Calice ed Entrambi.

- [Autorizzazioni e storico](http://127.0.0.1:3082/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=service)
- [Print Studio](http://127.0.0.1:3082/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=print)
- [Export Studio](http://127.0.0.1:3082/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=export)
- [Newsletter Studio](http://127.0.0.1:3082/admin/newsletter)

## Avvio e collaudo

Avviare dalla radice del progetto in una prima console.

```powershell
node supabase/demo/smart-glass-pricing/server.mjs
```

In una seconda console avviare Next con valori limitati al processo demo.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:55482'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'glass-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY = 'glass-demo-server'
$env:NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:3082'
npm.cmd run dev -- --port 3082
```

Eseguire i controlli in una terza console. Ripartire dai dati iniziali prima di ripetere il collaudo browser.

```powershell
node supabase/demo/smart-glass-pricing/check.mjs
node supabase/demo/smart-glass-pricing/browser.mjs
node supabase/demo/newsletter/check.mjs
```

Il collaudo riusa PGlite, Chrome, Playwright Core e gli strumenti PDF già disponibili per le demo. Su un’altra postazione indicare i percorsi esistenti con `SWM_DEMO_PGLITE`, `SWM_DEMO_PLAYWRIGHT`, `SWM_DEMO_CHROME` e `SWM_DEMO_PDF_TOOLS`. Quest’ultimo punta alla directory che contiene `pdfjs-dist` e `@napi-rs/canvas`. Il test browser legge il PDF e il file XLSX generati dalle route dell’app.

## Concorrenza su PostgreSQL

Con binari PostgreSQL già disponibili nel `PATH`, inizializzare un cluster vuoto dedicato e tenere il server aperto in una console.

```powershell
initdb -D supabase/.temp/smart-glass-pg -U postgres -A trust --encoding=UTF8 --no-locale
postgres -D supabase/.temp/smart-glass-pg -h 127.0.0.1 -p 55483
```

In una seconda console impostare `SWM_DEMO_PSQL` al percorso di `psql` e avviare `node supabase/demo/smart-glass-pricing/concurrency.mjs`. Il test verifica directory e stato iniziale del cluster. Osserva due connessioni distinte e controlla i lock con la cancellazione del prezzo e Smart Pairing in entrambi gli ordini. Verifica anche il conflitto tra SuPeR e ristoratore in entrambe le direzioni. Fermare il server dopo il test.
