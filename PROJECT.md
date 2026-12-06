# SuPeR Wine & Menu

## Print Studio 6.1 e 6.2

Il tab Print Studio invia `POST /admin/print` al runtime Node.js. L’handler verifica la sessione SuPeR e risponde con un allegato `application/pdf` privato, `no-store`. Per un ristorante pubblicato legge la scheda e `swm_public_menu`. Per una bozza riusa il lettore paginato di Export Studio, filtra le assegnazioni disponibili e marca il documento come bozza. La generazione non effettua letture per singola referenza.

Modello dati, opzioni e template sono separati. Il template 6.1 usa React-pdf 4.9.2, font PDF standard, italiano e A4 verticale. Un blocco indivisibile include la referenza e gli eventuali nuovi titoli, così la paginazione li sposta insieme. Il PDF è prodotto in memoria e il download ha un limite di 4.000.000 byte. Nessuna archiviazione, modifica SQL o variabile d’ambiente aggiuntiva.

La prima pagina usa un’intestazione centrata. Le successive riprendono il nome del locale, il titolo e i livelli di raggruppamento che proseguono. L’ordine di stampa mantiene le categorie del locale, con Italia prima delle nazioni estere e regioni italiane secondo lo standard SuPeR. Il template usa il layout di pagina di React-pdf 4.9.2 e ricava il contesto dal primo blocco impaginato. Ricontrollare la struttura dei blocchi e i PDF multipagina in caso di aggiornamento della libreria.

La fase 6.2 usa lo stesso template per tutte le sezioni, una lingua per documento, titoli personalizzabili per download, descrizioni, Smart Pairing e QR ufficiale facoltativi. Calici e Drink rispettano le impostazioni di visibilità. Le modalità degli abbinamenti usano disponibilità e prezzi correnti, indipendentemente dalla visibilità del tab Calici. Le informazioni sugli allergeni registrati sono sempre incluse con una legenda unica e l’avvertenza pubblica. Le bozze usano le letture paginate, con le stesse regole di disponibilità e senza QR. Il pannello indica lo stato di elaborazione e le sezioni omesse.

Il logo viene caricato una volta prima del rendering, in memoria, via HTTPS da un host IPv4 pubblico senza redirect. Sono accettati PNG e JPEG fino a 512 kB e un milione di pixel. Sharp 0.35.5, già presente nella dipendenza Next.js, è dichiarato direttamente per decodificare e normalizzare il raster in PNG prima di passarlo al renderer. Se il logo è assente o il caricamento fallisce, il documento resta utilizzabile. Il QR vettoriale deriva dalla matrice di QR Studio. Per il testo di accento il colore deve avere un contrasto di almeno 7:1 con il bianco. Il bordeaux del template è il colore di riserva.

L’interruzione pagina facoltativa si applica prima della seconda sezione effettivamente stampata e delle successive. La legenda allergeni usa una composizione compatta a fine documento, con il titolo accoppiato alla prima voce e senza interruzione forzata. Con le descrizioni disattivate si riducono solo le distanze tra i gruppi.

## Prodotto

SuPeR mantiene un unico catalogo vini e gestisce carta vini e menù di più ristoranti. Il ristoratore riceve un link pubblico basato sullo slug e il relativo QR scaricabile. L'amministrazione rimane centralizzata.

- Catalogo con nome, cantina, immagine via URL, territorio, categoria, annata, formato, prezzi indicativi, affinamenti, uvaggio, gradazione, olfatto e gusto. Annata, formato, prezzi indicativi e percentuali sono facoltativi. Ogni scheda rappresenta un vino commercializzabile. Categorie, affinamenti, vitigni, territori e cantine si possono creare nella scheda. Il gestionale offre ricerca cantina con autocomplete e inserimento di un vino dalla scheda cantina con dati precompilati.
- Ristoranti con nome, slug univoco, logo via URL, colore e pubblicazione. Il link pubblico è disponibile nella scheda. Il QR scaricabile è previsto in una fase successiva.
- Carta con selezione multipla dal catalogo, prezzo bottiglia, prezzo calice facoltativo, stato e rimozione della sola assegnazione. Ogni ristorante può riordinare le categorie con i pulsanti di spostamento.
- Menù con categorie personalizzabili e ordinabili, nomi e descrizioni bilingui, prezzo, 14 allergeni selezionabili, stato e fino a due abbinamenti dalla carta del ristorante.
- Drink List indipendente, con categorie ordinabili, nome, descrizioni facoltative IT/EN, prezzo, stato e allergeni facoltativi. È visibile allo stesso URL del ristorante quando l'impostazione è attiva e ci sono bevande disponibili. L'apertura predefinita resta Carta vini quando contiene vini, seguita da Menù e Drink List.
- Pagina pubblica mobile-first su fondo avorio con stile editoriale, logo, accenti nel colore del ristorante e selettore IT/EN. Carta e menù usano tab di categoria orizzontali scorrevoli su smartphone. I tab della carta restano visibili durante lo scorrimento. Il tab selezionato mostra esclusivamente i propri elementi. La carta raggruppa i vini per nazione e regione e indica la cantina in ogni scheda. Ricerca testuale e filtri per nazione, regione, cantina, vitigno, affinamento, fascia di prezzo e disponibilità al calice. Le informazioni tecniche e organolettiche occupano tutta la larghezza sotto il riepilogo con la bottiglia. Il tab Menù compare solo con piatti pubblicabili. Gli allergeni aprono una spiegazione e gli abbinamenti rimandano ai vini della carta.
- Il frontend omette i campi vuoti e usa l'italiano se la traduzione inglese è assente o vuota. La pagina pubblica mostra soltanto vini e piatti `available` e omette categorie e raggruppamenti vuoti, anche dopo i filtri. Il gestionale conserva tutti gli stati.

