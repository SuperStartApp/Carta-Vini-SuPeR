# Database SuPeR Wine & Menu

Questo inventario deriva dalle migrazioni versionate. Il database ufficiale è condiviso con Romarta. Il perimetro applicativo comprende gli oggetti `public.swm_*` e le dipendenze da Supabase Auth. Prima di una separazione confrontare l’inventario con il catalogo effettivo di origine in sola lettura.

## Tabelle e relazioni

| Area | Tabelle e relazioni |
| --- | --- |
| Geografia e cantine | `swm_countries` → `swm_regions`. `swm_wineries` può riferirsi a una regione. La nazione del vino deriva dalla sua regione, indipendentemente dalla regione di riferimento della cantina. |
| Catalogo | `swm_wines` riferisce `swm_wine_categories`, `swm_wineries`, `swm_regions` e facoltativamente `swm_appellations`. `swm_wine_grapes`, `swm_wine_aging` e `swm_wine_characteristic_links` collegano il vino a `swm_grapes`, `swm_aging_methods` e `swm_wine_characteristics`. I legami tecnici del vino hanno cancellazione a cascata. |
| Ristoranti e carta vini | `swm_restaurants` conserva slug, pubblicazione, tema e opzioni Calici, Drink e Instagram. `swm_restaurant_wines` associa ristorante e vino e contiene prezzi, disponibilità e mescita. Il riferimento al vino blocca la cancellazione dal catalogo. `swm_restaurant_wine_categories` ordina le categorie per ristorante. |
| Menù | `swm_menus` appartiene al ristorante, con un predefinito creato dal trigger. Le categorie referenziano il menù con `(restaurant_id, menu_id)` e il nome italiano è univoco nel menù. I piatti referenziano la categoria con un vincolo composto che ne impedisce la rimozione se contiene piatti. `swm_dish_allergens` collega piatti e `swm_allergens`. `swm_dish_pairings` lega il piatto all’assegnazione del vino nello stesso locale con riferimenti composti. |
| Drink List | `swm_cocktail_categories`, `swm_cocktails` e `swm_cocktail_allergens` conservano categorie, bevande e collegamenti agli allergeni con riferimenti circoscritti al locale. La carta pubblica applica il flag del ristorante e la disponibilità. |
| Smart Service | `swm_service_settings` conserva abilitazione e permessi per locale. `swm_service_memberships` associa `auth.users.id` e ristorante, con chiave composta e associazione inizialmente disabilitata. `swm_service_accounts` usa `auth.users.id` come PK e FK e conserva email, versione credenziali e stato `pending`, `ready` o `changing`. Entrambe le FK verso Auth hanno cancellazione a cascata. `swm_service_audit_log` riferisce il locale e conserva UUID di attore e prodotto come riferimenti storici senza FK verso utente o prodotto. |

Gli indici coprono, tra gli altri, le assegnazioni per vino, cantina, regione, denominazione, categorie di piatti e bevande, abbinamenti, membership per locale e storico per locale e data. Le migrazioni sono la fonte per definizioni, indici, check, default e vincoli compositi. Prima del trasferimento verificare anche gli URL di immagini nei dati. Il repository non definisce bucket o policy Storage.

## Smart Formula

SuPeR ha installato `20261206000000_swm_smart_formula.sql` sul Supabase ufficiale e ha confermato 8/8 verifiche post-installazione.

La [migrazione 8.5](supabase/migrations/20261206000000_swm_smart_formula.sql) aggiunge a `swm_menu_categories` il flag `formula_enabled` con default disattivato, `formula_price` e le descrizioni IT/EN. I prezzi di formula valorizzati devono essere compresi fra 0,01 e 999.999,99. `swm_dishes.price` ammette `NULL` per le sole formule attive. Il prezzo individuale zero resta un normale valore numerico.

I trigger applicano la regola alle scritture dirette e alla RPC `swm_save_dish`. L’inserimento o spostamento di una portata senza prezzo acquisisce il blocco e aggiorna la versione della categoria, così una disattivazione concorrente vede la portata oppure viene respinta dal database. La disattivazione elenca le portate prive di prezzo. L’assenza del campo prezzo in un aggiornamento conserva il valore esistente.

`swm_public_menu` aggiunge `formula` alle sole categorie formula pubblicabili e omette il prezzo individuale delle portate incluse. Gli overload Smart Service per menù e abbinamenti aggiungono il nome della formula mantenendo le firme e i grant esistenti. [Controlli post-installazione in sola lettura](supabase/verify/20261206000000_swm_smart_formula.sql).

