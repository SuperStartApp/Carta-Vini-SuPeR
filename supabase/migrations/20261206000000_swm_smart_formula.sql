begin;

alter table public.swm_menu_categories
  add column formula_enabled boolean not null default false,
  add column formula_price numeric(8,2),
  add column formula_description_it text,
  add column formula_description_en text,
  add constraint swm_menu_categories_formula_price_check check (
    (formula_price is null and not formula_enabled)
    or (formula_price is not null and formula_price between 0.01 and 999999.99)
  );

alter table public.swm_dishes alter column price drop not null;

create function public.swm_guard_formula_dish_price()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  if new.price is null then
    -- Lock and version the category so concurrent disabling also conflicts at repeatable read.
    update public.swm_menu_categories set formula_price = formula_price
    where restaurant_id = new.restaurant_id and id = new.category_id and formula_enabled;
    if not found then
      raise exception 'Imposta il prezzo individuale per una categoria ordinaria.' using errcode = 'P8501';
    end if;
  end if;
  return new;
end;
$$;

create function public.swm_guard_formula_disable()
returns trigger language plpgsql security invoker set search_path = ''
as $$
declare
  missing text;
begin
  select string_agg(name, ', ' order by name, id) into missing from (
    select d.name_it as name, d.id from public.swm_dishes d
    where d.restaurant_id=old.restaurant_id and d.category_id=old.id and d.price is null
  ) dishes;
  if missing is not null then
    raise exception 'Imposta il prezzo individuale per: %', missing using errcode = 'P8502';
  end if;
  return new;
end;
$$;

create trigger swm_guard_formula_dish_price before insert or update of price,category_id,restaurant_id
on public.swm_dishes for each row execute function public.swm_guard_formula_dish_price();
create trigger swm_guard_formula_disable before update of formula_enabled
on public.swm_menu_categories for each row when (old.formula_enabled and not new.formula_enabled)
execute function public.swm_guard_formula_disable();

revoke all on function public.swm_guard_formula_dish_price(), public.swm_guard_formula_disable()
from public, anon, authenticated;

