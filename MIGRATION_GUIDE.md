# Trasferimento a un progetto Supabase indipendente

Questa procedura va provata su un progetto di destinazione isolato. La separazione dell’istanza ufficiale, la finestra di cambio e qualsiasi scrittura richiedono un’autorizzazione separata. Mantenere dominio pubblico e slug.

## Smart Formula · Fase 8.5

La migrazione 8.5 è già installata sul Supabase ufficiale con 8/8 esiti confermati da SuPeR. Le istruzioni di applicazione valgono per una destinazione nuova o isolata.

1. Acquisire uno snapshot SuPeR coerente e confrontare categorie, piatti e prezzi. Applicare la [migrazione 8.5](supabase/migrations/20261206000000_swm_smart_formula.sql) in un’unica sessione dopo la 8.4 ed eseguire le [verifiche SQL in sola lettura](supabase/verify/20261206000000_swm_smart_formula.sql). Prima del deploy mantenere le formule disattivate. Il frontend 8.4 riceve così la proiezione storica con prezzi individuali numerici.
2. Verificare che il nuovo deploy sia attivo prima di configurare le formule. In un trasferimento da una sorgente già a 8.5 importare i campi della categoria, incluso il flag, prima delle portate. Preservare la distinzione tra `NULL` e `0` e confrontare la proiezione pubblica e il foglio Formule dopo l’import.
3. In caso di errore prima del `COMMIT`, lasciare che la sessione annulli la transazione oppure eseguire `ROLLBACK` nella stessa sessione. Se l’esito di `COMMIT` è incerto, verificare da una nuova sessione la presenza di colonne e trigger e confrontare lo snapshot prima di ripetere operazioni.
4. Dopo la prima attivazione, mantenere un frontend compatibile con 8.5 o distribuire una correzione in avanti. Prima di tornare a 8.4, acquisire uno snapshot e sospendere le scritture SuPeR. Censire per ristorante, menù e categoria tutte le portate con `swm_dishes.price IS NULL`, comprese quelle sospese o indisponibili. Completare i prezzi di tali portate nel gestionale 8.5, mentre le formule sono ancora attive, con importi approvati da SuPeR. I prezzi già memorizzati vanno preservati. Usare zero solo quando è il prezzo alla carta approvato.
5. Confrontare lo snapshot e verificare che il censimento dei `NULL` sia vuoto. Disattivare tutte le formule dal gestionale 8.5 e rieseguire la verifica SQL in sola lettura. Controllare che la proiezione pubblica abbia prezzi individuali numerici e che le proiezioni di stampa e di esportazione siano utilizzabili dal frontend precedente. Solo dopo esito positivo si può effettuare il rollback applicativo e riaprire le scritture. Se i prezzi mancanti non possono essere decisi senza alterare l’offerta, mantenere il frontend compatibile con 8.5.

## Smart Multi Menu · Fase 8.4

SuPeR ha già applicato la migrazione al progetto ufficiale e confermato 10/10 verifiche. La procedura di applicazione serve per una destinazione nuova o isolata.

