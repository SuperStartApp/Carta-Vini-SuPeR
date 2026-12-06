# Demo locale Smart Formula · Fase 8.5

La demo usa PostgreSQL in memoria (PGlite) con dati fittizi e un adattatore HTTP e di login limitato a loopback. Il riavvio dell’API ripristina i dati iniziali.

- [Carta pubblica, Breakfast](http://127.0.0.1:3085/r/osteria-dimostrativa?sezione=45000000-0000-4000-8000-000000000841), con Caffetteria alla carta, Colazione italiana a 12 € e Colazione americana a 20 €. La Caffetteria include un prezzo realmente pari a zero. Le formule includono portate con prezzi memorizzati e con prezzo assente.
- [Gestionale SuPeR](http://127.0.0.1:3085/login), account `studio@example.test`. Dopo il login aprire [Menù](http://127.0.0.1:3085/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=menu), [Print Studio](http://127.0.0.1:3085/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=print) o [Export Studio](http://127.0.0.1:3085/admin/ristoranti/45000000-0000-4000-8000-000000000061?tab=export) e selezionare **Breakfast**.
- [Smart Service](http://127.0.0.1:3085/servizio/login), account `calici@example.test`. Aprire **Menù** o **Abbinamenti** e selezionare **Breakfast**.

Password comune della demo `Calici-Demo-82!`.

## Avvio in PowerShell

```powershell
$env:SWM_DEMO_SMART_FORMULA='1'
$env:SWM_DEMO_API_PORT='55487'
node supabase/demo/smart-glass-pricing/server.mjs
```

In una seconda console, dalla radice del progetto.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:55487'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='glass-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY='glass-demo-server'
$env:NEXT_PUBLIC_APP_URL='http://127.0.0.1:3085'
npm.cmd run dev -- --port 3085
```

## Collaudo

```powershell
node supabase/demo/smart-formula/check.mjs
node supabase/demo/smart-formula/browser.mjs
```

Il test browser cambia esclusivamente i dati in memoria. Riavviare l’API prima di ripeterlo o consegnare la demo. Per percorsi degli strumenti già usati dalle demo vedere [Smart Multi Menu](../multi-menu/README.md). Il browser usa la Data API simulata. Per la prova concorrente nativa, inizializzare un cluster vuoto in `supabase/.temp/smart-formula-pg` e avviare PostgreSQL su `127.0.0.1:55488`. Impostare `SWM_DEMO_SMART_FORMULA=1` e `SWM_DEMO_PSQL` al binario locale, poi eseguire `node supabase/demo/smart-glass-pricing/concurrency.mjs`.
