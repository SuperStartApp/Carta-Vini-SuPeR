-- Consultazione del catalogo, dei dati applicativi e della proiezione pubblica. Nessuna scrittura.
with routines as (
  select to_regprocedure('public.swm_public_menu(text)') as card,
    to_regprocedure('public.swm_service_menus(uuid)') as menus,
    to_regprocedure('public.swm_service_list(uuid,text,text,uuid,text,integer,uuid)') as dishes,
    to_regprocedure('public.swm_service_pairing_dishes(uuid,text,uuid,text,integer,uuid)') as pairs
), published as (
  select public.swm_public_menu(slug) as card from public.swm_restaurants where is_published
)
select 'Tabella menù protetta da RLS' as controllo, coalesce((
  select relrowsecurity from pg_class where oid = to_regclass('public.swm_menus')
), false) and exists (
  select 1 from pg_policies where schemaname = 'public' and tablename = 'swm_menus'
    and roles = array['authenticated']::name[] and qual like '%swm_admin%' and with_check like '%swm_admin%'
) as ok
union all select 'Nessuna lettura anonima diretta e cancellazione riservata',
  not has_table_privilege('anon','public.swm_menus','SELECT')
  and has_table_privilege('authenticated','public.swm_menus','SELECT')
  and not has_table_privilege('authenticated','public.swm_menus','DELETE')
  and not has_column_privilege('authenticated','public.swm_menus','is_default','UPDATE')
union all select 'Un solo menù predefinito per ristorante', not exists (
  select 1 from public.swm_restaurants r left join public.swm_menus m on m.restaurant_id = r.id and m.is_default
  group by r.id having count(m.id) <> 1
)
union all select 'Vincoli composti e nome categoria univoco nel menù', count(*) = 2
  from pg_constraint where conrelid = 'public.swm_menu_categories'::regclass and convalidated
    and ((conname = 'swm_menu_categories_menu_fk' and confdeltype in ('a','r')
      and pg_get_constraintdef(oid) like 'FOREIGN KEY (restaurant_id, menu_id)%')
      or (conname = 'swm_menu_categories_menu_name_key'
        and pg_get_constraintdef(oid) = 'UNIQUE (restaurant_id, menu_id, name_it)'))
union all select 'Categorie migrate con menù obbligatorio ed eredità ristorante', not exists (
  select 1 from public.swm_menu_categories c left join public.swm_menus m
    on m.restaurant_id = c.restaurant_id and m.id = c.menu_id where m.id is null
)
union all select 'Trigger di inizializzazione e compatibilità inserimenti precedenti', count(*) = 2
  from pg_trigger where not tgisinternal and tgenabled in ('O','A')
    and tgname in ('swm_default_menu_category','swm_seed_menu_categories')
union all select 'RPC pubblica accessibile e contratto precedente presente', coalesce(
  has_function_privilege('anon',card,'EXECUTE') and has_function_privilege('authenticated',card,'EXECUTE'), false)
  and not exists (select 1 from published where card is null or jsonb_typeof(card->'menu') is distinct from 'array'
    or jsonb_typeof(card->'menus') is distinct from 'array') from routines
union all select 'RPC Smart Service estese riservate agli autenticati', coalesce(
  has_function_privilege('authenticated',menus,'EXECUTE') and not has_function_privilege('anon',menus,'EXECUTE')
  and has_function_privilege('authenticated',dishes,'EXECUTE') and not has_function_privilege('anon',dishes,'EXECUTE')
  and has_function_privilege('authenticated',pairs,'EXECUTE') and not has_function_privilege('anon',pairs,'EXECUTE'), false) from routines
union all select 'RPC Smart Service con firme precedenti disponibili',
  to_regprocedure('public.swm_service_list(uuid,text,text,uuid,text,integer)') is not null
  and to_regprocedure('public.swm_service_pairing_dishes(uuid,text,uuid,text,integer)') is not null
union all select 'La carta pubblica espone solo menù attivi e con categorie', not exists (
  select 1 from published cross join lateral jsonb_array_elements(card->'menus') entry
    left join public.swm_restaurants r on r.slug = card->'restaurant'->>'slug'
    left join public.swm_menus m on m.restaurant_id = r.id and m.id::text = entry->>'id'
  where m.active is distinct from true or coalesce(jsonb_array_length(
    case when entry->>'is_default' = 'true' then card->'menu' else entry->'categories' end),0) = 0
);