1. Prima della migrazione sul database di origine, registrare gli ID e confrontare uno snapshot di categorie, piatti, prezzi, allergeni e abbinamenti e le risposte `swm_public_menu` per i ristoranti pubblicati. Applicare la [migrazione 8.4](supabase/migrations/20261205000000_swm_multi_menu.sql) dopo le precedenti, poi eseguire i [dieci controlli post-installazione](supabase/verify/20261205000000_swm_multi_menu.sql). Confrontare i dati esistenti e la proiezione storica ignorando la nuova chiave `menus`. Provare il frontend precedente durante l’intervallo tra migrazione e rilascio, prima di configurare i nuovi menù.
2. Se la sorgente è antecedente alla Fase 8.4, ripristinare lo schema e i dati fino alla versione di origine in una destinazione isolata, poi applicare la 8.4. La migrazione genera il predefinito e assegna le categorie già importate preservandone gli ID.
3. Se la sorgente è già alla Fase 8.4, esportare `swm_menus` nello stesso snapshot delle categorie. Importare in ordine ristoranti, menù, categorie, piatti, allergeni dei piatti e abbinamenti, dopo aver preparato il dizionario allergeni, il catalogo e le assegnazioni vino. Preservare UUID dei menù, `is_default`, `menu_id`, testi, stato, posizione, prezzi e modalità di servizio. Nella destinazione vuota, in una transazione di importazione privilegiata, rimuovere le sole categorie e i soli menù iniziali generati dal trigger per i ristoranti appena importati. Inserire poi i record del backup con gli ID originali prima di caricare i piatti. Un locale già popolato richiede una riconciliazione verificata in staging.
4. Confrontare conteggi e legami per ristorante e menù. Verificare slug e QR esistenti, link diretti per UUID, un locale senza piatti, un solo menù, più menù con categorie omonime e un menù inattivo. Confrontare PDF pubblicati e in bozza, XLSX e accessi Smart Service su più locali. Conservare il backup fino a chiusura del collaudo. Se occorre ripristinare il frontend precedente durante il rilascio, la RPC conserva il campo `menu` per il predefinito. Un ripristino dei dati dopo nuove scritture richiede la riconciliazione descritta in [Disaster Recovery](DISASTER_RECOVERY.md).

**Se l’installazione si interrompe.** Eseguire il file intero nella stessa sessione. La transazione contiene il backfill e tutte le modifiche allo schema. Se una query fallisce prima di `COMMIT`, lasciare che il client annulli la transazione oppure eseguire `ROLLBACK` nella stessa sessione. Prima di ritentare, verificare che `swm_menus` e la colonna `swm_menu_categories.menu_id` siano assenti e confrontare lo snapshot. Se la connessione cade durante `COMMIT`, accertare prima lo stato in una nuova sessione. Se la migrazione risulta applicata, eseguire i dieci controlli in sola lettura. Se uno fallisce, fermare il rilascio, mantenere il frontend precedente e diagnosticare il risultato prima di qualsiasi correzione. Evitare il ripristino globale di un progetto condiviso per una correzione circoscritta a SuPeR.

## Preparazione

1. Registrare commit, versioni schema, dipendenze, dimensioni, tempi di indisponibilità accettabili e responsabilità. Confrontare il catalogo effettivo con [DATABASE.md](DATABASE.md) ed esportare un inventario di colonne, vincoli, trigger, funzioni, grant e policy. Verificare URL media, eventuale Storage esterno, ruoli, estensioni, configurazione Auth e dipendenze non versionate. Concordare la pausa delle sole scritture SuPeR e il momento oltre il quale serve riconciliazione.
2. Fare un backup logico coerente delle sole tabelle applicative elencate nell’inventario, con snapshot condiviso o singola esportazione transazionale. Verificare elenco file, conteggi e checksum. Usare una connessione PostgreSQL autorizzata. Conservare il materiale cifrato e limitare l’accesso. L’esportazione dell’intero database o schema Auth dal progetto condiviso richiede un perimetro e un’autorizzazione distinti.
3. Creare il nuovo progetto, applicare una sola volta tutte le migrazioni versionate in ordine e verificare gli oggetti prima dell’import. Le migrazioni contengono inizializzazioni. Preparare in staging una strategia deterministica per i record seed già presenti. Ripristinare i dati preservando ID, slug, prezzi, stati e ordine. Caricare in ordine di dipendenze. Verificare gli effetti dei trigger di inizializzazione e risolvere esplicitamente conflitti di seed o righe generate prima di proseguire. Rieseguire il confronto su tutte le tabelle dopo l’import.

## Identità e autorizzazioni