## Smart Multi Menu

L’amministratore ha applicato `20261205000000_swm_multi_menu.sql` al Supabase ufficiale e ha confermato 10/10 verifiche post-installazione.

La [migrazione 8.4](supabase/migrations/20261205000000_swm_multi_menu.sql) crea il livello menù in una transazione e aggiorna solo il nuovo riferimento nelle categorie già presenti. Un indice parziale protegge l’unicità del predefinito. La chiave composta impedisce assegnazioni di categorie a menù di altri locali. Il gestionale può leggere, aggiungere e aggiornare i dati editoriali via RLS `swm_admin`. La cancellazione diretta dei menù e la modifica di ID e del flag tecnico del predefinito non sono concesse al ruolo applicativo. Anche una cancellazione privilegiata richiede lo svuotamento delle categorie, salvo la rimozione del ristorante a monte.

Il salvataggio atomico `swm_save_dish` verifica il perimetro del menù quando il client fornisce `menu_id`. Il parametro è facoltativo per i client precedenti. Gli inserimenti categoria privi di `menu_id` usano il predefinito. Gli overload di `swm_service_list` per Piatti e `swm_service_pairing_dishes` accettano `target_menu`. Le firme storiche restano disponibili e gli aggiornamenti di disponibilità e abbinamenti continuano a usare gli stessi ID e i controlli concorrenti esistenti.

[Controlli SQL Fase 8.4](supabase/verify/20261205000000_swm_multi_menu.sql) e [demo isolata](supabase/demo/multi-menu/README.md).

## RPC e autorizzazioni

| Funzioni | Contratto |
| --- | --- |
| `swm_public_menu` | Proiezione pubblica per slug con `EXECUTE` per `anon` e `authenticated`. Filtra locali e prodotti pubblicabili, mescita e abbinamenti. Espone Instagram dal locale. |
| `swm_save_wine`, `swm_save_wine_with_assignments`, `swm_save_dish`, `swm_save_cocktail` | Salvataggi del gestionale. Preservare grant, checks amministrativi, compatibilità dei payload e transazioni, comprese le verifiche dello stato atteso. |
| `swm_init_cocktail_categories` | Inizializza le categorie Drink secondo il template previsto dalle migrazioni e dai relativi grant. |
| `swm_service_restaurants`, `swm_service_has_access` | Verificano identità, associazione, abilitazione, permessi e stato/versione delle credenziali. |
| `swm_service_modules`, `swm_service_list`, `swm_service_set_availability` | Operazioni Smart Service protette. Le scritture verificano locale, permesso e stato atteso e registrano lo storico nella stessa transazione. |
| `swm_service_password_state`, `swm_service_member_emails`, `swm_service_register_account` | Stato credenziali dell’identità corrente, proiezione delle email associate riservata a SuPeR e registrazione atomica riservata a `service_role`. |
| `swm_service_pairing_dishes`, `swm_service_pairing_wines`, `swm_service_save_pairings` | Fase 5.2. Letture e scrittura circoscritte a `can_pairings`, al locale e al gate delle credenziali. La scrittura confronta i riferimenti attesi, aggiorna `swm_dish_pairings` e inserisce lo storico nella stessa transazione. |

RLS è attiva sulle tabelle applicative. Le policy `swm_admin_access` limitano le operazioni sulle tabelle gestionali a `authenticated` con `app_metadata.swm_admin = true`. `swm_admin_read` riserva la lettura del dizionario allergeni a SuPeR. `swm_service_admin_memberships` e `swm_service_admin_settings` gestiscono configurazione e associazioni. `swm_service_admin_audit_read` e `swm_service_accounts_admin_read` consentono la sola lettura amministrativa diretta di storico e registro. La scrittura delle credenziali è riservata al backend privilegiato. Verificare separatamente grant di tabella ed `EXECUTE`, owner, `SECURITY DEFINER` e `search_path`.

## Trigger

- `swm_seed_menu_categories` inizializza categorie Menù per un nuovo ristorante. `swm_append_wine_category` aggiunge una nuova categoria vini all’ordinamento dei locali. `swm_init_new_restaurant_cocktails` inizializza le categorie Drink.
- `swm_service_touch_membership` aggiorna il timestamp delle associazioni. `swm_service_clear_wine_suspension`, `swm_service_clear_dish_suspension` e `swm_service_clear_drink_suspension` invocano `swm_service_clear_suspension` sulle transizioni di stato.

## Cronologia schema

