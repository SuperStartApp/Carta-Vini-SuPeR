-- Controlli in sola lettura dopo l'installazione.
with cards as (
  select public.swm_public_menu(r.slug) as card from public.swm_restaurants r where r.is_published
), categories as (
  select category
  from cards cross join lateral jsonb_array_elements(card->'menus') menu
  cross join lateral jsonb_array_elements(case when (menu->>'is_default')::boolean then card->'menu' else menu->'categories' end) category
)
select 'Il flag formula è obbligatorio e disattivato di default' as controllo, exists (
  select 1 from information_schema.columns where table_schema='public' and table_name='swm_menu_categories'
    and column_name='formula_enabled' and is_nullable='NO' and column_default='false'
) as ok
union all select 'Vincolo convalidato sul prezzo complessivo', exists (
  select 1 from pg_constraint where conrelid='public.swm_menu_categories'::regclass
    and conname='swm_menu_categories_formula_price_check' and convalidated
)
union all select 'Il prezzo individuale ammette NULL', exists (
  select 1 from information_schema.columns where table_schema='public' and table_name='swm_dishes'
    and column_name='price' and is_nullable='YES'
)
union all select 'Le portate senza prezzo appartengono solo a formule', not exists (
  select 1 from public.swm_dishes d join public.swm_menu_categories c
    on c.restaurant_id=d.restaurant_id and c.id=d.category_id
  where d.price is null and not c.formula_enabled
)
union all select 'Entrambe le protezioni sono abilitate', count(*)=2
  from pg_trigger where not tgisinternal and tgenabled in ('O','A')
    and ((tgname='swm_guard_formula_disable' and tgrelid='public.swm_menu_categories'::regclass)
      or (tgname='swm_guard_formula_dish_price' and tgrelid='public.swm_dishes'::regclass))
union all select 'Categorie protette da RLS e lettura anonima diretta negata',
  (select relrowsecurity from pg_class where oid='public.swm_menu_categories'::regclass)
  and not has_table_privilege('anon','public.swm_menu_categories','SELECT')
union all select 'Le formule pubbliche hanno prezzo positivo e portate pubblicabili', not exists (
  select 1 from categories where category ? 'formula'
    and (coalesce((category->'formula'->>'price')::numeric,0)<=0 or jsonb_array_length(category->'dishes')=0)
)
union all select 'Proiezione pubblica distingue prezzi ordinari e portate incluse', not exists (
  select 1 from categories cross join lateral jsonb_array_elements(category->'dishes') dish
  where (category ? 'formula' and dish ? 'price')
    or (not (category ? 'formula') and jsonb_typeof(dish->'price') is distinct from 'number')
);