- Inventariare gli amministratori SuPeR autorizzati e gli UUID nelle tabelle `swm_service_memberships` e `swm_service_accounts`. Includere nel trasferimento solo identità autorizzate per SuPeR. Un utente manuale con accesso Romarta resta sul progetto di origine e riceve un’identità SuPeR distinta in destinazione, se approvata. Evitare abbinamenti basati soltanto sull’email.
- Preferire il reprovisioning degli utenti nel nuovo progetto mediante API supportate e una mappa protetta `UUID origine → UUID destinazione`. Ricreare gli amministratori autorizzati con `app_metadata.swm_admin = true`. Applicare la mappa a tutte le membership, preservando il legame multiristorante. Per lo storico scegliere una convenzione documentata per gli UUID storici, senza attribuire attività a un altro utente.
- Per gli account dedicati appena creati usare il flusso Account Manager, con password temporanea nuova, `app_metadata.swm_service_account = true` e la stessa nuova `swm_service_credential_version` nel JWT e in `swm_service_accounts.credential_version`. Lasciare il registro `pending` fino al cambio password e riabilitare le membership dopo verifica. Se si conserva un UUID con un trasferimento Auth supportato e approvato, verificare anche identità provider, compatibilità delle credenziali, email, marker e versione del registro. Non trasferire sessioni e refresh token. Trattare uno stato `changing` come bloccato e gestirlo con recupero assistito.
- Le FK delle membership e del registro richiedono gli utenti Auth già presenti. Caricare tali tabelle dopo il provisioning o ricostruirle in modo verificabile. Evitare copie integrali di `auth.*` e scritture SQL manuali su Auth come scorciatoia. Verificare separatamente un amministratore, un account manuale, uno dedicato e un account con più ristoranti.

## Passaggio e criteri di esito

1. Generare nuove chiavi Publishable e Secret nella destinazione. Aggiornare Project URL e chiavi di Vercel in coppia, mantenere `NEXT_PUBLIC_APP_URL` e preparare una nuova build. Escludere dal trasferimento chiavi, token, password temporanee e sessioni dell’origine. Gli utenti dovranno autenticarsi sul progetto di destinazione.
2. Provare in staging conteggi per tabella e locale, anti-join sulle relazioni, equivalenza delle proiezioni pubbliche, immagini e QR. Eseguire i controlli SQL versionati e provare esplicitamente RLS, accesso anonimo, isolamento tra locali, reset e refresh token, revoca, salvataggi e storico. Testare procedure Auth e politiche effettive sul nuovo progetto.
3. Nella finestra autorizzata sospendere le scritture SuPeR, acquisire lo snapshot finale e ripetere i controlli. Annotare commit, snapshot, ambiente e punto di ritorno. Dopo il deploy controllare i link canonici e riaprire le scritture solo a verifica conclusa. Per il ritorno e la gestione delle eventuali scritture divergenti seguire [DISASTER_RECOVERY.md](DISASTER_RECOVERY.md).

Il trasferimento completo, il ripristino delle identità e il cambio progetto non sono stati eseguiti sul database ufficiale.

Con la 5.2 verificare anche `can_pairings`, lo storico `pairings`, l’ordine degli slot e la coerenza con la carta pubblica. Con la 5.4 confrontare i workbook campione tra origine e destinazione. Gli export scaricati restano presso chi li ha generati. Il trasferimento applicativo non include file Excel.

Verificare `Max Rows` nelle impostazioni Data API di destinazione prima del collaudo. Riprodurre il valore 1.000 dell’origine o assicurare almeno 500 righe per le pagine Export Studio. Provare in isolamento un locale con più di 1.000 referenze e confrontare il totale del file con quello effettivo alla fonte. Verificare le tre nuove RPC con un account dedicato, una revoca del permesso e un token precedente al reset.

Dopo la 5.5 trasferire `serving_mode` insieme a ogni riga di `swm_dish_pairings`. Confrontare modalità e ordine degli slot tra origine e destinazione e verificare una sospensione della mescita nel progetto isolato prima del passaggio.

Il progetto ufficiale ha già applicato `20261128000000_swm_smart_pairing.sql`. Nella futura destinazione applicarla con la sequenza versionata prima di importare le modalità. Eseguire i [controlli 5.5 in sola lettura](supabase/verify/20261128000000_swm_smart_pairing.sql) e confrontare a campione la carta IT/EN e il foglio Abbinamenti del workbook.

## Print Studio · Rilascio e manutenzione

