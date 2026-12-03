begin;

alter table public.swm_service_settings add column can_glass_prices boolean not null default false;

create function public.swm_service_can_edit_glass_prices(target_restaurant uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.swm_service_restaurants() r
    join public.swm_service_settings s on s.restaurant_id = r.id
    where r.id = target_restaurant and s.can_glass_prices
  );
$$;

create or replace function public.swm_service_modules(target_restaurant uuid)
returns text[] language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(m.kind order by m.position), '{}'::text[])
  from public.swm_restaurants r
  cross join (values ('wines',1),('glass',2),('dishes',3),('drinks',4)) m(kind,position)
  where r.id = target_restaurant and (m.kind <> 'drinks' or r.cocktail_enabled)
    and (public.swm_service_has_access(r.id, m.kind)
      or (m.kind = 'glass' and public.swm_service_can_edit_glass_prices(r.id)));
$$;

create or replace function public.swm_service_list(
  target_restaurant uuid, target_kind text, search_text text default '',
  target_category uuid default null, availability text default 'all', page_number integer default 1
)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  result jsonb;
  can_edit_price boolean := target_kind = 'glass' and public.swm_service_can_edit_glass_prices(target_restaurant);
  needle text := translate(lower(btrim(left(coalesce(search_text,''),100))), 'àèéìòù', 'aeeiou');
begin
  if target_kind is null or not (target_kind = any(public.swm_service_modules(target_restaurant))) then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;
  if page_number is null or page_number not between 1 and 10000
    or availability is null or (availability not in ('all','available','suspended','unavailable')
      and not (target_kind = 'glass' and availability = 'no_price')) then
    raise exception 'Filtro non valido' using errcode = '22023';
  end if;

  with items as (
    select rw.wine_id as id, w.name, cellar.name as winery, w.vintage, w.volume_ml,
      case when target_kind = 'glass' then rw.glass_price else rw.bottle_price end as price,
      c.id as category_id, c.name_it as category, coalesce(rc.position,2147483647) as category_position,
      0 as position, country.name_it as country,
      case when country.code = 'IT' then coalesce(array_position(
        array['piemonte','valledaosta','liguria','lombardia','trentinoaltoadige','veneto','friuliveneziagiulia',
          'emiliaromagna','toscana','umbria','marche','lazio','abruzzo','molise','campania','puglia',
          'basilicata','calabria','sicilia','sardegna'],
        replace(replace(regexp_replace(lower(normalize(region.name_it, NFD)), '[^a-z]', '', 'g'),
          'valledaostavalleedaoste', 'valledaosta'), 'trentinoaltoadigesudtirol', 'trentinoaltoadige')
      ),21) else 0 end as region_position, region.name_it as region,
      case when rw.status <> 'available' then rw.status
        when target_kind = 'glass' and not rw.glass_enabled then 'suspended' else 'available' end as status,
      case when target_kind = 'glass' then rw.status <> 'available'
        else rw.status = 'unavailable' or (rw.status = 'suspended' and not rw.swm_service_suspended) end as blocked,
      case when target_kind = 'glass' then rw.glass_enabled::text else rw.status end as expected
    from public.swm_restaurant_wines rw
    join public.swm_wines w on w.id = rw.wine_id
    join public.swm_wineries cellar on cellar.id = w.winery_id
    join public.swm_regions region on region.id = w.region_id
    join public.swm_countries country on country.id = region.country_id
    join public.swm_wine_categories c on c.id = w.category_id
    left join public.swm_restaurant_wine_categories rc on rc.restaurant_id = rw.restaurant_id and rc.category_id = c.id
    where rw.restaurant_id = target_restaurant and target_kind in ('wines','glass')
      and (target_kind <> 'glass' or can_edit_price or rw.glass_price > 0)
    union all
    select d.id, d.name_it, null, null, null, d.price, c.id, c.name_it, c.position, d.position,
      '', 0, '', d.status, d.status = 'unavailable' or (d.status = 'suspended' and not d.swm_service_suspended), d.status
    from public.swm_dishes d
    join public.swm_menu_categories c on c.restaurant_id = d.restaurant_id and c.id = d.category_id
    where d.restaurant_id = target_restaurant and target_kind = 'dishes'
    union all
    select d.id, d.name_it, null, null, null, d.price, c.id, c.name_it, c.position, d.position,
      '', 0, '', d.status, d.status = 'unavailable' or (d.status = 'suspended' and not d.swm_service_suspended), d.status
    from public.swm_cocktails d
    join public.swm_cocktail_categories c on c.restaurant_id = d.restaurant_id and c.id = d.category_id
    where d.restaurant_id = target_restaurant and target_kind = 'drinks'
  ), matching as (
    select *, case when target_kind = 'glass' and coalesce(price, 0) <= 0 then 'no_price'
      when blocked then 'unavailable' else status end as filter_status
    from items where (target_category is null or category_id = target_category)
      and strpos(translate(lower(concat_ws(' ',name,winery)), 'àèéìòù', 'aeeiou'), needle) > 0
  ), filtered as (
    select * from matching where availability = 'all' or filter_status = availability
  ), page as (
    select id,name,winery,vintage,volume_ml,price,status,blocked,expected,
      row_number() over (order by category_position,category,category_id,country,region_position,region,winery,position,name,id) as ord
    from filtered order by ord limit 25 offset (page_number - 1) * 25
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(page) - 'ord' order by ord) from page), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id',category_id,'name',category) order by category_position,category,category_id)
      from (select distinct category_id,category,category_position from items) categories), '[]'::jsonb),
    'total', (select count(*) from filtered),
    'available', (select count(*) from matching where filter_status = 'available'),
    'suspended', (select count(*) from matching where filter_status = 'suspended'),
    'blocked', (select count(*) from matching where filter_status = 'unavailable'),
    'no_price', (select count(*) from matching where filter_status = 'no_price'),
    'can_edit_price', can_edit_price,
    'can_toggle_glass', target_kind = 'glass' and public.swm_service_has_access(target_restaurant, 'glass')
  ) into result;
  return result;