## Architettura

Next.js App Router e TypeScript in `src/app`, Tailwind per gli stili e Lucide per le icone. Supabase fornisce Postgres e Auth. Il gestionale è su `/admin`, l'accesso su `/login` e la carta pubblica su `/r/[slug]`. Il proxy aggiorna la sessione Supabase e il server verifica il metadato amministrativo in lettura e scrittura. Il branch di riferimento è `main` su [GitHub](https://github.com/SuperStartApp/Carta-Vini-SuPeR). Vercel è previsto con configurazione manuale dell'amministratore.

La fase 2 consegna catalogo, cantine, anagrafiche, ristoranti, assegnazioni con modifica in linea, ordinamento e carta pubblica bilingue. La funzione `swm_save_wine` salva scheda, vitigni e affinamenti in una sola transazione ed è soggetta alle policy RLS del chiamante.

La fase 3 completa il tab Menù. Le posizioni di categorie e piatti sono modificabili nel gestionale e i piatti duplicati vengono salvati come sospesi. La funzione `swm_save_dish` salva insieme scheda, allergeni e massimo due abbinamenti. Usa le tabelle, i vincoli e le policy esistenti con i permessi del chiamante. Nella carta pubblica la ricerca dei piatti attraversa tutte le categorie. I clienti possono passare al vino abbinato e tornare al piatto. La legenda generale usa le 14 voci bilingui iniziali dello schema, con precedenza alle descrizioni correnti restituite dalla RPC.

Drink List riusa la gestione delle categorie, la scheda di inserimento e la presentazione pubblica del menù. `swm_save_cocktail` salva la bevanda e gli allergeni in una transazione. La fase 4.1 propone nove categorie bilingui, tutte facoltative e ordinabili, ai nuovi ristoranti e a quelli senza categorie che scelgono di inizializzarle dal gestionale. Un locale può usare una sola categoria per i propri cocktail. Le categorie già configurate restano quelle salvate.

L'amministratore ha applicato la migrazione originaria Cocktail List al Supabase ufficiale e confermato 10/10 controlli post-installazione. Ha poi applicato e verificato la migrazione 4.1, che aggiorna il solo modello nella funzione `swm_init_cocktail_categories`. I nomi SQL, il flag `cocktail_enabled` e la chiave RPC `cocktails` conservano il riferimento storico ai cocktail.

`publicRestaurantUrl` costruisce sul server l'indirizzo completo del ristorante tramite `NEXT_PUBLIC_APP_URL` e lo slug esistente. Copia, apertura e QR Studio condividono lo stesso URL. QR Studio accetta come origine di stampa esclusivamente `https://menu.cartavinidigitale.it`.

QR Studio legge la pubblicabilità dei contenuti da `swm_public_menu` e costruisce la matrice localmente con `qrcode` e correzione Q. Anteprima, SVG autonomo e PNG da 2048 × 2048 px riusano la stessa matrice. Il PNG usa moduli interi e tutti i formati mantengono un margine bianco di almeno quattro moduli. Gli export sono disponibili con contenuti pubblici verificati. La soglia di contrasto del colore personalizzato è 7:1 sul bianco.

Il salvataggio verifica lo slug e lo stato di pubblicazione correnti prima dell'aggiornamento e usa entrambi come condizioni contro modifiche concorrenti. Lo slug pubblicato è bloccato. La modifica di una bozza esistente richiede conferma perché lo schema non conserva la cronologia di pubblicazione. Il QR codifica direttamente l'URL della carta. Eventuali statistiche future potranno usare la visita a quell'URL.

Il collaudo manuale di QR Studio è approvato. **SuPeR Wine Intelligence** resta uno sviluppo futuro temporaneamente sospeso. Riguarderà la raccolta delle statistiche, la dashboard analitica e la reportistica professionale. I QR stampati continueranno a puntare agli stessi URL canonici.

