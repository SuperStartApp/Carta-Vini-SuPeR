# Stato del progetto

## Smart Formula · Fase 8.5

- Rilascio applicativo `1b7f8b2` su `main`, verificato su Vercel Production (`dpl_7U7bYQGKo31kzYYKMmDUGsUmqE7K`). Le tre carte ufficiali rispondono HTTP 200. Confronto della RPC prima e dopo il deploy positivo per menù ordinari, prezzi e vini. L’unica differenza osservata riguardava la comparsa dell’Americano nella Drink List del Virgilio. Nessuna scrittura o attivazione di formule effettuata durante il rilascio.
- In produzione verificati i link delle sezioni pubbliche, i Menù Speciali dove pubblicati, le protezioni anonime Smart Service, Print, Export e Newsletter Studio, il manifest PWA e le quattro icone. Salvataggi autenticati, concorrenza, PDF e XLSX con formule sono stati verificati con dati isolati.

- Implementazione locale. Le formule riusano le categorie dei menù ordinari. Prezzi individuali preesistenti preservati. Disattivazione e spostamento verso categorie ordinarie protetti se manca il prezzo individuale. Lo zero esplicito torna visibile nel menù alla carta.
- Verificati 8 controlli post-installazione, conservazione della proiezione 8.4 prima dell’attivazione, rollback della migrazione in caso di errore e due ordini concorrenti di disattivazione e inserimento su PostgreSQL nativo.
- Collaudo Chrome superato per ricerca e traduzioni, singola RPC pubblica, PDF pubblicato e in bozza, XLSX, sospensione e riattivazione in Smart Service, aggiornamento rapido, duplicazione e disattivazione nel gestionale. Superati lint, typecheck, build e controllo Git.
- Collaudo funzionale approvato da SuPeR. La revisione finale ha confermato 8/8 verifiche SQL e la protezione concorrente durante lo spostamento di una portata senza prezzo, anche con isolamento `REPEATABLE READ`.
- SuPeR ha installato la migrazione sul Supabase ufficiale con 8/8 controlli positivi e ha approvato il collaudo grafico, funzionale e SQL. Il frontend 8.4 ha superato la suite browser con schema 8.5 e formule disattivate in ambiente isolato. Rilascio su main autorizzato.
- [Demo isolata](supabase/demo/smart-formula/README.md), [verifica SQL](supabase/verify/20261206000000_swm_smart_formula.sql) e [procedura di rilascio e recupero](MIGRATION_GUIDE.md#smart-formula--fase-85).

## Smart Multi Menu · Fase 8.4

- Rilascio applicativo `c19e2dd` pubblicato su `main` e verificato su Vercel Production (`dpl_6boVjDSS66fxyBUVjbTGaTs6668L`). Le tre carte ufficiali rispondono HTTP 200 sugli URL canonici dei QR. Verificati i link storici alle sezioni e i link diretti ai menù pubblicabili.
- Sul dominio ufficiale verificati redirect di Smart Service e Newsletter Studio, rifiuto anonimo dei download Print, Export e Newsletter, rifiuto anonimo delle letture riservate, manifest PWA e quattro icone identiche al rilascio. La navigazione multiristorante autenticata e la protezione delle bozze sono state collaudate in Chrome su un database isolato.

- Collaudo grafico e funzionale della carta pubblica e della creazione dei menù approvato da SuPeR. Il predefinito assorbe le categorie esistenti conservando gli ID, i piatti, i prezzi, gli allergeni e gli abbinamenti. Gestionale, pubblico, Smart Service, PDF e XLSX gestiscono il menù come selezione indipendente.
- In demo, Chrome ha verificato l’apertura diretta IT/EN, una sola chiamata pubblica, il ritorno dal vino, la creazione e la disattivazione di un menù, categorie omonime, salvataggi e bozze, selezione multiristorante, paginazione SQL, PDF combinato e in bozza ed esportazione filtrata. Verifiche SQL 10/10 e sei attese per lock osservate su due connessioni PostgreSQL native.
- Superati lint, typecheck, build e `git diff --check`. Superati i controlli SQL di Smart Glass Pricing, Newsletter Studio e Menù Speciali e il collaudo browser di Smart Glass Pricing con lo schema 8.4.
- Misura isolata su 332 piatti disponibili in tre menù. La risposta ordinaria è circa 141 kB in JSON e 12 kB gzip. Mediana locale di circa 10 ms su dieci letture PGlite. I valori non includono il trasporto remoto.
- Revisione SQL finale in ambiente isolato. Confrontati i dati preesistenti e la proiezione pubblica precedente. Un errore introdotto prima di `COMMIT` ha annullato schema, trigger e backfill. Confermata l’integrità delle righe Auth simulate e di una tabella estranea di prova.
- Sul frontend del commit `6c6acda` e con schema 8.4 isolato verificati carta ordinaria, Menù Speciali, creazione di una categoria con il salvataggio precedente, Smart Service Menù e Abbinamenti, PDF e XLSX.
- [Demo isolata](supabase/demo/multi-menu/README.md), [verifica SQL](supabase/verify/20261205000000_swm_multi_menu.sql) e [guida al trasferimento](MIGRATION_GUIDE.md#smart-multi-menu--fase-84). SuPeR ha installato la migrazione sul Supabase ufficiale e confermato 10/10 controlli post-installazione e approvazione grafica, funzionale e SQL. La suite browser Smart Glass Pricing è passata per intero sia sul frontend precedente sia sulla 8.4 contro lo schema migrato. Verificate cancellazione del prezzo e gestione della scheda amministrativa obsoleta. Rilascio su main autorizzato.

## Fasi 7.1–7.3 · Menù Speciali e Print Studio

- Pubblicate con `29bcef9`. Vercel Production riuscito. Le tre carte canoniche rispondono HTTP 200, senza occasioni pubblicabili. Verificati in Chrome mescita, abbinamenti e Drink List dove presenti. Gli accessi anonimi alle RPC amministrative controllate, alle tabelle riservate e alle RPC Smart Service e Smart Pairing sono respinti. Gli endpoint Print ed Export rispondono HTTP 403 applicativo. La prova PDF autenticata in produzione resta a cura di SuPeR.
- Collaudo funzionale, grafico e PDF approvato. L’amministratore ha installato manualmente `20261129000000_swm_special_menus.sql` sul Supabase ufficiale e ha confermato 7/7 controlli post-installazione. Pubblicazione autorizzata.
- Verifica SQL isolata 7/7. Confermati forma della risposta preesistente con l’unico booleano aggiunto, RLS, isolamento tra ristoranti, finestre di pubblicazione, revisione, duplicazione e blocco dell’eliminazione di un vino referenziato.
- Chrome con viewport smartphone e desktop ha verificato quattro sezioni, caricamento a richiesta, IT/EN, allergeni, prenotazioni, link diretti, editor richiudibile e regressioni su Menù, Drink, Print Studio ordinario ed Export Studio.
- Print Studio 7.3 verificato in build locale. Cinque PDF di prova, compreso Natale multipercorso con QR decodificato, singolo percorso EN, degustazione, occasione scaduta in bozza senza QR e degustazione estesa di tre pagine con 36 portate. Logo HTTPS simulato, rendering e decodifica reali. Download anonimo respinto e combinazione cross-ristorante respinta.
- Inventory, Margins, Analytics e Wine Intelligence restano in standby.

## Fase 6.2 · Print Studio B semplificata

- Fasi 6.1 e 6.2 pubblicate con `520c0be`. Vercel Production riuscito. Le tre carte canoniche rispondono HTTP 200 e il collaudo in Chrome ha confermato tab Calici, Menù, Drink List, abbinamenti, footer e Instagram dove presenti. Entrambi i login sono raggiungibili e le rotte riservate rimandano al login corretto. Le RPC Smart Service e Smart Pairing verificate negano l’accesso anonimo con HTTP 401.
- I POST anonimi a `/admin/print` e `/admin/export` restituiscono HTTP 403 applicativo. L’handler PDF con React-pdf e Sharp si carica sul runtime Node.js Vercel, con risposta `no-store`. Il download autenticato, il recupero effettivo del logo e le misure di produzione restano da verificare con un account SuPeR esistente, seguendo la procedura nel README.

- Collaudo manuale definitivo e pubblicazione delle fasi 6.1 e 6.2 approvati. Sezioni singole o combinate, IT/EN, logo e colori, titoli per download, descrizioni, legenda, Smart Pairing e QR. Nessuna migrazione o nuova variabile d’ambiente. Inventory, Margins, Analytics e Wine Intelligence in standby.
- In Chrome con dati e host logo simulati, verificati PDF singoli e combinati, lingua, fallback, prezzi, allergeni, modalità Smart Pairing, visibilità, bozza, risposta al logo non raggiungibile e rifiuto anonimo e Smart Service. QR decodificato dal PDF rasterizzato. Verificato il download XLSX esistente.
- Campioni da 100, 500 e 1.000 referenze completi, con 7, 29 e 56 pagine generate in 0,68 s, 1,27 s e 1,97 s dal clic al download nella build locale. Picco cumulativo di memoria residente del processo Next.js di circa 421 MiB durante la sequenza.
- Ultima rifinitura verificata. Interruzione facoltativa tra le sezioni, legenda compatta a fine documento, etichetta abbinamenti IT/EN e allergeni corretti nei soli dati di prova. Nuovi campioni completi da 100, 500 e 1.000 referenze, in 7, 29 e 55 pagine e 0,53 s, 1,32 s e 2,05 s. Picco cumulativo di circa 393 MiB di memoria residente Next.js. Verificati 3 casi logo accettati e 19 rifiutati con DNS e trasporto simulati e Sharp reale. Audit npm delle dipendenze di produzione senza vulnerabilità segnalate.

## Fase 6.1 · Print Studio

- Motore e grafica approvati. Primo PDF Carta vini in italiano, A4 verticale, con download amministrativo su richiesta tramite React-pdf 4.9.2. Nessuna modifica a schema, RPC, ambiente o Auth.
- Collaudo dalla build Next.js locale con dati isolati. Campioni da 100, 500 e 1.000 referenze completi, con rispettivamente 7, 29 e 56 pagine e circa 14, 53 e 101 kB. Tempi osservati dal clic al download di 0,93 s, 5,74 s e 19,00 s. Verificati prezzi, margini, numerazione e assenza di schede spezzate. Controllati il rifiuto del download anonimo e Smart Service e l’esclusione dei vini sospesi dalla bozza.
- Rifinitura grafica collaudata in locale. Intestazione principale centrata, testatina con contesto nelle pagine seguenti, cantine più evidenti, prezzi e dati della referenza più leggibili, nomi senza sillabazione automatica. Confermati ordine geografico, tutte le 1.600 referenze e paginazione invariata. Campioni rigenerati da circa 23, 97 e 189 kB in 0,79 s, 1,44 s e 2,23 s dal clic al download.

## Fase 5.5 · Smart Pairing

- Pubblicata con `6b83f13` e deploy Vercel riuscito. Collaudo manuale approvato. L’amministratore ha installato `20261128000000_swm_smart_pairing.sql` sul Supabase ufficiale e confermato 6/6 controlli post-installazione.
- Le tre carte canoniche rispondono HTTP 200 senza redirect. La RPC pubblica restituisce cinque abbinamenti Bottiglia per Wine Art, due per il Gallo e nessuno per il Virgilio. In Chrome verificati a campione i prezzi Bottiglia e il ritorno al piatto. Verificati anche i tab Calici e Drink List dove presenti. Calice ed Entrambi restano collaudati in isolamento poiché assenti dai dati pubblici osservati.
- Le RPC operative di lettura, salvataggio 5.5 e salvataggio legacy negano l’accesso anonimo con HTTP 401. Entrambi i login sono raggiungibili, le rotte riservate rimandano al login corretto e il POST di export anonimo restituisce HTTP 403. Restano eventuali controlli autenticati in sola lettura sui selettori e sulle colonne del workbook.
- In PostgreSQL isolato, 6/6 controlli strutturali. Verificati default Bottiglia, modalità miste, sospensione e riattivazione, prezzi aggiornati, revoca, isolamento, storico e conflitti sulla sola modalità.
- In Chrome con API isolate verificati i due pannelli, la carta IT/EN, il ritorno al piatto, i Calici nascosti, la sospensione e riattivazione della mescita e il workbook Export Studio. Verificate anche le regressioni su Drink List, QR Studio e la disponibilità del pannello Account Manager. Lint, typecheck, build e `git diff --check` superati.

## Fasi 5.2 e 5.4 · Abbinamenti ed Export Studio

- Pubblicate con `47afa4d`, dopo il collaudo manuale di Abbinamenti, Export Studio e indicatore. L’amministratore ha installato `20261127000004_swm_service_pairings.sql` sul database ufficiale e confermato 5/5 controlli e `Max Rows` pari a 1.000. Export Studio non richiede migrazioni. I link canonici del pannello ristoratore sono nella scheda Smart Service anche senza account associati.
- Deploy Vercel riuscito. In Chrome le tre carte ufficiali hanno risposto HTTP 200 senza redirect. Verificati Calici, Menù, Drink List e abbinamenti dove presenti, oltre a footer bilingue e Instagram. Entrambi i login rispondono. Gestionale, QR Studio e area Smart Service rimandano al rispettivo login. Le tre RPC 5.2 hanno negato accesso anonimo con HTTP 401.
- Il POST `/admin/export` ha restituito HTTP 403 applicativo con `no-store` su Vercel, confermando il caricamento dell’handler Node.js che importa ExcelJS. Il download autenticato va confermato da un amministratore SuPeR, senza scritture. Con un operatore già autorizzato verificare la lettura del tab Abbinamenti e l’indicatore. Le prove di scrittura restano quelle isolate.
- In PostgreSQL isolato, 5/5 controlli strutturali e prove su zero, uno e due vini, rimozione, concorrenza, revoca, isolamento, accesso anonimo e credenziali non valide, storico e carta pubblica.
- Chrome con API isolate ha confermato salvataggio, sostituzione, rimozione, revoca con sessione aperta, esportazione completa e parziale, protezione del download e regressioni di Account Manager, area operativa, carta pubblica e QR Studio. Il file dimostrativo di 11 fogli è stato aperto anche in Microsoft Excel. Il test con 12.000 vini e vista Calici ha generato circa 1,31 MB.
- Verifica prestazionale in Chrome con API isolate. A freddo in sviluppo, login visibile in 2,73 s e accesso a Vini in altri 0,99 s dopo l’invio. Nella build locale, rispettivamente 0,13 s e 0,14 s. Mediane a caldo su tre passaggi per modulo, nell’ordine Vini, Calici, Menù, Drink, Abbinamenti. Sviluppo 154, 154, 158, 156, 172 ms. Build locale 30, 25, 23, 24, 24 ms. Con 40 ms artificiali per chiamata backend, la build passa a 321, 314, 310, 300, 322 ms. Nessun ricaricamento completo o prefetch dei tab osservato.
- Durante il cambio tab compare il nome del nuovo modulo in caricamento, mentre l’elenco precedente viene nascosto e il tab precedente perde l’indicazione di selezione. Verificati tutti e cinque i tab in Chrome con latenza simulata, anche tramite tastiera su Abbinamenti. Il mock ha registrato le stesse sei chiamate per passaggio e nessuna a riposo. Superate le regressioni su Account Manager, Smart Service, carta pubblica, QR Studio ed Export Studio.
- SuPeR Inventory, Analytics e Wine Intelligence in standby.

## Fase 5.3 · Smart Service Account Manager

- Pubblicata con il rilascio `79d1a3e`. Vercel ha confermato il deploy. L’amministratore ha applicato manualmente `20261127000003_swm_service_accounts.sql` al Supabase ufficiale e confermato 5/5 controlli. La configurazione della Secret key dedicata in Vercel Production è attestata dall’amministratore.
- In produzione, Chrome ha verificato le tre carte canoniche con HTTP 200 senza redirect. Controllati Calici dove presenti, Menù, Drink List, abbinamenti, footer IT/EN e Instagram. Entrambi i login sono raggiungibili e gestionale, QR Studio e rotte operative protette rimandano al login corretto. Le letture anonime del registro, dello stato password e della proiezione email 5.3 sono state respinte con HTTP 401, come le letture operative e dello storico già protette.
- Manuali aggiornati per [database](DATABASE.md), [ambienti](ENVIRONMENT.md), [migrazione](MIGRATION_GUIDE.md), [disaster recovery](DISASTER_RECOVERY.md) e [sicurezza](SECURITY.md).
- Verificati 5/5 controlli strutturali e l’isolamento SQL, inclusi rollback dell’associazione, blocco delle RPC durante il cambio password e rifiuto dei token precedenti. In Chrome con Auth simulata verificati creazione, email duplicata, compensazione dopo errore, primo accesso, reset multiristorante, revoca per singolo locale, accesso manuale via UUID e regressioni di Calici, Menù, abbinamenti, Drink List e QR Studio. Lint, typecheck e build superati.
- Primo collaudo reale confermato dall’amministratore per creazione, generazione delle credenziali, cambio password e accesso dopo l’abilitazione dell’associazione. Il reset reale e la revoca dei token precedenti richiedono ancora un collaudo dedicato.

## Fase 5.1 · Disponibilità operativa Smart Service

- Pubblicata con il rilascio `d145f14`. Vercel riuscito. In produzione entrambi i login rispondono e le rotte riservate, incluso QR Studio e il tab amministrativo Smart Service, rimandano al login corretto. RPC operative di lettura e storico negano l'accesso anonimo. Le tre carte canoniche rispondono HTTP 200. Verificati Calici su Wine Art (2) e Gallo (3), assenza del tab al Virgilio, Menù e abbinamenti dove presenti, Drink List del Gallo, footer e Instagram.
- Migrazione e rilascio non attivano locali. La rilettura delle configurazioni effettive, la consultazione dello storico e anteprima ed export QR richiedono una sessione SuPeR. Elenco operativo, cambi di disponibilità e revoca in produzione richiedono un account reale autorizzato e un collaudo dedicato.
- Collaudo grafico e funzionale locale approvato. Disponibilità operativa per Vini, Calici, Menù e Drink con ricerca, filtri, contatori, pagine da 25 e salvataggio per referenza. I prodotti bloccati e le sospensioni non originate da Smart Service restano riservati a SuPeR.
- Su PostgreSQL isolato, 8/8 controlli strutturali. Verificati transizioni, prezzi e abbinamenti, storico atomico, permessi e revoca con JWT invariato, accessi anonimi e incrociati, scrittura diretta negata e conflitti dello stato atteso anche nei salvataggi SuPeR.
- In Chrome verificati i quattro moduli a 320 px, filtri, protezioni, due schede con stato concorrente, errore di rete, revoca con sessione aperta, storico in amministrazione e regressioni su carta pubblica, abbinamenti, Calici, Menù, Drink List e QR Studio. Lint, typecheck e build superati.
- Migrazione applicata manualmente al Supabase ufficiale con 8/8 controlli confermati. Retention proposta di 90 giorni senza job schedulato.

## Fase 5.0 · Smart Service

- Pubblicata su Vercel con il rilascio `0da20fa`. In produzione i due login sono raggiungibili e le rotte protette rimandano al login di competenza. La RPC operativa e le due tabelle rifiutano l'accesso anonimo. Le tre carte canoniche hanno risposto HTTP 200, con Calici su Wine Art (2) e Gallo (3) e tab assente al Virgilio. Verificati Menù, abbinamenti e Drink List dove presenti, footer e Instagram.
- La migrazione e il rilascio non configurano o abilitano locali. Il controllo delle configurazioni effettive richiede lettura amministrativa. Accesso operativo, revoca e cambio permessi con un account reale restano da verificare in un collaudo autorizzato. La rotta QR Studio è risultata protetta. Anteprima ed export sono stati collaudati nell'ambiente isolato.
- Collaudo grafico e funzionale locale approvato. Login dedicato con sessione separata, selezione dei soli ristoranti autorizzati, permessi informativi e gestione amministrativa di impostazioni e associazioni. Provisioning assistito per UUID Auth verificato.
- Su PostgreSQL isolato, 7/7 controlli strutturali. Verificati accessi diretti con RLS, separazione tra locali, rifiuto delle scritture sui prodotti e revoca, disattivazione e cambio permessi con JWT invariato. Risposta pubblica invariata sulla fixture.
- In Chrome verificati i cinque profili, accessi incrociati, login e logout indipendenti da SuPeR, associazione inizialmente disabilitata, revoca e ripristino con sessione aperta. Verificate anche Carta vini, Calici, Menù, Drink List, footer, Instagram e QR Studio nell'ambiente simulato.
- Migrazione installata manualmente sul Supabase ufficiale con 7/7 controlli post-installazione confermati.

## Fasi 4.10 e 4.11 · SuPeR Vini al calice

- Completate in produzione con il rilascio `492f36f`. Le tre carte canoniche hanno risposto HTTP 200. Vini al calice è l'ultimo tab su Wine Art (2 referenze) ed Enosteria del Gallo (3). Il Virgilio non ha referenze idonee e il tab è assente. Verificati Carta vini, Menù, Drink List dove disponibile, abbinamenti, footer e Instagram.
- Collaudo grafico e funzionale locale approvato. Pubblicazione su `main` autorizzata. Tab automatico in fondo alla Carta vini, gruppi originali, prezzo calice, ricerca e filtri dedicati. Impostazioni per nascondere il tab e sospendere la mescita mantenendone il prezzo.
- Migrazione applicata manualmente al Supabase ufficiale con 5/5 controlli post-installazione confermati. In PostgreSQL isolato verificati anche la compatibilità del payload, le transizioni di disponibilità e il salvataggio multiristorante con flag esplicito e omesso.
- Verificati in Chrome a 320 e 1280 px gruppi, Champagne, varianti, IT/EN, filtri senza risultati, prezzi nulli, zero e positivi, modifiche, sospensioni e riattivazioni. Verificati Menù e abbinamenti, Drink List, QR Studio, footer, Instagram e blocco di eliminazione dei vini assegnati. Lint, typecheck e build superati.
- Provati in Chrome i tre percorsi di assegnazione con i controlli della mescita: durante la creazione del vino, dal catalogo esistente e dalla scheda del ristorante.
- In sola lettura, la RPC ufficiale non ha restituito categorie manuali equivalenti a Calici nelle tre carte pubbliche. Il controllo riguarda le categorie visibili. Smart Service non è iniziato. Analytics e Wine Intelligence restano in standby.

## Fase 4.9 · Integrità del catalogo vini

- Collaudo locale approvato e pubblicazione su `main` autorizzata. Eliminazione definitiva con conferma esplicita e riepilogo di ristoranti e piatti in caso di blocco. Controllo dei possibili duplicati in creazione e modifica con apertura della scheda esistente e conferma volontaria.
- In PostgreSQL isolato verificati i vincoli del catalogo e il blocco per vini assegnati o abbinati, anche se sospesi. Per il vino libero, rimosse solo scheda e relazioni tecniche. Prezzi, disponibilità e abbinamenti delle schede protette verificati.
- In Chrome con API simulate verificati login, avviso con nome normalizzato, esclusione della scheda corrente, annate e formati diversi, conferma, eliminazione e ricerca. Lint, typecheck e build superati. La fase riusa lo schema esistente e non richiede migrazioni.
- Limite noto non bloccante. Due inserimenti simultanei possono superare il controllo duplicati. Eventuali eliminazioni in produzione sono effettuate manualmente dall'amministratore.

## Fase 4.8 · SuPeR Social & Contact

- Completata in produzione con il rilascio `0afe623`. Deploy Vercel riuscito e controllo in sola lettura su Enoteca Wine Art, Enosteria del Gallo e Ristorante Virgilio Campo de' Fiori. Tutte le carte hanno risposto HTTP 200 sul dominio canonico. Verificati il footer, le tre destinazioni di contatto, le etichette IT/EN e l'assenza del link Instagram quando il campo è vuoto.
- Footer istituzionale con tre contatti SuPeR e profilo Instagram facoltativo per ristorante. Migrazione installata manualmente sul Supabase ufficiale, con 6/6 controlli post-installazione confermati e collaudo grafico locale approvato.
- Su PostgreSQL isolato sono passati 6/6 controlli strutturali, il confronto del payload prima e dopo la migrazione con campo vuoto, la validazione SQL degli URL, la proiezione per i ristoranti pubblicati e la rimozione del profilo.
- Passati lint, typecheck e build. In Chrome su viewport da 320, 390, 768 e 1280 px verificati i contatti IT/EN, le destinazioni esterne, inserimento, modifica e rimozione di Instagram, rifiuto degli URL non validi, presenza condizionale del collegamento nelle tre sezioni e anteprima ed export SVG di QR Studio. Pubblicazione su `main` autorizzata.

## Fase 4.7 · SuPeR QR Studio

- Approvata dopo il collaudo manuale dell'interfaccia, della scansione da smartphone, dell'apertura della carta sul dominio ufficiale da rete mobile e del download. Pubblicazione su `main` autorizzata. Lo slug pubblicato è protetto nell'interfaccia e sul server.
- Lint, typecheck e build superati. In Chrome su viewport da 320 e 1280 px, decodificati 10 export con confronto esatto dell'URL. Verificati dimensioni e pixel del PNG, SVG autonomo, blocco delle origini non ufficiali, contrasto, bozza, carta vuota e salvataggio delle impostazioni. I colori rilevati per Wine Art e Gallo sono disponibili. Il colore del Virgilio richiede la variante nera.
- Anomalia non bloccante del catalogo. In una prova la posizione verticale è tornata al secondo tentativo. Ricerca, filtri e pagina sono stati ripristinati in entrambe le prove.
- La RPC pubblica ha risposto in sola lettura per tutte e tre le carte. L'utente ha confermato l'apertura di `menu.cartavinidigitale.it` da rete mobile e segnalato che la propagazione DNS è ancora in corso sulla propria postazione desktop.

## Roadmap

- **SuPeR Wine Intelligence**. Raccolta delle statistiche, dashboard analitica e reportistica professionale. Sviluppo futuro temporaneamente sospeso.

## Fase 4.5 · 26 novembre 2026

- Wine Boutique 2.0 approvata dopo la valutazione grafica e funzionale locale, comprese le immagini negli abbinamenti. Schede vino con produttore e prezzi nel riepilogo, note a tutta larghezza, ordine geografico SuPeR nella selezione corrente e layout editoriale per Menù e Drink List.
- Dopo la creazione di vini, piatti e bevande il gestionale apre la scheda appena salvata. Verificati in Chrome modifica, apertura di una scheda vuota, conferma delle modifiche non salvate e ripristino dell'elenco con filtri e pagina. Nel catalogo è stata verificata anche la posizione di scorrimento dopo una sequenza di inserimento.
- Verificate le carte dimostrative bordeaux e verde a 320, 360, 390, 430, 768 e 1280 px. Controllati vini con immagine e senza, note lunghe, varianti, campi facoltativi, piatti con nome lungo, allergeni e abbinamenti, Drink List, ricerca, filtri, tastiera e passaggio IT/EN. I testi campionati rispettano il rapporto di contrasto di 4,5:1 anche con colori di prova molto chiari o scuri.
- Lint, typecheck e build superati. Accesso dimostrativo verificato sul servizio locale con API simulate. Il collaudo usa dati sintetici. Script, credenziali dimostrative e configurazione di collaudo sono esclusi dal rilascio. Pubblicazione su main autorizzata.

## Fase 4.4 · 25 novembre 2026

- Nuova assegnazione multiristorante dal catalogo. Preparata la migrazione della sola RPC atomica con verifica strutturale in sola lettura.
- Passati lint, typecheck e build. Su PostgreSQL isolato, 6/6 controlli strutturali e prove di rollback, autorizzazioni, ordinamento e visibilità pubblica. In Chrome verificati creazione senza assegnazioni, singola e multipla, invii concorrenti da due schede, gestione dell'esito incerto, flusso dalla scheda del ristorante e responsive a 320, 390 e 1280 px.
- L'amministratore ha confermato l'installazione della migrazione sul Supabase ufficiale con 6/6 controlli positivi, il collaudo manuale e grafico e l'approvazione del rilascio su `main`.
- Accesso all'ambiente isolato confermato con le credenziali dimostrative. Il precedente 404 di Ristorante Virgilio Campo de' Fiori era dovuto alla mancata attivazione del ristorante. Per un locale pubblicato senza contenuti la pagina mostra il messaggio di carta in aggiornamento.

## Fase 4.3 · 25 novembre 2026

- Catalogo, Carta vini, Menù e Drink List amministrativi organizzati in schede per categoria, con contatori, ricerca, filtri e pagine da 25. Conservazione della vista durante i salvataggi e al ritorno dalla scheda del prodotto.
- Conferma prima di abbandonare modifiche negli elenchi modificabili. Menù e Drink List pubblici con allergeni compatti in riga, pulsanti da almeno 44 × 44 px e dialoghi bilingui esistenti.
- Lint, TypeScript e build superati. Collaudo browser con dati isolati (200 vini, 100 piatti e 50 bevande) da 320 a 1280 px. Verificati ricerca e filtri combinati, ordinamento, paginazione, conservazione della posizione dopo il salvataggio, conferma delle modifiche in corso, allergeni singoli e multipli, legenda e navigazione da tastiera.
- Collaudo locale approvato dall'amministratore, che ha autorizzato il rilascio su `main`. La fase interviene sull'interfaccia e non richiede migrazioni.

## Fase 4.2 · 25 novembre 2026

- Denominazioni, specificazioni e caratteristiche facoltative nel catalogo e nella carta pubblica. I nuovi filtri sono limitati alla categoria attiva e la selezione multipla richiede tutte le caratteristiche scelte.
- Preparata la migrazione `20261125000003_swm_wine_appellations.sql`. Su PostgreSQL isolato verificati i 33 controlli precedenti, le anagrafiche, Anfora inserita solo se assente, l'atomicità, RLS, campi indipendenti e compatibilità con i salvataggi precedenti, Menù e Drink List.
- Lint, TypeScript e build superati. Collaudo Chrome con Auth/API isolate da 320 a 1280 px. Verificati form e suggerimenti, rimozione dei valori, combinazioni dei filtri, ricerca IT/EN, Orange Wine nei Bianchi, abbinamenti e link canonici.
- L'amministratore ha confermato l'installazione della migrazione sul Supabase ufficiale e l'esito positivo di tutti gli 8 controlli post-installazione. Rilascio su `main` autorizzato.
- Verifica in sola lettura della RPC ufficiale per Enoteca Wine Art ed Enosteria del Gallo completata. Entrambe hanno restituito 6 vini e 8 piatti con abbinamenti coerenti. Al momento della verifica i nuovi campi non erano valorizzati nei vini pubblicati. Il generatore dei link ha mantenuto il dominio canonico per entrambi gli slug anche simulando un deployment Vercel.

## Fase 4.1 · 25 novembre 2026

- Drink List con etichette aggiornate, identità Wine Boutique e icone per le categorie riconoscibili.
- L'amministratore ha applicato la migrazione del modello e verificato le nove categorie su Supabase ufficiale. Nomi SQL storici, RPC, RLS e dati già salvati restano invariati.
- Corretta la generazione dei link pubblici. Copia usava l'origine della finestra e apertura usava un percorso relativo. Ora entrambe usano `publicRestaurantUrl`. L'amministratore ha confermato `NEXT_PUBLIC_APP_URL` su Vercel Production.
- Controlli finali superati. In Chrome con Auth/API simulate, il gestionale aperto su un'origine diversa ha copiato e aperto il link canonico di Enosteria del Gallo. Verificati anche copia manuale, stato bozza e rifiuto di configurazioni mancanti, invalide o temporanee in produzione.
- Lint, TypeScript e build superati. Su PostgreSQL isolato verificati i 33 controlli strutturali esistenti, il modello bilingue, l'inizializzazione ripetibile e l'integrità di categorie, bevande, allergeni e risposta RPC preesistenti. Collaudo Chrome a 320, 360, 390, 412, 768 e 1280 px con cocktail, birre, soft drink, distillati e categoria personalizzata.

## Fase 4 · 25 novembre 2026

- Cocktail List con archivio per ristorante, categorie, allergeni facoltativi, stati e ordinamento. Il flag pubblico è disattivato per impostazione predefinita.
- L'amministratore ha applicato la migrazione `20261125000001_swm_cocktail_list.sql` al Supabase ufficiale e confermato 10/10 controlli post-installazione.
- Lint, TypeScript e build superati. In PostgreSQL isolato verificati 23 controlli esistenti e 10 nuovi, rollback, autorizzazioni, isolamento, ordinamento, visibilità e risposta invariata per vino e menù. In Chrome con Auth/API simulate verificati gestionale, ricerca, lingua, allergeni, vista solo cocktail, disattivazione senza perdita dei dati e navigazione delle tre sezioni a 320, 360, 390, 412, 768 e 1280 px.
- Il controllo in sola lettura della RPC ufficiale per Enoteca Wine Art ha restituito 6 vini e 8 piatti, con prezzi, categorie, allergeni e abbinamenti coerenti. La nuova chiave `cocktails` era presente e vuota.
- L'amministratore ha autorizzato il rilascio su `main`, collegato al deploy automatico Vercel. Il collaudo operativo di Cocktail List resta a cura dell'amministratore.

## Fase 3.1 · 25 novembre 2026

- Nel menù pubblico gli allergeni occupano pulsanti compatti con icona e numero, colore del ristorante e area di tocco di almeno 44 × 44 px. La denominazione completa resta disponibile come nome accessibile e nel dialogo bilingue, insieme alla descrizione. Legenda generale e avvertenza restano visibili.
- Lint, TypeScript e build superati. In Chrome, con risposta RPC simulata, verificati 1, 2, 6 e 14 allergeni a 320, 360, 390, 412, 768 e 1280 px, con ritorno a capo su mobile, apertura touch, uso da tastiera e ritorno del focus.

## Fase 3 · 25 novembre 2026

- Tab Menù operativo con schede piatto, categorie, allergeni e abbinamenti alla carta del ristorante. Il menù pubblico compare quando ci sono piatti disponibili e conserva la carta vini come vista iniziale quando presente.
- Preparata la migrazione approvata `20261125000000_swm_save_dish.sql` per il salvataggio atomico. Applicazione al Supabase ufficiale a cura dell'amministratore.
- Verificati in PostgreSQL isolato i 23 controlli iniziali, rollback completo, vincoli tra ristoranti, massimo due vini, prezzi correnti, sospensione e riattivazione, ordinamento ed esclusioni pubbliche.
- Lint, TypeScript e build superati. Collaudo browser su PostgreSQL isolato con Auth/API simulate a 320, 360, 390, 412, 768 e 1280 px. Verificate creazione e modifica, allergeni, duplicazione, eliminazione, filtri di ricerca del pubblico, legenda, cambio lingua e navigazione dal piatto al vino e ritorno.

## Restyling Wine Boutique · 24 novembre 2026

- Aggiornata la carta pubblica con identità avorio, schede vino, intestazione bilingue compatta, gerarchia geografica, tab con icone e filtri con conteggio e selezioni rimovibili.
- Verifica sulla RPC ufficiale di Enoteca Wine Art. L'amministratore ha confermato che il Gavi Marne Bianco era privo di associazioni di affinamento. Il Nebbiolo Rosalba mostra «In Acciaio» nei Rosé e il Tavoleto «In Tonneau di Rovere» nei Rossi, anche su Vercel. Il form legge le associazioni da `swm_wine_aging`. Un collaudo isolato su un vino esistente ha verificato salvataggio con `swm_save_wine`, ricaricamento del form, persistenza di due metodi e visualizzazione pubblica.
- La carta di produzione su Vercel ha risposto con `Cache-Control: private, no-cache, no-store` e `X-Vercel-Cache: MISS` durante il controllo precedente al rilascio Wine Boutique. Vercel avvia la pubblicazione automaticamente dai push su `main`.
- Lint, TypeScript e build di produzione superati. Verifica browser a 320, 360, 390, 412, 768 e 1280 px con filtri, focus, lingua, tab persistenti e layout senza immagine.

## Fase 2 e prima pubblicazione di prova · 24 novembre 2026

- Migrazione iniziale applicata e verificata sul progetto ufficiale dall'amministratore con 23/23 controlli positivi.
- Implementati accesso amministrativo, dashboard, catalogo, cantine, anagrafiche, scheda ristorante, assegnazioni, ordinamento categorie e prima carta vini pubblica bilingue.
- L'ambiente locale è collegato al Supabase ufficiale. Il README descrive le variabili richieste, l'abilitazione dell'account SuPeR e la configurazione manuale di Vercel. Il repository include il solo modello `.env.example`.
- Lint, TypeScript e build di produzione superati. Su PostgreSQL isolato sono passati i 23 controlli iniziali e le prove di atomicità, rollback, autorizzazioni e pubblicazione della nuova migrazione.
- Collaudo browser mobile superato su Next.js con PostgreSQL locale e Auth/API simulate. Verificati login, rifiuto di un account privo del booleano, creazione rapida delle anagrafiche, salvataggio vino e ristorante, assegnazione con prezzi precompilati, consultazione pubblica IT/EN, ricerca, sospensione e logout.
- Entrambe le migrazioni sono applicate e verificate sul progetto ufficiale. Il collaudo reale di accesso, inserimento di vini e cantine e pubblicazione è riuscito con la carta di Enoteca Wine Art (`/r/enoteca-wine-art`).
- Restyling approvato con bottiglie affiancate, dettagli sempre visibili, palette del ristorante e tab persistenti. Verificati layout a 320, 390 e 1280 px, ricerca, cambio lingua e recupero dello spazio con immagine assente. Sulla carta ufficiale, la RPC espone l'affinamento del Nebbiolo e un elenco vuoto per il Gavi.
- Prima pubblicazione di prova approvata sul branch `main` di [Carta-Vini-SuPeR](https://github.com/SuperStartApp/Carta-Vini-SuPeR).

## Fase 1B · 24 novembre 2026

- Consolidata la migrazione iniziale con nazioni, regioni, cantine e ordinamento indipendente delle categorie vino. Popolamento iniziale con Italia, 20 regioni italiane e nove categorie menù bilingui per ogni nuovo ristorante.
- La RPC espone soltanto elementi disponibili dello slug pubblicato. Gli abbinamenti sono filtrati sulla stessa carta. La cancellazione di categorie menù con piatti è bloccata.
- Migrazione e query di verifica eseguite su PostgreSQL locale isolato tramite PGlite con ruoli e JWT Supabase simulati. Superati 23 controlli strutturali e le prove funzionali su ordinamento, pubblicazione, permessi, isolamento e vincoli. Lint, TypeScript e build superati.
- Aggiornate le specifiche dei tab, dei filtri e dell'autocomplete in [PROJECT.md](PROJECT.md). Lo sviluppo delle interfacce è previsto nella fase successiva.

## Fase 1 · 24 novembre 2026

- Base Next.js 16.4.6 con App Router, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Lucide e SDK Supabase. Git inizializzato localmente su `main`.
- Pagina di avvio in italiano su [127.0.0.1:3000](http://127.0.0.1:3000), verificata con risposta HTTP 200 e titolo atteso.
- Lint, verifica TypeScript e build di produzione superati con Node.js 24.15.0, npm 11.12.1 e Git 2.54.0 su Windows.
- ESLint 9.39.5 è deprecato su npm. È mantenuto per la compatibilità dichiarata dai plugin React, JSX accessibility e import distribuiti con `eslint-config-next`.
- Proposta in [PROJECT.md](PROJECT.md). La migrazione e la query di verifica sono state eseguite su PostgreSQL isolato tramite PGlite, con ruoli e JWT Supabase simulati. Superati 15 controlli strutturali e le prove su accesso, pubblicazione, prezzi, vincoli degli abbinamenti e rimozione dalla carta.
- Supabase remoto intatto. Le credenziali d'ambiente saranno configurate quando inizierà l'integrazione.

## Prossimi passi

1. Applicare la migrazione della fase 3 e collaudare la creazione di piatti sul Supabase ufficiale.
2. Pianificare il QR Code in una fase successiva.


## Smart Service Multi-Restaurant Experience – Fase 8.3.1

- Implementazione locale. Con più locali, Smart Service apre la selezione senza letture operative. Il passaggio tra selezione e pannello usa navigazioni documentali e un contesto di bozze distinto per locale. Con una sola associazione il pannello si apre direttamente.
- In Chrome mobile la build precedente resta sulla selezione quando si trattiene la risposta RSC. La nuova navigazione è stata verificata senza RSC al cambio locale, anche con il blocco di quel trasporto simulato. Il riscontro del malfunzionamento originale sulla PWA installata resta da confermare sul dispositivo reale.
- [Demo multiristorante](supabase/demo/smart-service-app/multi-restaurant.md) su porta 3084. SuPeR ha approvato la grafica e il rilascio con il login privo del contatto WhatsApp. Il recupero credenziali resta nel gestionale SuPeR. Il collaudo definitivo sulla PWA già installata è a cura di SuPeR.
- Pubblicata su `main` con `901d77a`. [Deploy Vercel](https://vercel.com/danieles-projects-f801cfda/carta-vini-super/EtCYwR5BKGM6SWCUTHGcRrAkZkKS) riuscito. Verificata sul dominio ufficiale l’assenza del testo e del link WhatsApp dal login Smart Service. Superati lint, typecheck, build e controllo whitespace Git.
- In Chrome le carte Wine Art, Enosteria del Gallo e Virgilio rispondono HTTP 200. Verificati manifest standalone con avvio e scope `/servizio`, quattro icone identiche agli asset del rilascio e isolamento dalle sezioni pubbliche e dal gestionale. L’accesso anonimo rimanda al login senza creare un cookie operativo. Le RPC protette provate rispondono 401. Le prove multiristorante con account autenticato sono state eseguite sul backend isolato.

## SuPeR Smart Service App – Fase 8.3

- Implementazione locale della PWA Smart Service con manifest dedicato, quattro PNG dal master approvato e invito all’installazione nel login. Il pannello usa la sessione operativa esistente e funziona online senza service worker.
- Chrome locale ha verificato l’isolamento del manifest, i PNG e la safe zone, gli header `no-store`, il blocco offline, la rilettura dopo un salvataggio senza risposta, il rinvio della ricarica con bozze Calici e Abbinamenti e la navigazione indietro dopo il logout.
- [Demo locale](supabase/demo/smart-service-app/README.md) su porta 3083. Il collaudo browser usa rete e cambi di versione simulati. SuPeR ha approvato la grafica e autorizzato il rilascio. Il collaudo dell’installazione nativa su Android e iPhone reali è a cura di SuPeR.
- Pubblicata su `main` con `fe1e186`. [Deploy Vercel](https://vercel.com/danieles-projects-f801cfda/carta-vini-super/EaCPQdAu4ZPThYmjnpz2mZrqE8Sk) riuscito. Sul dominio ufficiale il manifest e le quattro icone rispondono HTTP 200. Verificati nome, modalità standalone, start URL, scope, dimensioni PNG e corrispondenza byte per byte con gli asset del rilascio. L’endpoint versione risponde con l’identificativo Vercel e `no-store`.
- In Chrome le carte Wine Art, Enosteria del Gallo e Virgilio rispondono HTTP 200. Carte, Menù, Drink List, Menù Speciali e login del gestionale sono privi dei metadati PWA Smart Service. Nel profilo anonimo non risultano service worker registrati né voci in Cache Storage.
- Le rotte operative anonime rimandano al login Smart Service con `no-store` e la visita anonima non emette il cookie operativo. Il gestionale rimanda al proprio login. Le RPC operative verificate rispondono 401. Print Studio, Export Studio ed export Newsletter negano l’accesso anonimo con 403. Accesso autenticato e navigazione indietro dopo il logout sono stati verificati con credenziali dimostrative sul backend isolato.

## Smart Glass Pricing – Fase 8.2

- L’amministratore ha applicato la migrazione `20261203000000_swm_smart_glass_pricing.sql` al Supabase ufficiale e confermato 7/7 esiti TRUE, oltre al collaudo grafico e funzionale. Autorizzata la pubblicazione su `main`.
- Pubblicata su `main` con `3ff5a00`. Il [deploy Vercel](https://vercel.com/danieles-projects-f801cfda/carta-vini-super/8rG8FhWijkF7nSmyyr9Y6uAdr5HM) è riuscito. In Chrome le tre carte ufficiali hanno risposto HTTP 200 senza redirect. Il tab Calici corrispondeva alla proiezione pubblica, con due calici a Wine Art e nessuno al Gallo e al Virgilio. Verificati cambio lingua, abbinamenti e Drink List dove presenti, e la visibilità dei Menù Speciali.
- In produzione le rotte protette rimandano al rispettivo login, le RPC e le tabelle riservate provate negano l’accesso anonimo (401) e Print Studio, Export Studio ed export Newsletter rispondono 403. Newsletter respinge una richiesta non valida con 400 prima della RPC. Il default del permesso è confermato dal controllo ufficiale dello schema. Il confronto concorrente SuPeR è nel commit distribuito ed è stato provato con due sessioni PostgreSQL isolate. Il collaudo in produzione non ha eseguito salvataggi autenticati o inserito dati dimostrativi.

- Implementati editor con salvataggio esplicito, ricerca e filtro **Senza prezzo**, bozze locali e autorizzazioni indipendenti in Calici. Aggiornato il salvataggio SuPeR con confronto del prezzo iniziale dell’assegnazione.
- Revisione pre-installazione. Le referenze senza prezzo, il contatore e il filtro sono riservati a `can_glass_prices`. Il solo permesso disponibilità mantiene l’elenco con prezzi positivi. Verificato che SuPeR confronta il prezzo nella stessa istruzione SQL che aggiorna l’assegnazione.
- Superati i sette controlli in sola lettura e il collaudo SQL su dati isolati. Verificati quattro lock con connessioni PostgreSQL indipendenti, per la cancellazione del prezzo e Smart Pairing, e per i salvataggi concorrenti di SuPeR e ristoratore.
- Collaudo Chrome a 375 px superato per bozze, filtri, tutti i profili, revoca, flusso prezzi, tab pubblico, PDF pubblicato e in bozza, XLSX con abbinamenti e iscrizione Newsletter. La consultazione anonima ha eseguito una sola chiamata a `swm_public_menu`. Superate anche le regressioni SQL Newsletter e Menù Speciali.
- La [demo locale](supabase/demo/smart-glass-pricing/README.md) include i quattro profili di permessi, il gestionale e la carta pubblica. I dati della demo sono confinati al collaudo locale.

## Newsletter Studio – Fase 8.1

- Pubblicata con `cb9ca61`. Vercel Production riuscito. L’amministratore ha installato la migrazione sul Supabase ufficiale e confermato 9/9 controlli post-installazione. Collaudo grafico pubblico e amministrativo approvato.
- Wine Art, Enosteria del Gallo e Virgilio rispondono HTTP 200. Raccolta disattivata su tutte e tre le carte ufficiali, verificata anche nelle due RPC pubbliche. Il default dello schema copre i nuovi ristoranti. Il controllo anonimo riguarda i soli ristoranti pubblicati verificati.
- Newsletter Studio reindirizza al login senza sessione. Download anonimo HTTP 403 e lettura anonima dell’archivio HTTP 401. Una richiesta per uno slug inesistente ha ottenuto HTTP 409 dalla RPC tramite il backend Vercel, confermando l’uso della chiave server-side senza registrare dati. Verificati anche carta vini, menù, Drink List, calici, cambio lingua e protezioni dei flussi Print, Export e Smart Service.
- La [demo locale](supabase/demo/newsletter/README.md) usa tre ristoranti fittizi e un archivio isolato.