create or replace function public.swm_public_menu(restaurant_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with restaurant as (
    select id, name, slug, logo_url, primary_color, cocktail_enabled, instagram_url, show_glass_section, newsletter_enabled, newsletter_privacy_url
    from public.swm_restaurants
    where slug = restaurant_slug and is_published
  ),
  visible_wines as (
    select rw.wine_id as id, rw.bottle_price,
      case when rw.glass_enabled and rw.glass_price > 0 then rw.glass_price end as glass_price, rw.status,
      w.name, w.image_url, w.vintage, w.volume_ml, w.alcohol_pct,
      w.nose_it, w.nose_en, w.palate_it, w.palate_en,
      case when ap.id is not null then jsonb_build_object('id', ap.id, 'name', ap.name) end as appellation,
      w.appellation_detail,
      (
        select jsonb_agg(jsonb_build_object('id', wc.id, 'name_it', wc.name_it, 'name_en', wc.name_en)
          order by wc.name_it, wc.id)
        from public.swm_wine_characteristic_links link
        join public.swm_wine_characteristics wc on wc.id = link.characteristic_id
        where link.wine_id = w.id
      ) as characteristics,
      c.id as category_id,
      jsonb_build_object('id', cellar.id, 'name', cellar.name) as winery,
      jsonb_build_object('id', region.id, 'name_it', region.name_it,
        'name_en', coalesce(nullif(btrim(region.name_en), ''), region.name_it)) as region,
      jsonb_build_object('id', country.id, 'code', country.code, 'name_it', country.name_it,
        'name_en', coalesce(nullif(btrim(country.name_en), ''), country.name_it)) as country,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'percentage', wg.percentage)
          order by g.name, g.id)
        from public.swm_wine_grapes wg
        join public.swm_grapes g on g.id = wg.grape_id
        where wg.wine_id = w.id
      ), '[]'::jsonb) as grapes,
      coalesce((
        select jsonb_agg(jsonb_build_object('id', a.id, 'name_it', a.name_it, 'name_en', a.name_en)
          order by a.name_it, a.id)
        from public.swm_wine_aging wa
        join public.swm_aging_methods a on a.id = wa.aging_method_id
        where wa.wine_id = w.id
      ), '[]'::jsonb) as aging
    from restaurant r
    join public.swm_restaurant_wines rw on rw.restaurant_id = r.id
    join public.swm_wines w on w.id = rw.wine_id
    join public.swm_wine_categories c on c.id = w.category_id
    left join public.swm_appellations ap on ap.id = w.appellation_id
    join public.swm_wineries cellar on cellar.id = w.winery_id
    join public.swm_regions region on region.id = w.region_id
    join public.swm_countries country on country.id = region.country_id
    where rw.status = 'available'
  ),
  visible_dishes as (
    select d.id, d.category_id, d.position, d.name_it, d.name_en,
      d.description_it, d.description_en, case when not c.formula_enabled then d.price end as price, d.status,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id, 'name_it', a.name_it, 'name_en', a.name_en,
          'description_it', a.description_it, 'description_en', a.description_en
        ) order by a.id)
        from public.swm_dish_allergens da
        join public.swm_allergens a on a.id = da.allergen_id
        where da.restaurant_id = d.restaurant_id and da.dish_id = d.id
      ), '[]'::jsonb) as allergens,
      coalesce(recommendations.ids, '[]'::jsonb) as paired_wine_ids,
      coalesce(recommendations.modes, '[]'::jsonb) as pairings
    from restaurant r
    join public.swm_dishes d on d.restaurant_id = r.id
    join public.swm_menu_categories c on c.restaurant_id = d.restaurant_id and c.id = d.category_id
    join public.swm_menus m on m.restaurant_id = c.restaurant_id and m.id = c.menu_id and m.active
    left join lateral (
      select jsonb_agg(p.wine_id order by p.slot) as ids,
        jsonb_agg(jsonb_build_object('wine_id',p.wine_id,'mode',p.serving_mode) order by p.slot) as modes
      from public.swm_dish_pairings p join visible_wines w on w.id=p.wine_id
      where p.restaurant_id=d.restaurant_id and p.dish_id=d.id
        and (p.serving_mode<>'glass' or w.glass_price is not null)
    ) recommendations on true
    where d.status = 'available'
  ),
  dishes_by_category as (
    select d.category_id, jsonb_agg(jsonb_strip_nulls(to_jsonb(d) - 'category_id' - 'position')
      order by d.position, d.name_it, d.id) as dishes
    from visible_dishes d group by d.category_id
  ),
  menu_categories as (
    select c.menu_id, jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', c.id, 'name_it', c.name_it,
      'name_en', coalesce(nullif(btrim(c.name_en), ''), c.name_it), 'dishes', entries.dishes,
      'formula', case when c.formula_enabled then jsonb_build_object(
        'price',c.formula_price,'description_it',c.formula_description_it,'description_en',c.formula_description_en) end
    )) order by c.position, c.name_it, c.id) as categories
    from restaurant r
    join public.swm_menu_categories c on c.restaurant_id = r.id
    join dishes_by_category entries on entries.category_id = c.id
    group by c.menu_id
  ),
  visible_cocktails as (
    select c.id, c.category_id, c.position, c.name_it, c.name_en, c.description_it, c.description_en, c.price,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', a.id, 'name_it', a.name_it, 'name_en', a.name_en,
          'description_it', a.description_it, 'description_en', a.description_en
        ) order by a.id)
        from public.swm_cocktail_allergens ca
        join public.swm_allergens a on a.id = ca.allergen_id
        where ca.restaurant_id = c.restaurant_id and ca.cocktail_id = c.id
      ), '[]'::jsonb) as allergens
    from restaurant r
    join public.swm_cocktails c on c.restaurant_id = r.id
    where r.cocktail_enabled and c.status = 'available'
  )
  select jsonb_build_object(
    'restaurant', jsonb_strip_nulls(jsonb_build_object(
      'name', r.name, 'slug', r.slug, 'logo_url', r.logo_url, 'primary_color', r.primary_color,
      'instagram_url', r.instagram_url, 'show_glass_section', r.show_glass_section, 'newsletter', case when r.newsletter_enabled then jsonb_build_object('privacy_url',r.newsletter_privacy_url) end
    )),
    'has_special_menus', exists (select 1 from public.swm_special_public_ids(r.id,1)),
    'wine_categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'name_it', c.name_it,
        'name_en', coalesce(nullif(btrim(c.name_en), ''), c.name_it)
      ) order by config.position nulls last, c.name_it, c.id)
      from public.swm_wine_categories c
      left join public.swm_restaurant_wine_categories config
        on config.restaurant_id = r.id and config.category_id = c.id
      where exists (select 1 from visible_wines w where w.category_id = c.id)
    ), '[]'::jsonb),
    'wines', coalesce((
      select jsonb_agg(jsonb_strip_nulls(to_jsonb(w)) order by w.country ->> 'name_it',
        w.country ->> 'id', w.region ->> 'name_it', w.region ->> 'id',
        w.winery ->> 'name', w.winery ->> 'id', w.name, w.id)
      from visible_wines w
    ), '[]'::jsonb),
    'cocktails', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', c.id, 'name_it', c.name_it,
        'name_en', coalesce(nullif(btrim(c.name_en), ''), c.name_it), 'cocktails', entries.cocktails
      )) order by c.position, c.name_it, c.id)
      from public.swm_cocktail_categories c
      cross join lateral (
        select jsonb_agg(jsonb_strip_nulls(to_jsonb(drink) - 'category_id' - 'position')
          order by drink.position, drink.name_it, drink.id) as cocktails
        from visible_cocktails drink where drink.category_id = c.id
      ) entries
      where c.restaurant_id = r.id and entries.cocktails is not null
    ), '[]'::jsonb),
    'menu', coalesce((select c.categories from menu_categories c
      join public.swm_menus m on m.id = c.menu_id and m.restaurant_id = r.id
      where m.is_default), '[]'::jsonb),
    'menus', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'id', m.id, 'name_it', m.name_it, 'name_en', m.name_en, 'subtitle_it', m.subtitle_it,
      'subtitle_en', m.subtitle_en, 'position', m.position, 'is_default', m.is_default,
      'categories', case when not m.is_default then c.categories end
    )) order by m.position,m.name_it,m.id)
    from public.swm_menus m join menu_categories c on c.menu_id = m.id
    where m.restaurant_id = r.id), '[]'::jsonb)
  )
  from restaurant r;
