-- Read-only checks. Every row must return true.
select 'cinque tabelle con RLS' as controllo, count(*) = 5 and bool_and(c.relrowsecurity) as ok
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('swm_special_occasions','swm_special_menus','swm_special_groups','swm_special_items','swm_special_item_allergens')
union all
select 'tabelle riservate, scrittura solo via RPC', count(*) = 5 and bool_and(
  not has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE')
  and has_table_privilege('authenticated',c.oid,'SELECT')
  and not has_table_privilege('authenticated',c.oid,'INSERT,UPDATE,DELETE'))
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('swm_special_occasions','swm_special_menus','swm_special_groups','swm_special_items','swm_special_item_allergens')
union all
select 'pubblico e amministrazione con grant distinti',
  has_function_privilege('anon','public.swm_public_special_menus(text,text)','EXECUTE')
  and not has_function_privilege('anon','public.swm_admin_special_menu(uuid,uuid)','EXECUTE')
  and not has_function_privilege('anon','public.swm_save_special_menu(uuid,uuid,integer,text,jsonb)','EXECUTE')
  and has_function_privilege('authenticated','public.swm_save_special_menu(uuid,uuid,integer,text,jsonb)','EXECUTE')
union all
select 'helper interni senza execute diretto',
  not has_function_privilege('anon','public.swm_special_public_ids(uuid,integer)','EXECUTE')
  and not has_function_privilege('authenticated','public.swm_special_tree(uuid,uuid,boolean)','EXECUTE')
  and not has_function_privilege('authenticated','public.swm_special_status(public.swm_special_occasions,boolean)','EXECUTE')
  and not has_function_privilege('authenticated','public.swm_special_rome(text)','EXECUTE')
union all
select 'vincolo restrittivo verso il catalogo',
  exists(select 1 from pg_constraint where conrelid='public.swm_special_items'::regclass
    and confrelid='public.swm_wines'::regclass and contype='f' and confdeltype='r')
union all
select 'gerarchia e allergeni con FK composte',
  count(*) = 4
from pg_constraint where contype='f' and cardinality(conkey) >= 2
  and (conrelid,confrelid) in (
    ('public.swm_special_menus'::regclass,'public.swm_special_occasions'::regclass),
    ('public.swm_special_groups'::regclass,'public.swm_special_menus'::regclass),
    ('public.swm_special_items'::regclass,'public.swm_special_groups'::regclass),
    ('public.swm_special_item_allergens'::regclass,'public.swm_special_items'::regclass))
union all
select 'firma carta pubblica preservata, indicatore presente',
  has_function_privilege('anon','public.swm_public_menu(text)','EXECUTE')
  and pg_get_functiondef('public.swm_public_menu(text)'::regprocedure) like '%has_special_menus%';
