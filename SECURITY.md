# Sicurezza e accessi

| Identità | Accesso |
| --- | --- |
| Visitatore anonimo | Carte pubbliche tramite `swm_public_menu` con filtri di pubblicazione. Letture dirette delle tabelle applicative escluse da grant e RLS. |
| Amministratore SuPeR | Sessione verificata via `auth.getUser()` e `app_metadata.swm_admin === true`. Gestionale, QR, catalogo, configurazione Smart Service, associazioni e storico. Le policy SQL applicano lo stesso claim alle operazioni amministrative. |
| Operatore Smart Service | Sessione separata su `/servizio`, con membership, area e permessi per locale. Le RPC operative leggono il controllo corrente dal database. Gli account dedicati richiedono anche stato `ready` e versione credenziali valida. |
| Backend Account Manager | Client Supabase separato e protetto da `server-only`. Usa la Secret key, capace di bypass RLS, solo dalle azioni previste. Creazione e reset richiedono una sessione amministrativa verificata. |

Le sessioni del gestionale e di Smart Service usano cookie separati. Il cookie operativo è limitato a `/servizio`. Nel percorso HTTPS i cookie di sessione sono protetti con `HttpOnly` e `Secure` secondo la configurazione del proxy. I permessi restano applicati nelle RPC e nelle RLS anche se l’utente chiama direttamente le API.

## Credenziali Smart Service

- L’account Auth dedicato è identificato dall’UUID, dall’email, dal marcatore protetto `app_metadata.swm_service_account` e da `swm_service_credential_version`. UUID, email e versione devono corrispondere al registro. Il reset richiede associazione valida, conferma di identità e assenza del ruolo amministrativo. Email duplicate, utenti manuali e account Romarta senza registro dedicato restano fuori dal reset.
- Password temporanee generate con un generatore crittografico e mostrate una sola volta in memoria al richiedente autorizzato. Copiarle e consegnarle separatamente dal link. Il codice non le conserva in tabelle applicative, storico o log. Auth gestisce l’hash.
- La rotazione passa da `changing` prima di aggiornare Auth. Dopo un reset lo stato diventa `pending`. Diventa `ready` dopo il cambio confermato. L’aggiornamento amministrativo di Supabase Auth revoca le sessioni dell’utente. Il confronto della versione in SQL blocca anche JWT precedenti ancora validi. Se l’esito di rotazione è incerto, verificare lo stato prima di riprovare. Un account può avere più membership. Il reset è globale e la revoca per locale.
- La creazione conferma direttamente l’utente. Il sistema non usa flussi di recupero SMTP. Le configurazioni condivise Auth, SMTP e template restano di competenza dell’amministratore del progetto.

## SuPeR Smart Service App

Le risposte dinamiche di Smart Service sono private e non memorizzabili nella cache HTTP. Il manifest, le icone e l’endpoint con il solo identificativo del deploy sono pubblici. La PWA usa HTTPS e il cookie operativo già delimitato al percorso Smart Service. Il controllo versione non usa polling e nessun service worker intercetta le richieste. Prezzi, sessioni e risposte riservate non sono salvati in Cache Storage o storage locale.

Il pannello disabilita gli invii quando il dispositivo è offline. In caso di esito incerto, la verifica rilegge lo stato dal server prima di riabilitare il salvataggio. La scrittura non viene reinviata automaticamente. Il logout invalida la cache di navigazione del segmento. Se il browser ripristina una pagina dal proprio storico in memoria, la vista resta nascosta fino al nuovo riscontro del server.

Il passaggio tra ristoranti avvia una nuova navigazione documentale. Il server ricontrolla la sessione e l’associazione prima di leggere moduli e dati del locale richiesto. Le bozze Calici e Abbinamenti richiedono conferma di scarto al ritorno esplicito alla selezione. Se il browser ripristina un pannello dalla memoria di navigazione, Smart Service lo nasconde e lo carica nuovamente dal server.

## Smart Formula

I trigger di integrità operano con i permessi del chiamante. Il flag formula e i prezzi sono modificabili dal gestionale SuPeR secondo le policy esistenti. La scrittura di una portata senza prezzo richiede una formula attiva e coordina la concorrenza sulla categoria. L’operatore Smart Service conserva disponibilità e abbinamenti per portata con i permessi del ristorante. L’API pubblica mostra il prezzo complessivo della formula e omette i prezzi individuali delle portate incluse.

## Smart Multi Menu

RLS limita l’accesso diretto a `swm_menus` agli amministratori SuPeR. Le categorie sono legate al menù dalla chiave composta con il ristorante. L’accesso operativo richiede la membership e il permesso già previsti per Menù o Abbinamenti. Le RPC estese applicano il filtro del menù dentro il ristorante autorizzato. La consultazione anonima passa da `swm_public_menu` ed espone i menù attivi con piatti disponibili. I download Print Studio ed Export Studio richiedono la sessione amministrativa esistente.

## Smart Glass Pricing

`can_glass_prices` parte disattivato e abilita l’editor e la lettura delle referenze senza prezzo. Il comando di disponibilità richiede separatamente `can_glass`. La RPC di scrittura verifica sessione, account, membership, abilitazione e permesso del locale. Dopo aver bloccato membership, impostazioni e ristorante ripete la verifica prima dell’UPDATE, limitato alla coppia ristorante e vino.