$$;

create or replace function public.swm_service_list(
  target_restaurant uuid, target_kind text, search_text text,
  target_category uuid, availability text, page_number integer, target_menu uuid
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  needle text := translate(lower(btrim(left(coalesce(search_text,''),100))), 'àèéìòù', 'aeeiou');
begin
  if target_kind is distinct from 'dishes' or not public.swm_service_has_access(target_restaurant, 'dishes') then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;
  if page_number is null or page_number not between 1 and 10000
    or availability is null or availability not in ('all','available','suspended','unavailable') then
    raise exception 'Filtro non valido' using errcode = '22023';
  end if;

  return (with categories as (
    select c.id,c.name_it,c.position,c.formula_enabled
    from public.swm_menu_categories c
    where c.restaurant_id = target_restaurant and (target_menu is null or c.menu_id = target_menu)
      and exists (select 1 from public.swm_dishes d
        where d.restaurant_id = c.restaurant_id and d.category_id = c.id)
  ), matching as (
    select d.id,d.name_it as name,case when not c.formula_enabled then d.price end as price,
      case when c.formula_enabled then c.name_it end as formula_name,d.status,d.status as expected,d.position,
      c.id as category_id,c.position as category_position,c.name_it as category,
      d.status = 'unavailable' or (d.status = 'suspended' and not d.swm_service_suspended) as blocked
    from categories c
    join public.swm_dishes d on d.restaurant_id = target_restaurant and d.category_id = c.id
    where (target_category is null or c.id = target_category)
      and strpos(translate(lower(d.name_it), 'àèéìòù', 'aeeiou'), needle) > 0
  ), classified as (
    select *, case when blocked then 'unavailable' else status end as filter_status from matching
  ), filtered as (
    select * from classified where availability = 'all' or filter_status = availability
  ), page as (
    select id,name,price,status,blocked,expected,formula_name,
      row_number() over (order by category_position,category,category_id,position,name,id) as ord
    from filtered order by ord limit 25 offset (page_number - 1) * 25
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(page) - 'ord' order by ord) from page), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name_it)
      order by position,name_it,id) from categories), '[]'::jsonb),
    'total', (select count(*) from filtered),
    'available', (select count(*) from classified where filter_status = 'available'),
    'suspended', (select count(*) from classified where filter_status = 'suspended'),
    'blocked', (select count(*) from classified where filter_status = 'unavailable'),
    'no_price', 0, 'can_edit_price', false, 'can_toggle_glass', false
  ));
