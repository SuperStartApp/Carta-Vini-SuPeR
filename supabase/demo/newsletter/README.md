# Demo locale Newsletter Studio

La demo usa tre ristoranti e dati fittizi. Postgres gira in memoria con PGlite. Un server HTTP su loopback simula il trasporto Supabase e Auth. RLS, iscrizione, revoca ed export sono eseguiti da Postgres. I dati si rigenerano al riavvio.

| Ristorante | Carta | Raccolta iniziale |
| --- | --- | --- |
| Osteria Dimostrativa | [Carta](http://127.0.0.1:3081/r/osteria-dimostrativa) · [Degustazione](http://127.0.0.1:3081/r/osteria-dimostrativa/speciali/degustazione) | Attiva |
| Enosteria del Gallo | [Carta](http://127.0.0.1:3081/r/enosteria-del-gallo) | Attiva |
| Locanda Dimostrativa | [Carta](http://127.0.0.1:3081/r/locanda-demo) | Disattivata, con un consenso storico |

Accedere al [gestionale locale](http://127.0.0.1:3081/login) con `studio@example.test` e `Newsletter-Demo!`. Il primo ristorante contiene due pagine di risultati e un contatto revocato. L’indirizzo `condivisa@example.test` è presente nei primi due ristoranti.

## Avvio

Il collaudo usa PGlite e Playwright Core disponibili separatamente dall’app. Su un’altra postazione, indicare con `SWM_DEMO_PGLITE` e `SWM_DEMO_PLAYWRIGHT` i percorsi dei pacchetti installati a parte. `SWM_DEMO_CHROME` permette di indicare l’eseguibile Chrome.

Dalla radice del progetto, prima console.

```powershell
node supabase/demo/newsletter/server.mjs
```

Seconda console, con valori limitati al processo di sviluppo.

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:55481'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'newsletter-demo-public'
$env:SWM_SUPABASE_ADMIN_KEY = 'newsletter-demo-server'
$env:NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:3081'
npm.cmd run dev -- --port 3081
```

Terza console.

```powershell
node supabase/demo/newsletter/check.mjs
node supabase/demo/newsletter/browser.mjs
node supabase/demo/special-menus/check.mjs
```

Il test browser cambia impostazioni e iscrizioni del database in memoria. Riavviare il server HTTP prima di ripeterlo. Gli screenshot finiscono in `supabase/.temp/newsletter`. La demo controlla il contenuto del CSV e la copia simulata nel browser. Per Excel usare **Dati → Da testo/CSV** con la colonna `Email` di tipo **Testo**. Per Benchmark usare il CSV originale e mappare `Email` sul campo indirizzo email.
