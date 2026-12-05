# Demo locale Smart Multi Menu · Fase 8.4

La demo applica le migrazioni su PostgreSQL in memoria (PGlite) e usa un adattatore HTTP e di login su loopback. Il riavvio dell’API ripristina i dati iniziali. Le chiavi e le credenziali dimostrative valgono per questa demo locale.

| Percorso | Dati |
| --- | --- |
| [Osteria Dimostrativa](http://127.0.0.1:3084/r/osteria-dimostrativa?sezione=menu) | Menù tradizionale, Breakfast, Brunch, categorie «Bevande» omonime, menù di prova inattivo |
| [Breakfast in inglese](http://127.0.0.1:3084/r/osteria-dimostrativa?sezione=45000000-0000-4000-8000-000000000841&lingua=en) | Link stabile, piatti paginabili nel gestionale e in Smart Service, allergene e abbinamento con prezzo al calice |
| [Enosteria del Gallo](http://127.0.0.1:3084/r/enosteria-del-gallo?sezione=menu) | Un solo menù ordinario |
| [Locanda](http://127.0.0.1:3084/r/locanda-demo) | Menù predefinito senza piatti |

Nel [gestionale](http://127.0.0.1:3084/login) usare `studio@example.test`. Per [Smart Service](http://127.0.0.1:3084/servizio/login) usare `multiristorante@example.test`. La password demo è `Calici-Demo-82!`. Le schede [Menù](http://127.0.0.1:3084/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=menu), [Print Studio](http://127.0.0.1:3084/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=print) ed [Export Studio](http://127.0.0.1:3084/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=export) sono disponibili per l’Osteria.

## Avvio in PowerShell

Avviare l’API dalla radice del progetto.

```powershell
$env:SWM_DEMO_MULTI_MENU='1'
$env:SWM_DEMO_API_PORT='55484'
node supabase/demo/smart-glass-pricing/server.mjs
```

In una seconda console avviare Next con valori limitati al processo demo.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:55484'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='glass-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY='glass-demo-server'
$env:NEXT_PUBLIC_APP_URL='http://127.0.0.1:3084'
npm.cmd run dev -- --port 3084
```

In una terza console eseguire i controlli.

```powershell
node supabase/demo/multi-menu/check.mjs
node supabase/demo/multi-menu/browser.mjs
```

Per ripetere anche il test a due connessioni, inizializzare un cluster PostgreSQL dedicato in `supabase/.temp/multi-menu-pg` e avviare `postgres` su `127.0.0.1:55485`. Impostare `SWM_DEMO_MULTI_MENU=1` e `SWM_DEMO_PSQL` al binario locale, poi eseguire `node supabase/demo/smart-glass-pricing/concurrency.mjs`. Il runner controlla percorso e stato iniziale del cluster.

Il controllo SQL crea un database dedicato e misura la dimensione JSON e gzip e i tempi di lettura locale con tre menù popolati. Il controllo browser modifica esclusivamente i dati in memoria, quindi riavviare l’API prima di ripeterlo o di presentare la demo. Le schermate di collaudo si trovano in `supabase/.temp/multi-menu`. Su altre postazioni indicare i percorsi delle dipendenze demo esistenti con `SWM_DEMO_PGLITE`, `SWM_DEMO_PLAYWRIGHT`, `SWM_DEMO_CHROME` e `SWM_DEMO_PDF_TOOLS`. L’adattatore HTTP simula le risposte Data API. La verifica su PostgREST reale resta parte del collaudo su uno staging autorizzato.