end;
$$;

create or replace function public.swm_service_pairing_dishes(target_restaurant uuid, search_text text,
  target_category uuid, pairing_filter text, page_number integer, target_menu uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.swm_service_has_access(target_restaurant, 'pairings') then
    raise exception 'Accesso negato' using errcode = '42501';
  end if;
  return (with filtered as (
    select d.id, d.name_it as name, c.name_it as category, c.position as category_position,
      d.position, d.status, case when c.formula_enabled then c.name_it end as formula_name, coalesce(p.wines, '[]'::jsonb) as wines
    from public.swm_dishes d
    join public.swm_menu_categories c on c.id = d.category_id and c.restaurant_id = d.restaurant_id
    left join lateral (
      select jsonb_agg(jsonb_build_object('id',w.id,'name',w.name,'winery',b.name,
        'vintage',w.vintage,'volume_ml',w.volume_ml,'status',a.status,'mode',p.serving_mode,'can_glass',coalesce(a.glass_enabled and a.glass_price>0,false)) order by p.slot) as wines
      from public.swm_dish_pairings p
      join public.swm_restaurant_wines a using (restaurant_id,wine_id)
      join public.swm_wines w on w.id = p.wine_id
      join public.swm_wineries b on b.id = w.winery_id
      where p.restaurant_id = target_restaurant and p.dish_id = d.id
    ) p on true
    where d.restaurant_id = target_restaurant
      and (target_menu is null or c.menu_id = target_menu)
      and (target_category is null or d.category_id = target_category)
      and strpos(lower(d.name_it),lower(left(coalesce(search_text,''),100))) > 0
      and case pairing_filter when 'with' then p.wines is not null when 'without' then p.wines is null else true end
  ), items as (
    select * from filtered order by category_position, category, position, name, id
    limit 25 offset (least(greatest(coalesce(page_number,1),1),10000)-1)*25
  ) select jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(i)
    order by i.category_position,i.category,i.position,i.name,i.id) from items i),'[]'::jsonb),
    'total',(select count(*) from filtered),'categories',coalesce((select jsonb_agg(
      jsonb_build_object('id',c.id,'name',c.name_it) order by c.position,c.name_it,c.id)
      from public.swm_menu_categories c where c.restaurant_id = target_restaurant and (target_menu is null or c.menu_id = target_menu)),'[]'::jsonb)));
end;
$$;