Applicare in ordine lessicografico soltanto su una destinazione nuova. Le definizioni successive sostituiscono diverse RPC mantenendone il contratto. Le query in `supabase/verify` sono controlli di sola lettura. Eseguire tutti i controlli pertinenti alla versione di destinazione e interpretare quelli storici tenendo conto delle sostituzioni.

| Versione | Modifica |
| --- | --- |
| `20261124000000`, `20261124000001` | Schema iniziale, RLS, carta pubblica e salvataggio vino. |
| `20261125000000`, `20261125000001`, `20261125000002` | Salvataggio piatti, Drink List e template categorie Drink. |
| `20261125000003`, `20261125000004` | Denominazioni, caratteristiche e salvataggio vino con assegnazioni. |
| `20261126000000` | Instagram e proiezione pubblica. |
| `20261127000000` | Vini al calice e opzioni di visibilità. |
| `20261127000001` | Accessi, associazioni e permessi Smart Service. |
| `20261127000002` | Disponibilità operativa, concorrenza e storico. |
| `20261127000003` | Account Manager, registro dedicato e blocco credenziali. L’amministratore ha confermato l’applicazione manuale e 5/5 controlli sul Supabase ufficiale. |
| `20261127000004` | Abbinamenti Smart Service, tipo `pairings` nello storico e controllo concorrente facoltativo nel JSON `swm_save_dish`. Installata manualmente sul Supabase ufficiale, con 5/5 controlli confermati dall’amministratore. |
| `20261128000000` | Smart Pairing. `swm_dish_pairings.serving_mode` è obbligatoria, ammette `bottle`, `glass`, `both` e parte da `bottle`. Installata sul Supabase ufficiale con 6/6 controlli post-installazione confermati dall’amministratore. |

Export Studio usa le tabelle e relazioni esistenti con i permessi amministrativi. Non aggiunge oggetti SQL. Lo storico `pairings` rappresenta gli UUID come array JSON testuali in `previous_state` e `new_state`, in ordine di slot.

Con la 5.5, `swm_service_save_pairing_modes` estende la scrittura operativa con gli array delle modalità attese e desiderate. La firma precedente `swm_service_save_pairings` resta disponibile. Le letture operative includono l’idoneità al calice. Nei nuovi eventi `pairings`, `previous_state` e `new_state` contengono un oggetto JSON testuale con gli array `vini` e `modalita`. Le righe storiche restano leggibili e conservano il formato originario.

Le letture di Export Studio usano intervalli da 500 righe con ordinamento deterministico. Il limite `Max Rows` di PostgREST sul progetto ufficiale è 1.000, come verificato dall’amministratore. Una destinazione deve mantenere un limite di almeno 500 per evitare pagine abbreviate interpretate come fine dati.

## Print Studio · Rilascio e manutenzione

Print Studio usa `swm_public_menu` e i metadati del ristorante per le carte pubblicate. Le bozze riusano le letture amministrative paginate. Nel trasferimento preservare prezzi, disponibilità, ordine, lingue, allergeni e `serving_mode` degli abbinamenti. Nessun nuovo oggetto SQL.

## Menù Speciali · fasi 7.1–7.3

L’amministratore ha installato `20261129000000_swm_special_menus.sql` sul Supabase ufficiale e confermato 7/7 controlli con la query in sola lettura omonima in `supabase/verify`. Le cinque tabelle sono `swm_special_occasions`, `swm_special_menus`, `swm_special_groups`, `swm_special_items` e `swm_special_item_allergens`. Le FK composte confinano la gerarchia al ristorante e riservano le associazioni allergeni ai piatti. La FK restrittiva verso il catalogo protegge l’eliminazione dei vini referenziati anche da bozze. Il gestionale mostra le occasioni coinvolte.

La scrittura è riservata a `swm_save_special_menu`, che controlla il booleano Auth, blocca la riga e verifica la revisione prima di salvare, duplicare o eliminare. Il salvataggio sostituisce atomicamente l’albero figlio, i cui UUID sono interni. Lo slug dell’occasione resta stabile. Limiti per occasione: 350.000 byte del payload SQL di salvataggio, 12 percorsi, 16 gruppi per percorso, 40 voci per gruppo e 240 voci complessive.

`swm_admin_special_menu` restituisce il dettaglio amministrativo oppure, con identificativo occasione nullo, l’indice con lo stato effettivo e i percorsi stampabili. Lo stato è calcolato a ogni lettura. Le tabelle hanno RLS, SELECT con policy amministrativa e scritture riservate alla RPC. `swm_public_special_menus` restituisce indice, una sola occasione, metadati pubblici del ristorante e, per le aperture dirette, la disponibilità delle altre sezioni. Le funzioni interne non sono eseguibili direttamente da client. Nella carta ordinaria l’unica aggiunta è `has_special_menus`, con una verifica indicizzata che può fermarsi al primo risultato.