end;
$$;

create or replace function public.swm_service_set_availability(
  target_restaurant uuid, target_kind text, product uuid, expected text, desired text
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  changed integer;
begin
  if actor is null or target_kind is null or not (target_kind = any(public.swm_service_modules(target_restaurant)))
    or (target_kind = 'glass' and not public.swm_service_has_access(target_restaurant, 'glass')) then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;

  -- Serializza la modifica con revoca, cambio permessi e disattivazione del modulo Drink.
  perform 1 from public.swm_service_memberships
    where user_id = actor and restaurant_id = target_restaurant for share;
  perform 1 from public.swm_service_settings where restaurant_id = target_restaurant for share;
  perform 1 from public.swm_restaurants where id = target_restaurant for share;
  if not (target_kind = any(public.swm_service_modules(target_restaurant)))
    or (target_kind = 'glass' and not public.swm_service_has_access(target_restaurant, 'glass')) then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;

  if target_kind = 'glass' then
    if expected is null or desired is null or expected = desired
      or expected not in ('true','false') or desired not in ('true','false') then
      raise exception 'Transizione non valida' using errcode = '22023';
    end if;
    update public.swm_restaurant_wines set glass_enabled = desired::boolean
    where restaurant_id = target_restaurant and wine_id = product
      and status = 'available' and glass_price > 0 and glass_enabled = expected::boolean;
  else
    if expected is null or desired is null or expected = desired
      or expected not in ('available','suspended') or desired not in ('available','suspended') then
      raise exception 'Transizione non valida' using errcode = '22023';
    end if;
    case target_kind
      when 'wines' then
        update public.swm_restaurant_wines set status = desired, swm_service_suspended = desired = 'suspended'
        where restaurant_id = target_restaurant and wine_id = product and status = expected
          and (expected = 'available' or swm_service_suspended);
      when 'dishes' then
        update public.swm_dishes set status = desired, swm_service_suspended = desired = 'suspended'
        where restaurant_id = target_restaurant and id = product and status = expected
          and (expected = 'available' or swm_service_suspended);
      when 'drinks' then
        update public.swm_cocktails set status = desired, swm_service_suspended = desired = 'suspended'
        where restaurant_id = target_restaurant and id = product and status = expected
          and (expected = 'available' or swm_service_suspended);
    end case;
  end if;
  get diagnostics changed = row_count;
  if changed = 0 then return false; end if;
  insert into public.swm_service_audit_log (restaurant_id,user_id,kind,product_id,previous_state,new_state)
  values (target_restaurant, actor, target_kind, product, expected, desired);
  return true;
end;
$$;

create function public.swm_service_save_glass_price(
  target_restaurant uuid, product uuid, expected_price numeric,
  expected_enabled boolean, expected_status text, desired_price numeric
)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if actor is null or not public.swm_service_can_edit_glass_prices(target_restaurant) then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;
  if expected_enabled is null or expected_status is null
    or expected_status not in ('available','suspended','unavailable')
    or (desired_price is not null and (desired_price not between 0.01 and 999999.99
      or desired_price <> round(desired_price, 2))) then
    raise exception 'Prezzo o stato non valido' using errcode = '22023';
  end if;

  perform 1 from public.swm_service_memberships
    where user_id = actor and restaurant_id = target_restaurant for share;
  perform 1 from public.swm_service_settings where restaurant_id = target_restaurant for share;
  perform 1 from public.swm_restaurants where id = target_restaurant for share;
  if not public.swm_service_can_edit_glass_prices(target_restaurant) then
    raise exception 'Accesso non autorizzato' using errcode = '42501';
  end if;

  update public.swm_restaurant_wines
  set glass_price = desired_price,
      glass_enabled = case
        when desired_price is null then false
        when coalesce(glass_price, 0) <= 0 then true
        else glass_enabled
      end
  where restaurant_id = target_restaurant and wine_id = product
    and glass_price is not distinct from expected_price
    and glass_enabled = expected_enabled and status = expected_status
    and glass_price is distinct from desired_price;
  return found;
end;
$$;

-- Registra anche le modifiche di SuPeR eseguite dal gestionale.
create function public.swm_service_audit_glass_price()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null then
    insert into public.swm_service_audit_log
      (restaurant_id, user_id, kind, product_id, previous_state, new_state)
    values (new.restaurant_id, auth.uid(), 'glass_price', new.wine_id,
      jsonb_build_object('price', old.glass_price, 'enabled', old.glass_enabled)::text,
      jsonb_build_object('price', new.glass_price, 'enabled', new.glass_enabled)::text);
  end if;
  return new;
end;
$$;

alter table public.swm_service_audit_log drop constraint swm_service_audit_log_kind_check;
alter table public.swm_service_audit_log add constraint swm_service_audit_log_kind_check
  check (kind in ('wines','glass','dishes','drinks','pairings','glass_price'));

create trigger swm_service_audit_glass_price after update of glass_price on public.swm_restaurant_wines
for each row when (old.glass_price is distinct from new.glass_price)
execute function public.swm_service_audit_glass_price();

revoke all on function public.swm_service_can_edit_glass_prices(uuid),
  public.swm_service_audit_glass_price(),
  public.swm_service_save_glass_price(uuid,uuid,numeric,boolean,text,numeric)
from public, anon, authenticated;
grant execute on function public.swm_service_save_glass_price(uuid,uuid,numeric,boolean,text,numeric)
to authenticated;

commit;