La fase 4.8 aggiunge i contatti istituzionali SuPeR al footer e il profilo Instagram facoltativo nelle impostazioni del ristorante. Il server accetta URL HTTPS di profilo su `instagram.com` o `www.instagram.com`, li normalizza e scarta i parametri dei link condivisi. Il campo vuoto salva `null`. Il vincolo SQL limita la colonna al formato normalizzato e `swm_public_menu` espone la chiave solo quando è valorizzata per un ristorante pubblicato. Il frontend mostra una sola occorrenza del link su ciascuna carta e usa testi IT/EN. I contatti SuPeR sono comuni a tutti i ristoranti. La migrazione `20261126000000_swm_restaurant_instagram.sql` è installata manualmente sul Supabase ufficiale, con 6/6 controlli positivi confermati.

La fase 4.2 aggiunge al vino di catalogo una denominazione facoltativa e una specificazione libera con suggerimenti dal catalogo. Le caratteristiche bilingui sono facoltative, indipendenti dalla categoria e combinabili. `swm_appellations` normalizza le classificazioni per unicità. `swm_wine_characteristics` e `swm_wine_characteristic_links` consentono di riusare le stesse caratteristiche tra vini. Anfora usa l'anagrafica Affinamenti.

La firma di `swm_save_wine` resta compatibile con il client precedente. Le chiavi nuove omesse conservano i dati esistenti. `appellation_id: null`, `appellation_detail: null` e `characteristic_ids: []` rimuovono ciascuno i propri dati. La RPC pubblica aggiunge solo le proprietà valorizzate. I filtri delle nuove anagrafiche si riferiscono alla categoria selezionata e cambiare categoria li azzera. Una selezione multipla di caratteristiche richiede la presenza di tutte.

La migrazione della fase 4.2 è applicata al Supabase ufficiale, con 8/8 controlli post-installazione confermati dall'amministratore.

La fase 4.3 organizza Catalogo, Carta vini, Menù e Drink List con schede per categoria, conteggi e pagine da 25 risultati. Le schede contano l'intero inventario della categoria. Il riepilogo mostra l'intervallo dei risultati dopo la ricerca e i filtri. Il gestionale conserva la vista al ritorno dalla scheda e chiede conferma prima di abbandonare modifiche non salvate negli elenchi modificabili. Nel menù e nella Drink List pubblici il testo Allergeni condivide la riga con i pulsanti compatti.

La fase 4.4 aggiunge l'assegnazione facoltativa dal catalogo. La RPC `swm_save_wine_with_assignments` usa i privilegi del chiamante e richiama `swm_save_wine` nella stessa transazione delle nuove assegnazioni. Per un vino esistente, l'inserimento multiplo ignora i conflitti sulla chiave ristorante-vino e distingue le nuove righe da quelle già presenti. Le condizioni commerciali esistenti si modificano dalla scheda del ristorante.

La migrazione della fase 4.4 è installata sul Supabase ufficiale, con 6/6 controlli post-installazione confermati dall'amministratore. La fase è approvata dopo il collaudo manuale e la verifica grafica.

La fase 4.9 usa un solo `DELETE` autorizzato su `swm_wines`. La chiave esterna da `swm_restaurant_wines` impedisce l'eliminazione di qualunque vino assegnato, anche sospeso o non disponibile. Gli abbinamenti richiedono un'assegnazione dello stesso ristorante. Un errore di chiave esterna annulla l'operazione e il gestionale mostra ristoranti e piatti rilevati dopo il blocco. Il database rimuove in cascata solo uvaggi, affinamenti e caratteristiche della scheda eliminata. Eventuali nuovi riferimenti commerciali al catalogo devono usare chiavi esterne che bloccano la cancellazione.

Il controllo duplicati confronta cantina, nome normalizzato per maiuscole, accenti e spazi, annata e formato. Un valore assente coincide con un altro valore assente. In modifica esclude la scheda correntemente aperta. Il server ricontrolla le corrispondenze alla conferma. Limite noto non bloccante. Due inserimenti simultanei possono superare l'avviso prima che la scheda concorrente sia visibile. Il collaudo locale è approvato. La fase riusa lo schema esistente.

La fase 4.5 è approvata dopo il collaudo grafico e funzionale, incluse le immagini negli abbinamenti. Il gestionale mantiene aperta la scheda di vini, piatti e bevande dopo il salvataggio. Una nuova scheda riparte dai valori iniziali e il ritorno all'elenco conserva la vista di partenza. I salvataggi dei piatti e delle bevande usano l'identificativo restituito dalle RPC esistenti per aprire la voce appena creata.

Wine Boutique 2.0 ordina le regioni italiane nella vista pubblica dopo l'applicazione di categoria, ricerca e filtri. `swm_regions` fornisce il nome italiano e la nazione. Il frontend usa questi campi per la sequenza SuPeR, seguita dai territori italiani non standard ordinati per nome e ID. Per le regioni estere l'ordine è per nome italiano e ID. I vini conservano l'ordine stabile per produttore restituito dalla RPC. Menù e Drink List usano righe editoriali con separatori e colonna prezzo. Il colore personalizzato è usato per accenti, prezzi, azioni e tab attivi. La tinta testuale derivata garantisce un rapporto minimo di 4,5:1 sui fondi neutri previsti.