Il PDF usa la stessa RPC amministrativa di dettaglio insieme alla lettura dei metadati del ristorante. Nessuna chiamata per portata, nessun nuovo grant per la stampa. Per una futura destinazione seguire la [guida alla migrazione](MIGRATION_GUIDE.md).


## Smart Glass Pricing

La migrazione [20261203000000](supabase/migrations/20261203000000_swm_smart_glass_pricing.sql) aggiunge `swm_service_settings.can_glass_prices` con default `false`. Le firme delle RPC operative esistenti sono preservate. `swm_service_list` espone `no_price`, `can_edit_price` e `can_toggle_glass`. L’accesso alla lista Calici e il diritto di eseguire il toggle sono verificati distintamente.

La RPC esclude le referenze con prezzo nullo o zero prima di calcolare ricerca, categorie, contatori e paginazione per gli operatori con il solo permesso di disponibilità. Il gestionale SuPeR applica il prezzo atteso nella clausola `WHERE` dell’UPDATE, con `IS NULL` per un prezzo iniziale assente e uguaglianza per un importo presente.

La RPC `swm_service_save_glass_price` è eseguibile da `authenticated` e verifica identità, stato account, membership, impostazioni del locale e assegnazione. Blocca membership, impostazioni e ristorante prima di ricontrollare il permesso. L’UPDATE confronta i valori attesi sulla singola assegnazione. Il trigger scrive gli eventi `glass_price` nello storico esistente con attore e valori precedenti e successivi. La RLS dello storico riserva la lettura a SuPeR. La proiezione `swm_public_menu` conserva la firma e le stesse letture.

La [verifica post-installazione](supabase/verify/20261203000000_swm_smart_glass_pricing.sql) legge il catalogo PostgreSQL e restituisce sette esiti.

Migrazione applicata dall’amministratore al Supabase ufficiale con 7/7 esiti TRUE confermati. Il controllo del default riguarda lo schema. L’abilitazione del permesso è una scelta per singolo locale.

## Newsletter Studio

L’amministratore ha installato la migrazione 8.1 sul Supabase ufficiale e confermato 9/9 controlli in sola lettura. La migrazione non carica dati dimostrativi.

`20261201000000_swm_newsletter.sql` aggiunge `swm_newsletter_subscriptions` e le impostazioni newsletter a `swm_restaurants`. L’unicità è per ristorante e indirizzo normalizzato in minuscolo. Il consenso memorizza data generata dal database, versione del testo e URL dell’informativa presentata. Usare un URL distinto e conservare la versione consultabile quando cambia l’informativa. Se cambia il testo promozionale, aggiornare contestualmente la versione nel frontend e in una nuova migrazione. La revoca registra istante e identificativo dell’amministratore. Il riferimento al ristorante impedisce di eliminare una scheda con iscrizioni ancora presenti. Disattivare la raccolta nasconde il modulo e conserva l’archivio.

`swm_public_menu` e `swm_public_special_menus` restituiscono solo l’URL dell’informativa quando la raccolta è attiva. Il recapito per le disiscrizioni resta nelle impostazioni amministrative. Eseguire `supabase/verify/20261201000000_swm_newsletter.sql` dopo l’installazione. Tutti i nove controlli devono restituire `true`.

### Pulizia manuale delle finestre antispam

Per rimuovere i contatori scaduti dei ristoranti inattivi, eseguire questo comando su richiesta da una sessione SQL autorizzata. La soglia è calcolata all’inizio del comando. L’UPDATE modifica solo il contatore, ricontrolla la condizione dopo eventuali attese sulla riga e lascia intatte le finestre correnti. Il numero di righe aggiornate indica quante finestre sono state rimosse.

```sql
update public.swm_restaurants
set newsletter_rate = '{}'::jsonb
where (newsletter_rate->'bucket') < to_jsonb(
  floor(extract(epoch from statement_timestamp()) / 600)::bigint
)
and jsonb_typeof(newsletter_rate->'bucket') = 'number';
```

Il comando opera sulle sole righe dei ristoranti e non è parte della migrazione o della verifica post-installazione. Nello schema versionato i trigger di inizializzazione delle categorie Menù e Drink List scattano soltanto all’inserimento. Se si introduce un trigger generico di UPDATE sul ristorante, verificare gli effetti degli aggiornamenti della sola colonna `newsletter_rate`.