Dopo il trasferimento confrontare PDF IT/EN per tutte le sezioni e una bozza. Verificare riferimenti ai loghi e conservare dominio e slug dei QR. I PDF scaricati sono copie locali e non fanno parte della migrazione.

## Menù Speciali · trasferimento e verifiche

1. Applicare la sequenza versionata fino a `20261129000000_swm_special_menus.sql` sul nuovo progetto e controllare RLS, vincoli e grant. La migrazione è già installata all’origine. [Controlli SQL in sola lettura](supabase/verify/20261129000000_swm_special_menus.sql)
2. Importare prima ristoranti, catalogo vini e dizionario allergeni. Importare poi occasioni, percorsi, gruppi, portate e associazioni allergeni in quest’ordine. Preservare UUID e riferimenti, slug, ordine, revisioni, date civili e istanti di pubblicazione. Escludere dati e account dimostrativi.
3. Confrontare conteggi, associazioni e link canonici. Verificare un’occasione pubblicata, una programmata, una scaduta e un locale senza occasioni pubblicabili. Controllare i rifiuti anonimi delle RPC amministrative e l’isolamento tra ristoranti.
4. Dalla destinazione generare un PDF di un singolo percorso, uno con tutti i percorsi e una bozza senza QR. Verificare logo, QR, dominio e slug.


## Trasferimento Smart Glass Pricing

Applicare la [migrazione Fase 8.2](supabase/migrations/20261203000000_swm_smart_glass_pricing.sql) dopo le migrazioni Smart Service, Smart Pairing e Newsletter Studio. Far seguire il rilascio applicativo alla migrazione. Eseguire i [sette controlli in sola lettura](supabase/verify/20261203000000_swm_smart_glass_pricing.sql).

Sul Supabase ufficiale l’amministratore ha già confermato l’installazione con 7/7 esiti TRUE. Questa sequenza vale per un nuovo ambiente di destinazione.

Abilitare il permesso prezzi dopo il rilascio applicativo. Durante l’intervallo tra migrazione e rilascio, il default disattivato mantiene per il frontend precedente l’elenco Calici con soli prezzi positivi. Il confronto atomico del prezzo dal modulo SuPeR entra in vigore con il rilascio applicativo.

Per un trasferimento con dati, conservare insieme `swm_service_settings.can_glass_prices`, `swm_restaurant_wines.glass_price` e `glass_enabled`, più gli eventi `glass_price` nello storico operativo se inclusi nel backup. Conservare il legame tra gli UUID delle membership e quelli degli account previsti dal trasferimento. Un ripristino da una versione precedente lascia il permesso prezzi disabilitato finché SuPeR non lo abilita. Verificare su un locale isolato il salvataggio, la sospensione, la revoca del permesso e il prezzo restituito dalla RPC pubblica prima del passaggio operativo.

## Trasferimento Newsletter Studio

La migrazione 8.1 è già installata all’origine con 9/9 verifiche confermate. Sul progetto indipendente, escludere i dati dimostrativi e usare la [procedura di pulizia manuale](DATABASE.md#pulizia-manuale-delle-finestre-antispam) per i contatori scaduti dopo l’avvio.

Applicare la migrazione 8.1 sul progetto di destinazione con le precedenti, poi eseguire il relativo SQL di verifica in sola lettura. Trasferire le impostazioni newsletter dei ristoranti e `swm_newsletter_subscriptions` nello stesso snapshot logico dei dati applicativi. Importare i ristoranti prima delle iscrizioni. Conservare UUID, date, prove di consenso, revoche e riferimenti alle versioni dell’informativa. Lo stato è una colonna generata da `revoked_at`. Escluderla dalle colonne esplicite di importazione. Inizializzare `newsletter_rate` al valore predefinito sul nuovo progetto.

Gli identificativi storici di revoca sono conservati come dati di audit anche se gli account Auth ricevono altri UUID nel nuovo progetto. Configurare il valore server-side `SWM_SUPABASE_ADMIN_KEY` del progetto di destinazione prima di attivare i moduli. Con dati di prova verificare iscrizione, revoca ed export. Conservare l’archivio cifrato e riconciliare i totali per ristorante e stato prima del passaggio.
