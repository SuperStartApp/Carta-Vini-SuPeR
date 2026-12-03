-- Consultazione del solo catalogo PostgreSQL. Non modifica dati o permessi.
with routines as (
  select to_regprocedure('public.swm_service_save_glass_price(uuid,uuid,numeric,boolean,text,numeric)') as save,
    to_regprocedure('public.swm_service_audit_glass_price()') as audit,
    to_regprocedure('public.swm_service_can_edit_glass_prices(uuid)') as permission,
    to_regprocedure('public.swm_service_modules(uuid)') as modules,
    to_regprocedure('public.swm_service_list(uuid,text,text,uuid,text,integer)') as list,
    to_regprocedure('public.swm_service_set_availability(uuid,text,uuid,text,text)') as toggle
)
select 'Permesso prezzi con default disabilitato' as controllo, exists (
  select 1 from information_schema.columns where table_schema = 'public'
    and table_name = 'swm_service_settings' and column_name = 'can_glass_prices'
    and data_type = 'boolean' and is_nullable = 'NO' and column_default = 'false'
) as ok
union all select 'RPC di scrittura riservata alla sessione autenticata', coalesce(
  has_function_privilege('authenticated', save, 'EXECUTE') and not has_function_privilege('anon', save, 'EXECUTE')
  and exists (select 1 from pg_proc where oid = save and prosecdef), false) from routines
union all select 'Controlli interni protetti', coalesce(
  not has_function_privilege('authenticated', permission, 'EXECUTE')
  and not has_function_privilege('anon', permission, 'EXECUTE')
  and not has_function_privilege('authenticated', audit, 'EXECUTE')
  and not has_function_privilege('anon', audit, 'EXECUTE'), false) from routines
union all select 'Modulo, filtro riservato ai prezzi e disponibilità indipendente', coalesce(
  pg_get_functiondef(modules) like '%swm_service_can_edit_glass_prices%'
  and pg_get_functiondef(list) like '%no_price%can_edit_price%can_toggle_glass%'
  and pg_get_functiondef(list) like '%target_kind <> ''glass'' or can_edit_price or rw.glass_price > 0%'
  and pg_get_functiondef(toggle) like '%swm_service_has_access(target_restaurant, ''glass'')%', false) from routines
union all select 'Scrittura confronta prezzo, disponibilità e stato attesi', coalesce(
  pg_get_functiondef(save) like '%glass_price is not distinct from expected_price%'
  and pg_get_functiondef(save) like '%glass_enabled = expected_enabled and status = expected_status%', false) from routines
union all select 'Audit prezzo attivo con RLS', exists (
  select 1 from pg_trigger where tgrelid = 'public.swm_restaurant_wines'::regclass
    and tgname = 'swm_service_audit_glass_price' and tgfoid = audit and tgenabled in ('O','A')
) and exists (
  select 1 from pg_constraint c join pg_class t on t.oid = c.conrelid
  where c.conrelid = 'public.swm_service_audit_log'::regclass and t.relrowsecurity
    and c.conname = 'swm_service_audit_log_kind_check' and pg_get_constraintdef(c.oid) like '%glass_price%'
) from routines
union all select 'Proiezione pubblica con prezzo attivo, visibilità e Newsletter Studio', coalesce(
  pg_get_functiondef(to_regprocedure('public.swm_public_menu(text)')) like '%glass_enabled%glass_price > 0%newsletter%'
  and pg_get_functiondef(to_regprocedure('public.swm_public_menu(text)')) like '%show_glass_section%', false);
