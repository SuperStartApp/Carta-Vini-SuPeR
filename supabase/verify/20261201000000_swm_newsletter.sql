-- Sola lettura. Ogni riga deve restituire ok = true.
select 'RLS attiva e policy di sola lettura admin' as controllo,
  (select relrowsecurity from pg_class where oid = 'public.swm_newsletter_subscriptions'::regclass)
  and (select count(*) = 1 and bool_and(cmd = 'SELECT' and roles = array['authenticated'::name]
    and qual like '%swm_admin%') from pg_policies
    where schemaname = 'public' and tablename = 'swm_newsletter_subscriptions') as ok
union all
select 'nessun accesso diretto anonimo o scrittura autenticata',
  not has_table_privilege('anon','public.swm_newsletter_subscriptions','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
  and has_table_privilege('authenticated','public.swm_newsletter_subscriptions','SELECT')
  and not has_table_privilege('authenticated','public.swm_newsletter_subscriptions','INSERT,UPDATE,DELETE,TRUNCATE')
  and not has_table_privilege('service_role','public.swm_newsletter_subscriptions','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
union all
select 'iscrizione riservata alla RPC server',
  has_function_privilege('service_role','public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text)','EXECUTE')
  and not has_function_privilege('anon','public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text)','EXECUTE')
  and not has_function_privilege('authenticated','public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text)','EXECUTE')
union all
select 'export e revoca riservati alla sessione autenticata e al controllo admin',
  has_function_privilege('authenticated','public.swm_newsletter_export(uuid)','EXECUTE')
  and has_function_privilege('authenticated','public.swm_newsletter_revoke(uuid)','EXECUTE')
  and not has_function_privilege('anon','public.swm_newsletter_export(uuid)','EXECUTE')
  and not has_function_privilege('anon','public.swm_newsletter_revoke(uuid)','EXECUTE')
  and pg_get_functiondef('public.swm_newsletter_export(uuid)'::regprocedure) like '%swm_admin%'
  and pg_get_functiondef('public.swm_newsletter_revoke(uuid)'::regprocedure) like '%swm_admin%'
union all
select 'unicità per ristorante ed email',
  exists(select 1 from pg_constraint where conrelid = 'public.swm_newsletter_subscriptions'::regclass
    and contype = 'u' and pg_get_constraintdef(oid) = 'UNIQUE (restaurant_id, email)')
union all
select 'attivazione predefinita disabilitata',
  exists(select 1 from information_schema.columns where table_schema = 'public' and table_name = 'swm_restaurants'
    and column_name = 'newsletter_enabled' and column_default = 'false' and is_nullable = 'NO')
union all
select 'contatori atomici persistenti per ristorante',
  pg_get_functiondef('public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text)'::regprocedure) like '%for no key update%newsletter_rate%'
union all
select 'configurazione nelle due RPC pubbliche esistenti',
  has_function_privilege('anon','public.swm_public_menu(text)','EXECUTE')
  and has_function_privilege('anon','public.swm_public_special_menus(text,text)','EXECUTE')
  and pg_get_functiondef('public.swm_public_menu(text)'::regprocedure) like '%has_special_menus%'
  and pg_get_functiondef('public.swm_public_menu(text)'::regprocedure) like '%newsletter_privacy_url%'
  and pg_get_functiondef('public.swm_public_special_menus(text,text)'::regprocedure) like '%newsletter_privacy_url%'
  and pg_get_functiondef('public.swm_public_menu(text)'::regprocedure) not like '%swm_newsletter_subscriptions%'
  and pg_get_functiondef('public.swm_public_special_menus(text,text)'::regprocedure) not like '%swm_newsletter_subscriptions%'
  and pg_get_functiondef('public.swm_public_menu(text)'::regprocedure) not like '%contact_email%'
  and pg_get_functiondef('public.swm_public_special_menus(text,text)'::regprocedure) not like '%contact_email%'
union all
select 'nessun trigger applicativo attivo sugli aggiornamenti del contatore',
  not exists (
    select 1 from pg_trigger t
    where t.tgrelid = 'public.swm_restaurants'::regclass
      and not t.tgisinternal and t.tgenabled <> 'D' and (t.tgtype & 16) <> 0
      and (t.tgattr = ''::int2vector or exists (
        select 1 from pg_attribute a where a.attrelid = t.tgrelid
          and a.attname = 'newsletter_rate' and a.attnum = any(t.tgattr)
      ))
  );