Il prezzo e gli stati attesi fanno parte della clausola `WHERE` della scrittura. Il gestionale SuPeR confronta anche il prezzo iniziale dell’assegnazione nell’UPDATE, incluso il caso `NULL`. Il trigger registra il prezzo prima e dopo nella stessa transazione. La lettura dello storico resta riservata a SuPeR via RLS. L’amministratore ha confermato 7/7 controlli sul database ufficiale. Le prove con due sessioni PostgreSQL sono state eseguite su dati isolati.

## Abbinamenti ed Export Studio

Le RPC degli abbinamenti applicano sessione, credenziali, membership, area e permesso dedicato. La scrittura verifica coerentemente piatto, assegnazioni, disponibilità delle nuove scelte e stato atteso. La cancellazione e il reinserimento dei legami e l’audit sono nella stessa transazione. I valori sorgente dell’export sono inseriti come celle di testo o numeri, senza formule generate da input. Il POST di download verifica direttamente la sessione amministrativa, usa RLS, restituisce `private, no-store` e non legge la Secret key 5.3.

La 5.5 applica gli stessi controlli a `swm_service_save_pairing_modes` e verifica la mescita sulle assegnazioni bloccate durante il salvataggio. Gli abbinamenti conservati possono mantenere una modalità temporaneamente non pubblicabile. Le modifiche concorrenti effettuate dalla nuova app confrontano anche le modalità. La firma legacy conserva la modalità del vino già abbinato.

## Print Studio

Print Studio verifica una sessione di amministratore SuPeR prima di leggere la carta o generare il file e usa risposte `private, no-store`. La generazione non conserva documenti lato server.

Il recupero del logo accetta URL HTTPS con hostname, senza credenziali o porte non standard. Risolve solo IPv4, rifiuta l’intero risultato DNS se contiene un indirizzo privato o riservato e apre la connessione sull’indirizzo già verificato. Mantiene l’hostname originale per SNI e verifica del certificato TLS. Accetta solo HTTP 200, senza seguire redirect o inoltrare credenziali. DNS e trasferimento condividono un timeout di 2,5 secondi. Il limite di 512.000 byte vale per la lunghezza dichiarata e per i byte ricevuti.

Il tipo HTTP deve corrispondere alla firma PNG o JPEG e al formato identificato da Sharp. Sharp limita l’input a 1.000.000 di pixel e il trattamento a due secondi, rifiuta immagini con più pagine rilevate, decodifica con controllo degli errori e ricodifica in PNG senza metadata a un massimo di 448 × 216 pixel. In caso di errore il PDF resta disponibile senza logo e il pannello segnala l’omissione. I controlli DNS e TLS sono stati collaudati in isolamento con trasporto simulato e decodifica reale.

## Gestione delle chiavi

Usare una Secret key dedicata solo in Production e una chiave pubblicabile per i client ordinari. Evitare logging di header, payload di credenziali, dump e screenshot delle impostazioni. Tenere segreti fuori da Git, `NEXT_PUBLIC_`, risposte e telemetria. In caso di esposizione, revocare la chiave, sostituirla, ridistribuire e verificare gli accessi autorizzati. Per un nuovo progetto generare chiavi nuove. Vedere [ENVIRONMENT.md](ENVIRONMENT.md).

## Evidenza delle verifiche

La 5.3 è stata verificata con PostgreSQL isolato e Auth simulata nel browser. L’amministratore ha confermato 5/5 controlli strutturali sul database ufficiale. Un account di prova autorizzato è necessario per verificare il cambio e il reset nel servizio Auth effettivo, inclusi refresh e più associazioni. Verificare eventuali dipendenze e configurazioni condivise in sola lettura prima di una migrazione tra progetti.

## Print Studio · Rilascio e manutenzione

Dopo aggiornamenti di Sharp o Node.js, ripetere le prove isolate di redirect, DNS rebinding, indirizzi riservati, timeout, limiti di byte e pixel e decodifica. Per la verifica ospitata usare una sessione SuPeR e loghi già configurati.


## Newsletter Studio

Le proiezioni pubbliche includono esclusivamente l’URL dell’informativa quando la raccolta è attiva. Il recapito per le disiscrizioni resta nelle impostazioni amministrative. La [pulizia manuale delle finestre scadute](DATABASE.md#pulizia-manuale-delle-finestre-antispam) si esegue su richiesta e conserva i contatori correnti.

Il POST applica limiti di input, consenso esplicito, controllo della provenienza quando dichiarata e campo esca. Invoca solamente `swm_newsletter_subscribe` con `SWM_SUPABASE_ADMIN_KEY` server-side. Nel database il grant EXECUTE è riservato a `service_role`. Lettura ed export usano la sessione amministrativa e la policy RLS. La revoca passa da una RPC che controlla il booleano Auth e registra `auth.uid()`. Gli export e il POST rispondono con `Cache-Control: no-store`.

I limiti condivisi sono 8 tentativi per sorgente e ristorante e 120 per ristorante in una finestra di 10 minuti. La RPC blocca la riga del ristorante e applica il limite nella stessa transazione dell’iscrizione. Il contatore conserva fino a 120 impronte HMAC e viene sostituito al primo invio della finestra successiva. L’IP proviene dall’header gestito da Vercel. Fuori da Vercel o con un header invalido, gli invii condividono la stessa sorgente di ripiego per ristorante. La finestra fissa può ammettere due burst a cavallo del cambio. La soglia del ristorante può ritardare invii legittimi se viene saturata. Gli indirizzi nel filtro GET della pagina admin possono comparire nella cronologia del browser o nei log URL della piattaforma.