Entrambe le migrazioni sono installate sul Supabase ufficiale. L'amministratore ha confermato i 23 controlli dello schema iniziale e il collaudo operativo con Enoteca Wine Art. Il restyling Wine Boutique usa fondo avorio, schede chiare con bottiglie affiancate ai dettagli, palette del ristorante e tab persistenti. Il pannello dei filtri usa una finestra centrata su desktop e si apre dal basso su smartphone. Prima di applicare i filtri mostra il numero di vini corrispondenti in tutte le categorie.

## Schema definitivo

| Tabella | Contenuto e relazioni |
| --- | --- |
| `swm_wine_categories` | Categoria bilingue, associata a più vini. |
| `swm_aging_methods` | Anagrafica bilingue degli affinamenti. |
| `swm_grapes` | Anagrafica dei vitigni. |
| `swm_countries` | Nazioni bilingui con codice univoco a due lettere. Contiene inizialmente l'Italia. |
| `swm_regions` | Regioni o territori vitivinicoli bilingui, univoci per nome normalizzato nella propria nazione. Contiene inizialmente le 20 regioni italiane. |
| `swm_wineries` | Cantine riutilizzabili tra categorie, univoche per nome normalizzato. Regione di riferimento facoltativa. |
| `swm_wines` | Scheda generale con FK obbligatorie alla categoria, alla cantina e alla regione effettiva. La nazione deriva dalla regione del vino. I prezzi indicativi restano nel catalogo. |
| `swm_wine_grapes` | Relazione molti-a-molti vino/vitigno con percentuale facoltativa. |
| `swm_wine_aging` | Relazione molti-a-molti vino/affinamento. |
| `swm_restaurants` | Branding, slug univoco e stato di pubblicazione. |
| `swm_restaurant_wines` | Una riga per coppia ristorante/vino con prezzi effettivi e stato. |
| `swm_restaurant_wine_categories` | Una posizione per coppia ristorante/categoria. Un trigger aggiunge in fondo le categorie al primo uso sulla carta. |
| `swm_menu_categories` | Categorie bilingui ordinate per ristorante. |
| `swm_dishes` | Piatti con prezzo, stato e FK composta verso la categoria del ristorante. |
| `swm_allergens` | 14 voci bilingui di riferimento con descrizioni sintetiche. |
| `swm_dish_allergens` | Relazione molti-a-molti piatto/allergene. |
| `swm_dish_pairings` | Due posizioni per piatto. FK composta verso la carta dello stesso ristorante e una sola occorrenza per vino. |
| `swm_cocktail_categories` | Categorie Drink List bilingui ordinate per ristorante. |
| `swm_cocktails` | Bevande con prezzo, stato, posizione e FK composta verso la categoria del ristorante. |
| `swm_cocktail_allergens` | Relazione bevanda/allergene. Riusa `swm_allergens` e vincola la bevanda al ristorante. |

Le chiavi composte impediscono associazioni tra ristoranti. Rimuovere un vino dalla carta elimina i relativi abbinamenti per quel ristorante. Un vino assegnato blocca la cancellazione della scheda generale. Un vincolo blocca la cancellazione di una categoria menù finché contiene piatti, in qualsiasi stato. Prezzi non negativi con due decimali, importi in euro, formati in millilitri e percentuali individuali con intervallo validato. Le percentuali di uvaggio possono essere parziali. Gli allergeni seguono l'[allegato II del Regolamento (UE) 1169/2011](https://eur-lex.europa.eu/eli/reg/2011/1169/oj?locale=it).

Alla creazione del ristorante, un trigger copia nove categorie bilingui modificabili nel suo menù, nell'ordine Antipasti, Primi piatti, Secondi piatti, Contorni, Pizze, Formaggi, Dessert, Bevande, Caffetteria e digestivi. Le categorie vino senza posizione vanno dopo quelle configurate, in ordine di nome italiano e ID. Questo copre anche una riclassificazione del vino nel catalogo.

## Accesso ai dati

La migrazione `20261127000002_swm_service_availability.sql` è stata applicata manualmente al Supabase ufficiale. L'amministratore ha confermato 8/8 controlli post-installazione e approvato il collaudo 5.1.

La migrazione `20261127000001_swm_smart_service_access.sql` è stata applicata manualmente al Supabase ufficiale con 7/7 controlli post-installazione confermati. La migrazione crea le strutture senza inserire configurazioni o associazioni.

