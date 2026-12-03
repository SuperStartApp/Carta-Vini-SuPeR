# Demo locale multiristorante · Fase 8.3.1

[Login Smart Service](http://127.0.0.1:3084/servizio/login). Entrambi gli account usano la password dimostrativa `Calici-Demo-82!`.

| Account | Esperienza |
| --- | --- |
| `multiristorante@example.test` | Tre locali con permessi distinti. Osteria Dimostrativa SuPeR ha cinque moduli, Enosteria del Gallo può modificare i prezzi Calici, Locanda può cambiare la disponibilità dei calici. |
| `calici@example.test` | Un solo locale con accesso diretto all’Osteria Dimostrativa SuPeR. |

Il database PGlite gira in memoria, con dati fittizi e login simulato. Avviare il backend da una prima console.

```powershell
$env:SWM_DEMO_API_PORT = '55485'
node supabase/demo/smart-glass-pricing/server.mjs
```

In una seconda console avviare Next con valori limitati al processo demo.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:55485'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'glass-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY = 'glass-demo-server'
$env:NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:3084'
npm.cmd run build
npm.cmd run start -- --port 3084
```

```powershell
node supabase/demo/smart-service-app/multi-restaurant.mjs
```

Il test usa Chrome desktop e un viewport mobile con touch. Verifica le richieste documentali al cambio locale, nessuna lettura dei moduli dalla selezione, permessi e dati distinti, conferma delle bozze e accesso diretto per un solo locale. Le schermate dimostrative finiscono in `supabase/.temp/multi-restaurant`.

Con la build 8.3 precedente, lo stesso script in modalità `--baseline` può trattenere la risposta RSC e mostrare il blocco del pannello sotto questa condizione controllata. Per confermare la correzione sul dispositivo in cui si è manifestato il problema, aprire la PWA realmente installata, entrare in ciascuno dei tre locali e tornare ogni volta con **Ristoranti**.