create or replace function public.swm_save_dish(
  dish_data jsonb,
  allergen_ids smallint[],
  wine_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  dish public.swm_dishes;
  selected_menu uuid := nullif(dish_data ->> 'menu_id', '')::uuid;
  saved_id uuid;
  previous_category uuid;
  previous_status text;
  previous_price numeric;
  next_position integer;
  previous_pairs jsonb;
  previous_modes jsonb;
  selected_modes text[];
begin
  dish := jsonb_populate_record(null::public.swm_dishes, dish_data);

  -- Serializza i salvataggi di schede dello stesso ristorante.
  perform 1 from public.swm_restaurants where id = dish.restaurant_id for no key update;
  if not found then
    raise exception 'Ristorante non trovato o accesso negato' using errcode = '42501';
  end if;

  if dish.id is not null then
    select d.category_id, d.position, d.status, d.price into previous_category, next_position, previous_status, previous_price
    from public.swm_dishes d
    where d.restaurant_id = dish.restaurant_id and d.id = dish.id
    for update;
    if not found then
      raise exception 'Piatto non trovato o accesso negato' using errcode = '42501';
    end if;
    if dish_data ? 'expected_status' and previous_status is distinct from (dish_data ->> 'expected_status') then
      raise exception 'La disponibilità è cambiata' using errcode = '40001';
    end if;
  end if;

  if dish.id is not null and not (dish_data ? 'price') then
    dish.price := previous_price;
  end if;

  if selected_menu is not null then
    perform 1 from public.swm_menu_categories c
    where c.restaurant_id = dish.restaurant_id and c.menu_id = selected_menu and c.id = dish.category_id
    for no key update;
    if not found or (previous_category is not null and not exists (
      select 1 from public.swm_menu_categories c
      where c.restaurant_id = dish.restaurant_id and c.menu_id = selected_menu and c.id = previous_category
    )) then
      raise exception 'Categoria non appartenente al menù selezionato' using errcode = '23503';
    end if;
  end if;

  if dish.id is not null then
    select coalesce(jsonb_agg(p.wine_id order by p.slot), '[]'::jsonb)  , coalesce(jsonb_agg(p.serving_mode order by p.slot),'[]'::jsonb) into previous_pairs,previous_modes
    from public.swm_dish_pairings p where p.restaurant_id = dish.restaurant_id and p.dish_id = dish.id;
    if (dish_data ? 'expected_pairings' and previous_pairs is distinct from dish_data->'expected_pairings')
      or (dish_data ? 'expected_modes' and previous_modes is distinct from dish_data->'expected_modes') then
      raise exception 'Gli abbinamenti sono cambiati' using errcode = '40001';
    end if;
  end if;

  if dish_data ? 'serving_modes' then
    if jsonb_typeof(dish_data->'serving_modes') is distinct from 'array' then
      raise exception 'Modalità non valide' using errcode='22023';
    end if;
    if jsonb_array_length(dish_data->'serving_modes') <> coalesce(cardinality(wine_ids),0)
      or exists (select 1 from jsonb_array_elements_text(dish_data->'serving_modes') m
        where m is null or m not in ('bottle','glass','both')) then
      raise exception 'Modalità non valide' using errcode='22023';
    end if;
  end if;
  select coalesce(array_agg(coalesce(dish_data->'serving_modes'->>(w.slot::integer-1),p.serving_mode,'bottle') order by w.slot),'{}'::text[])
    into selected_modes from unnest(wine_ids) with ordinality w(id,slot)
    left join public.swm_dish_pairings p on p.restaurant_id=dish.restaurant_id and p.dish_id=dish.id and p.wine_id=w.id;
  perform 1 from public.swm_restaurant_wines a where a.restaurant_id=dish.restaurant_id and a.wine_id=any(wine_ids)
    order by a.wine_id for share;
  if exists (select 1 from unnest(wine_ids,selected_modes) w(id,mode)
    join public.swm_restaurant_wines a on a.restaurant_id=dish.restaurant_id and a.wine_id=w.id
    left join public.swm_dish_pairings p on p.restaurant_id=dish.restaurant_id and p.wine_id=w.id
      and p.dish_id=coalesce(dish.id,(dish_data->>'pairing_source')::uuid)
    where w.mode<>'bottle' and (not a.glass_enabled or coalesce(a.glass_price,0)<=0)
      and p.serving_mode is distinct from w.mode) then
    raise exception 'Mescita non disponibile' using errcode='22023';
  end if;
  if previous_category is distinct from dish.category_id then
    select least(coalesce(max(d.position)::bigint + 10, 0), 2147483647)::integer into next_position
    from public.swm_dishes d
    where d.restaurant_id = dish.restaurant_id and d.category_id = dish.category_id;
  end if;

  if dish.id is null then
    insert into public.swm_dishes (
      restaurant_id, category_id, name_it, name_en, description_it, description_en, price, status, position
    ) values (
      dish.restaurant_id, dish.category_id, dish.name_it, dish.name_en, dish.description_it,
      dish.description_en, dish.price, dish.status, next_position
    ) returning id into saved_id;
  else
    update public.swm_dishes d
    set (category_id, name_it, name_en, description_it, description_en, price, status, position) =
      (dish.category_id, dish.name_it, dish.name_en, dish.description_it, dish.description_en,
        dish.price, dish.status, next_position)
    where d.restaurant_id = dish.restaurant_id and d.id = dish.id
    returning id into saved_id;

    delete from public.swm_dish_allergens where restaurant_id = dish.restaurant_id and dish_id = saved_id;
    delete from public.swm_dish_pairings where restaurant_id = dish.restaurant_id and dish_id = saved_id;
  end if;

  insert into public.swm_dish_allergens (restaurant_id, dish_id, allergen_id)
  select dish.restaurant_id, saved_id, allergen_id from unnest(allergen_ids) as items(allergen_id);

  insert into public.swm_dish_pairings (restaurant_id, dish_id, wine_id, slot, serving_mode)
  select dish.restaurant_id, saved_id, item.wine_id, item.slot, item.mode
  from unnest(wine_ids,selected_modes) with ordinality as item(wine_id, mode, slot);

  return saved_id;
end;
$$;

commit;