La fase 5.0 aggiunge Smart Service su `/servizio` con un cookie di sessione dedicato e confinato alla rotta. Il gestionale SuPeR mantiene la propria sessione e il claim `swm_admin`. `swm_service_memberships` collega l'UUID Auth al ristorante con stato, etichetta facoltativa e timestamp. `swm_service_settings` conserva l'abilitazione del locale e i cinque permessi. Tutti i flag partono disattivati e la migrazione non abilita locali esistenti.

Le tabelle sono gestite da SuPeR con RLS e grant espliciti. La proiezione `swm_service_restaurants()` verifica l'identità dal database, l'associazione e l'abilitazione generale. `swm_service_has_access(uuid, text)` permette alle future RPC circoscritte di verificare anche il singolo permesso nella stessa transazione dell'operazione. Una modifica entra in vigore alla successiva operazione dopo il commit, anche con il token già aperto. Le informazioni già caricate sul dispositivo possono rimanere visibili fino alla successiva lettura.

Smart Service 5.1 usa `available` per la disponibilità, `suspended` per la sospensione e `unavailable` per i blocchi di SuPeR. L'indicatore `swm_service_suspended` distingue le sospensioni registrate da Smart Service da quelle preesistenti o impostate dal gestionale SuPeR. Solo le prime possono essere riattivate dal ristoratore. Il passaggio di stato dal gestionale azzera l'indicatore. Quando SuPeR vuole bloccare una referenza già sospesa durante il servizio, usa `unavailable`. La mescita riusa `glass_enabled` e può essere modificata solo per una referenza disponibile con prezzo calice positivo. La visibilità della sezione pubblica resta governata da `show_glass_section`.

La fase 5.3 aggiunge un flusso amministrativo riservato a SuPeR. La chiave `SWM_SUPABASE_ADMIN_KEY` serve solo alle operazioni server. L’amministratore l’ha configurata come Secret in Vercel Production, ha installato manualmente `20261127000003_swm_service_accounts.sql` e ha confermato 5/5 controlli. La creazione Auth conferma direttamente l’email. La registrazione in `swm_service_accounts` e l’associazione disabilitata avvengono nella stessa transazione SQL. Se la registrazione fallisce con esito certo, la compensazione verifica l’identità dedicata appena creata prima di rimuoverla. Se l’esito è incerto, SuPeR verifica account e associazione prima di riprovare con la stessa email.

