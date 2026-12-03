# Demo locale SuPeR Smart Service App · Fase 8.3

[Login Smart Service](http://127.0.0.1:3083/servizio/login) con `calici@example.test` e `Calici-Demo-82!`. La demo riusa i dati isolati di [Smart Glass Pricing](../smart-glass-pricing/README.md). Il database PGlite è in memoria e il login è simulato. Il riavvio del backend demo ripristina i dati iniziali.

Avviare dalla radice del progetto in una prima console.

```powershell
$env:SWM_DEMO_API_PORT = '55484'
node supabase/demo/smart-glass-pricing/server.mjs
```

In una seconda console avviare Next con variabili limitate al processo demo.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:55484'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'glass-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY = 'glass-demo-server'
$env:NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:3083'
npm.cmd run build
npm.cmd run start -- --port 3083
```

In una terza console eseguire il collaudo browser. Riavviare il backend demo tra i due test perché entrambi modificano le referenze fittizie.

```powershell
node supabase/demo/smart-service-app/browser.mjs
$env:SWM_DEMO_ROOT = 'http://127.0.0.1:3083'
$env:SWM_DEMO_API = 'http://127.0.0.1:55484'
node supabase/demo/smart-glass-pricing/browser.mjs
```

Il collaudo verifica gli asset dal server, il perimetro del manifest, il prompt simulato, l’assenza di service worker e cache applicativa, il blocco offline, il recupero dopo una risposta di salvataggio persa, il cambio di versione con una bozza aperta e la navigazione indietro dopo il logout.

## Collaudo su telefoni reali

Usare una preview HTTPS autorizzata con backend di test isolato. Installare da Chrome Android e Safari iPhone. Verificare che l’icona rispetti il ritaglio del sistema, che l’app si apra standalone, che la proposta di installazione scompaia e che accesso, riapertura, logout e navigazione indietro funzionino. Provare avvio a freddo senza rete, disconnessione a pannello aperto, interruzione durante un salvataggio e ripresa dopo un secondo deploy, sia con sia senza una bozza. Confermare che le carte pubbliche e il gestionale non espongano il manifest Smart Service.