Al primo accesso e dopo un reset, `swm_service_password_state` e `swm_service_restaurants` bloccano le RPC operative finché la password non è cambiata. Il database confronta la versione delle credenziali nel JWT con quella corrente dell’account. Un esito incerto durante la rotazione conserva il blocco e richiede verifica assistita. L’API Auth amministrativa aggiorna la password direttamente e revoca le sessioni. Il controllo SQL copre anche i JWT già emessi. Il reset vale per tutti i locali associati. Il provisioning manuale tramite UUID conserva le autorizzazioni precedenti. La compatibilità con le impostazioni effettive di Auth sul progetto condiviso è da confermare in un collaudo autorizzato. [Supabase Admin API](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) · [Implementazione Auth](https://github.com/supabase/auth/blob/master/internal/models/user.go)

Le RPC `swm_service_modules`, `swm_service_list` e `swm_service_set_availability` usano le autorizzazioni 5.0. La lettura restituisce pagine da 25 prodotti e contatori circoscritti al ristorante. La scrittura verifica permessi, appartenenza e stato atteso. Anche i salvataggi SuPeR delle assegnazioni e delle voci Menù e Drink verificano lo stato atteso. Le RPC esistenti per piatti e bevande mantengono firma e compatibilità con i chiamanti che omettono tale valore. Il log `swm_service_audit_log` registra in transazione solo le modifiche riuscite. Lo storico usa identificativi di referenza e utente senza vincolarne l'eliminazione. L'elenco amministrativo mostra le ultime otto modifiche.

L'impatto a riposo è limitato alle strutture aggiunte. Durante il servizio la pagina legge i permessi, i moduli e la pagina selezionata. Un cambio riuscito aggiorna una referenza e inserisce una riga di storico. Il browser rilegge lo stato dopo la modifica o su richiesta. La RPC pubblica e gli URL rimangono quelli esistenti. Prima di ampliare il pilota è da misurare il carico di picco su connessioni, CPU e I/O rispetto a Romarta.

Smart Service 5.2 usa tre RPC dedicate e `can_pairings`. La lista restituisce pagine da 25 piatti, la ricerca fino a 30 risultati visibili con invito a restringerla. Il salvataggio acquisisce i lock del ristorante, del piatto e delle assegnazioni selezionate, confronta l’array ordinato atteso e registra una riga di storico con gli UUID prima e dopo. Il gestionale passa lo stesso stato atteso a `swm_save_dish` attraverso il JSON esistente. I chiamanti precedenti conservano la firma e la compatibilità. Gli abbinamenti storici a vini sospesi si possono mantenere o rimuovere. Le nuove selezioni richiedono un’assegnazione disponibile. La proiezione pubblica continua a mostrare esclusivamente gli abbinamenti pubblicabili.

Le tre RPC `swm_service_pairing_dishes`, `swm_service_pairing_wines` e `swm_service_save_pairings` sono state installate sul Supabase ufficiale tramite `20261127000004_swm_service_pairings.sql`, con 5/5 controlli confermati dall’amministratore. Durante il rilascio progressivo, soltanto i chiamanti che trasmettono `expected_pairings` ricevono il relativo controllo concorrente. Export Studio usa pagine da 500 e il valore ufficiale di `Max Rows` è 1.000.

Smart Pairing 5.5 associa `serving_mode` alla coppia piatto e vino. La RPC pubblica fornisce `pairings` con modalità e preserva `paired_wine_ids` per i lettori precedenti. Entrambe le proiezioni omettono un abbinamento Calice quando la mescita si interrompe. Lo storico operativo delle modifiche Smart Service registra anche gli array delle modalità prima e dopo. Il salvataggio confronta sia gli UUID sia le modalità attese. La scelta dei calici è indipendente dal flag del tab pubblico e legge prezzi e disponibilità direttamente dall’assegnazione.

L’amministratore ha approvato il collaudo manuale, applicato `20261128000000_swm_smart_pairing.sql` al Supabase ufficiale e confermato 6/6 controlli post-installazione. Smart Service richiede che la referenza sia disponibile per impostare una nuova modalità al calice. SuPeR può preparare la modalità anche su una referenza sospesa con mescita configurata. La duplicazione conserva la modalità del piatto sorgente e crea una copia sospesa.

Durante l’intervallo tra SQL e deploy, il codice 5.4 usa le firme precedenti. Le modifiche legacy conservano la modalità di ciascun vino già abbinato e assegnano Bottiglia alle nuove coppie. Il confronto legacy rileva differenze negli UUID e non nelle sole modalità. Il frontend 5.4 usa la proiezione legacy e mantiene la sua visualizzazione dei prezzi fino al deploy. L’interfaccia 5.5 va pubblicata dopo la migrazione. Il foglio Excel estende le colonne degli abbinamenti mantenendo le regole di conteggio e inventario già in vigore.

Export Studio 5.4 usa un POST Node.js amministrativo e letture PostgREST circoscritte al locale, paginate e ordinate. ExcelJS 4.4.0 genera il file in memoria, in formato OOXML, con celle tipizzate, testo non eseguibile, intestazioni bloccate, filtri e prezzi in euro. L’app usa soltanto la scrittura XLSX. La dipendenza transitiva `uuid` è fissata alla 11.1.1 per correggere l’advisory di npm. I Calici sono una vista aggiuntiva. Il riepilogo conta l’unione delle referenze vino selezionate e le righe di Menù e Drink, con gli abbinamenti riportati a parte. Menù e Drink usano le categorie esistenti. Lo schema attuale non prevede sottocategorie. Le letture paginano tabelle distinte e possono vedere aggiornamenti concorrenti. Per una fotografia commerciale stabile, esportare mentre il catalogo del locale è fermo. Il limite applicativo della risposta è 4.000.000 byte. Nessun salvataggio permanente o migrazione per l’export.

Le fasi 4.10 e 4.11 derivano la sezione Vini al calice da `swm_public_menu`, riusando l'ordine delle categorie e dei territori. Ogni referenza continua ad appartenere alla categoria originale. La sezione si aggiunge in fondo e usa il prezzo calice della singola assegnazione. `show_glass_section` controlla la sola sezione dedicata. `glass_enabled` controlla la pubblicazione del prezzo calice, che richiede anche un importo strettamente positivo e una referenza disponibile. I prezzi e lo stato della mescita rimangono memorizzati durante la sospensione generale. La migrazione `20261127000000_swm_wines_by_the_glass.sql` risulta applicata manualmente al Supabase ufficiale con 5/5 controlli confermati.

La migrazione additiva aggiorna la proiezione pubblica e la RPC di creazione con assegnazioni. I chiamanti precedenti che omettono il nuovo flag mantengono il default attivo. I ruoli e le policy esistenti restano in vigore. Smart Service richiede un'autorizzazione separata. Analytics e Wine Intelligence sono in standby.

Le tabelle usano RLS. Per il gestionale, Supabase Auth riconosce gli amministratori dal booleano `app_metadata.swm_admin` impostato da SuPeR con un'operazione privilegiata. Il metadato diventa effettivo al rilascio di un nuovo token. L'anagrafica allergeni rimane in sola lettura per il gestionale.

`swm_public_menu(restaurant_slug)` è la RPC approvata di sola lettura con proiezione esplicita. Restituisce `null` per slug inesistente o in bozza. Per un ristorante pubblicato restituisce `restaurant`, `wine_categories` ordinate, `wines` e `menu` con le categorie ordinate e i relativi piatti. Ogni vino riporta `category_id` e le anagrafiche pubbliche di nazione, regione e cantina per filtraggio e raggruppamento. La risposta include soltanto vini e piatti disponibili, categorie popolate e abbinamenti a vini pubblicabili. Gli abbinamenti riportano gli ID dei vini e l'interfaccia recupera gli importi dalla stessa carta. La funzione esclude i prezzi indicativi e la regione di riferimento della cantina. Ha `search_path` vuoto, qualifica le tabelle con lo schema e l'accesso anonimo alle tabelle è revocato.

La chiave RPC `cocktails` espone i dati pubblici della Drink List. La lista è vuota quando `swm_restaurants.cocktail_enabled` è falso, valore predefinito, o quando mancano bevande disponibili. Il flag agisce sulla visibilità e conserva i dati.

## Print Studio · Rilascio e manutenzione

Dopo aggiornamenti a React-pdf o Sharp, verificare nuovamente i PDF da 100, 500 e 1.000 referenze. Confrontare completezza, testatine, durata, memoria, dimensioni e fallback del logo. Se il file supera 4 MB, scaricare le sezioni separatamente o disattivare le descrizioni.

## Fasi 7.1–7.3 · Menù Speciali

Il gestionale riservato a SuPeR usa un editor per occasione, percorsi, gruppi e contenuti, con copia completa come bozza, ordinamento a frecce e cancellazione esplicita. I piatti sono autonomi, con allergeni dal dizionario. Le voci vino seguono il catalogo centralizzato e sono indipendenti da prezzo, assegnazione e mescita della carta ordinaria. Solo il percorso ha un prezzo complessivo facoltativo.

Il tab pubblico conserva il layout Wine Boutique e usa l’indicatore aggiunto a `swm_public_menu`. La carta ordinaria continua a fare una chiamata dati. Apertura della scheda, cambio occasione e accesso diretto usano una RPC aggregata dinamica. Il cambio percorso avviene localmente. L’URL canonico del ristorante e i QR esistenti restano gli stessi.

La validità è informativa. Lo stato del ristorante, l’attivazione dell’occasione, la finestra di pubblicazione e la presenza di un percorso attivo con contenuti determinano l’accesso pubblico. La finestra è valutata dal database con inizio incluso e fine esclusa. Il form interpreta gli orari in Europe/Rome, rifiuta quelli inesistenti nel passaggio all’ora legale e interpreta quelli ripetuti al ritorno all’ora solare con l’offset standard.

Impostare **Ritira da** per far sparire automaticamente l’occasione dopo l’evento. Con la sola **Validità fino al**, l’occasione può restare pubblica anche dopo quella data. Le nuove richieste valutano la finestra corrente. Una pagina già aperta si aggiorna alla richiesta successiva.

La prenotazione è un solo collegamento facoltativo, validato in applicazione e nello schema. Sono ammessi URL web HTTPS con nome host e senza credenziali o porte esplicite, WhatsApp e telefono con numero internazionale, oppure un indirizzo email senza parametri. Il server non contatta la destinazione.

L’editor conserva i dati non salvati nelle sezioni richiudibili e mostra lo stato calcolato dal database. La carta usa la condivisione nativa, gli appunti o un link selezionabile. La pagina diretta ricava le sezioni disponibili dalla stessa risposta pubblica dell’occasione.

Print Studio usa l’endpoint protetto e il template React-pdf esistenti. Un modello dedicato trasforma l’albero dell’occasione in titolo, date, condizioni, percorsi, portate, inclusioni e legenda. Per un’occasione pubblicabile, la stampa di tutti i percorsi include quelli attivi con contenuti. Si può stampare separatamente un percorso inattivo come bozza. Le occasioni programmate, scadute, disattivate o con ristorante in bozza producono documenti Bozza senza QR. PNG/JPEG del logo passano dal recupero protetto esistente. Limite di risposta 4 MB, nessuna archiviazione.


## Smart Formula – Fase 8.5

SuPeR ha approvato la fase e confermato l’installazione dello schema 8.5 sul Supabase ufficiale con 8/8 controlli positivi. Il rilascio mantiene inattive le formule sui ristoranti ufficiali.

Una categoria di un menù ordinario può rappresentare una formula con prezzo positivo e descrizioni IT/EN facoltative. Posizione e nome coincidono con quelli della categoria. I prezzi individuali restano memorizzati. Un prezzo individuale `NULL` significa che manca un prezzo alla carta e viene accettato soltanto in una formula attiva. Per ritornare alla vendita alla carta, ogni portata deve avere un prezzo. Lo zero esplicito è valido.

La carta riusa la singola RPC pubblica e rende riconoscibile la formula anche nella ricerca. La stampa riporta l’importo nell’intestazione e l’export lo conserva una sola volta nel foglio Formule. Smart Service conserva accessi, abbinamenti e disponibilità per portata. Menù Speciali, Newsletter Studio, PWA e Smart Glass Pricing restano indipendenti. Business Studio, Inventario, Margini e Analytics restano in standby.

## Smart Multi Menu – Fase 8.4

SuPeR ha approvato la fase e verificato l’installazione dello schema 8.4 sul Supabase ufficiale con 10/10 controlli positivi.

Ogni ristorante ha un menù ordinario predefinito e può aggiungere menù identificati da UUID stabile. Il menù contiene titoli, sottotitoli IT/EN, posizione e flag di attivazione. Le categorie sono univoche per nome italiano all’interno di ciascun menù e mantengono il proprio ordine. I piatti ereditano il menù dalla categoria e conservano disponibilità, prezzo, traduzioni e le associazioni esistenti. La carta vini resta condivisa a livello di ristorante.

La carta pubblica usa una sola `swm_public_menu`, anche con più menù. Il campo storico `menu` contiene le categorie pubblicabili del predefinito. `menus` contiene il predefinito come metadati e gli altri menù con le rispettive categorie. Si espongono solo sezioni attive e popolate. `?sezione=<uuid>` permette l’apertura diretta. Il passaggio tra menù usa i dati già caricati, e il ritorno dal vino riapre il piatto nel suo menù.

Smart Service applica il filtro per menù in SQL prima di contare e paginare, con i permessi esistenti. Print Studio può combinare menù con le altre sezioni, anche in bozza. Export Studio mantiene i fogli esistenti e aggiunge nome e ID del menù a Piatti e Abbinamenti. Menù Speciali mantiene tabelle, navigazione dedicata, verifica delle occasioni e PDF distinti. La fase non aggiunge pubblicazione oraria. Business Studio, Inventario e Margini restano in standby.

## SuPeR Smart Service App – Fase 8.3

Il layout di `/servizio` dichiara il manifest dedicato e l’icona Apple. L’identità, lo start URL e lo scope usano `/servizio` per includere il percorso canonico senza slash finale. Le icone quadrate derivano dal master SuPeR, su sfondo `#801D3B`. La variante maskable conserva il marchio nel cerchio centrale con raggio pari al 40% della dimensione.

La PWA funziona online e usa la sessione operativa esistente. `/servizio/versione` restituisce unicamente l’identificativo del deploy Vercel o del commit, con ripiego locale. Il pannello verifica la versione all’apertura, al ritorno in primo piano e al ripristino della connessione. Se rileva un deploy diverso, rimanda la ricarica finché ci sono bozze o salvataggi in corso. Le bozze restano in memoria per la durata della vista.

La Fase 8.3.1 apre direttamente il pannello per una sola associazione attiva. Con più associazioni, la schermata iniziale si limita a leggere accessi e nomi dei locali. Selezione e ritorno usano collegamenti documentali sullo stesso dominio e dentro lo scope Smart Service. Il pannello e le sue bozze sono montati per identificativo del ristorante selezionato. Il menu dei moduli continua a navigare all’interno dello stesso pannello. La RPC corrente delle associazioni non restituisce il logo. Le card usano l’icona del locale generica; un logo HTTPS già presente nel payload è facoltativo.

## Smart Glass Pricing – Fase 8.2

Con il permesso `can_glass_prices`, il tab Calici elenca tutte le assegnazioni del locale. Un prezzo nullo o pari a zero ricade nel filtro **Senza prezzo**. Il permesso parte disattivato e abilita l’editor anche senza `can_glass`. Con il solo permesso `can_glass`, la RPC restituisce esclusivamente le referenze con prezzo positivo. La scrittura esplicita di un primo importo positivo abilita la mescita. Le modifiche successive conservano `glass_enabled`. La cancellazione salva `NULL` e disabilita la mescita. La disponibilità generale del vino e `show_glass_section` continuano a governare la pubblicazione.

La RPC `swm_service_save_glass_price` confronta prezzo, stato generale e stato di mescita attesi. Il modulo SuPeR confronta a sua volta il prezzo iniziale dell’assegnazione. Le modifiche al prezzo eseguite da una sessione autenticata confluiscono nello storico operativo nella stessa transazione. Carta pubblica, Smart Pairing, Print Studio ed Export Studio continuano a leggere l’importo corrente dall’assegnazione. Business Studio può riutilizzare il modello di autorizzazione, confronto dei valori attesi e audit quando avrà requisiti definiti.

## Newsletter Studio – Fase 8.1

Il footer Wine Boutique raccoglie il consenso promozionale IT/EN per singolo ristorante. L’opzione parte disattivata e richiede URL HTTPS versionato dell’informativa e recapito per la disiscrizione. SuPeR gestisce nel pannello centrale ricerca, filtri, conteggio, paginazione, revoca e CSV/copia dei soli attivi di un ristorante. Campagne e disiscrizioni esterne restano a cura di SuPeR.
