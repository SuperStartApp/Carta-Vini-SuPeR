begin;

create table public.swm_special_occasions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.swm_restaurants on delete cascade,
  slug text not null check (length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_it text not null check (length(btrim(title_it)) between 1 and 160),
  title_en text check (length(title_en) <= 160),
  description_it text check (length(description_it) <= 3000),
  description_en text check (length(description_en) <= 3000),
  conditions_it text check (length(conditions_it) <= 3000),
  conditions_en text check (length(conditions_en) <= 3000),
  valid_from date, valid_until date,
  publish_from timestamptz, publish_until timestamptz,
  active boolean not null default false,
  position integer not null default 0 check (position between 0 and 9999),
  booking_kind text, booking_value text,
  booking_it text check (length(booking_it) <= 100),
  booking_en text check (length(booking_en) <= 100),
  revision integer not null default 1,
  unique (restaurant_id, slug), unique (restaurant_id, id),
  check (valid_from is null or extract(year from valid_from) between 1 and 9999),
  check (valid_until is null or extract(year from valid_until) between 1 and 9999),
  check (valid_until >= valid_from),
  check (publish_until > publish_from),
  check ((booking_kind is null and booking_value is null) or
    (booking_kind is not null and booking_value is not null and length(booking_value) <= 1000 and
      case booking_kind
        when 'web' then booking_value ~ '^https://([a-zA-Z0-9-]+\.)+[a-zA-Z0-9-]+([/?#][^[:space:]\\]*)?$'
        when 'phone' then booking_value ~ '^\+[1-9][0-9]{6,14}$'
        when 'whatsapp' then booking_value ~ '^\+[1-9][0-9]{6,14}$'
        when 'email' then booking_value ~ '^[a-zA-Z0-9._+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$'
        else false end))
);

create table public.swm_special_menus (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  occasion_id uuid not null,
  title_it text not null check (length(btrim(title_it)) between 1 and 160),
  title_en text check (length(title_en) <= 160),
  description_it text check (length(description_it) <= 3000),
  description_en text check (length(description_en) <= 3000),
  inclusions_it text check (length(inclusions_it) <= 3000),
  inclusions_en text check (length(inclusions_en) <= 3000),
  price numeric(9,2) check (price >= 0 and price <> 'NaN'::numeric),
  price_label_it text check (length(price_label_it) <= 100),
  price_label_en text check (length(price_label_en) <= 100),
  active boolean not null default true,
  position integer not null,
  unique (restaurant_id, id),
  foreign key (restaurant_id, occasion_id) references public.swm_special_occasions(restaurant_id,id) on delete cascade
);

create table public.swm_special_groups (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  menu_id uuid not null,
  title_it text not null check (length(btrim(title_it)) between 1 and 160),
  title_en text check (length(title_en) <= 160),
  position integer not null,
  unique (restaurant_id, id),
  foreign key (restaurant_id, menu_id) references public.swm_special_menus(restaurant_id,id) on delete cascade
);

create table public.swm_special_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null,
  group_id uuid not null,
  kind text not null check (kind in ('dish','wine','text')),
  title_it text check (length(title_it) <= 160),
  title_en text check (length(title_en) <= 160),
  description_it text check (length(description_it) <= 3000),
  description_en text check (length(description_en) <= 3000),
  wine_id uuid references public.swm_wines(id) on delete restrict,
  position integer not null,
  unique (restaurant_id, id, kind),
  foreign key (restaurant_id, group_id) references public.swm_special_groups(restaurant_id,id) on delete cascade,
  check ((kind = 'wine') = (wine_id is not null)),
  check (kind <> 'dish' or coalesce(length(btrim(title_it)),0) > 0),
  check (kind <> 'text' or coalesce(length(btrim(title_it)),0) + coalesce(length(btrim(description_it)),0) > 0)
);

create table public.swm_special_item_allergens (
  restaurant_id uuid not null,
  item_id uuid not null,
  item_kind text not null default 'dish' check (item_kind = 'dish'),
  allergen_id smallint not null references public.swm_allergens(id),
  primary key (restaurant_id, item_id, allergen_id),
  foreign key (restaurant_id, item_id, item_kind) references public.swm_special_items(restaurant_id,id,kind) on delete cascade
);

create index swm_special_occasions_active on public.swm_special_occasions(restaurant_id,position,id) where active;
create index swm_special_menus_parent on public.swm_special_menus(restaurant_id,occasion_id,position,id);
create index swm_special_groups_parent on public.swm_special_groups(restaurant_id,menu_id,position,id);
create index swm_special_items_parent on public.swm_special_items(restaurant_id,group_id,position,id);
create index swm_special_items_wine on public.swm_special_items(wine_id) where wine_id is not null;

do $$
declare tbl text;
begin
  foreach tbl in array array['swm_special_occasions','swm_special_menus','swm_special_groups','swm_special_items','swm_special_item_allergens'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('revoke all on public.%I from public, anon, authenticated', tbl);
    execute format('grant select on public.%I to authenticated', tbl);
    execute format('create policy swm_special_admin_read on public.%I for select to authenticated using ((select auth.jwt()->''app_metadata''->''swm_admin'') = ''true''::jsonb)', tbl);
  end loop;
end $$;

create function public.swm_special_public_ids(target_restaurant uuid, max_results integer default null)
returns setof uuid language sql stable set search_path = '' as $$
  select o.id from public.swm_special_occasions o
  join public.swm_restaurants r on r.id = o.restaurant_id and r.is_published
  where o.restaurant_id = target_restaurant and o.active
    and (o.publish_from is null or o.publish_from <= statement_timestamp())
    and (o.publish_until is null or o.publish_until > statement_timestamp())
    and exists (
      select 1 from public.swm_special_menus m
      join public.swm_special_groups g on (g.restaurant_id,g.menu_id) = (m.restaurant_id,m.id)
      join public.swm_special_items i on (i.restaurant_id,i.group_id) = (g.restaurant_id,g.id)
      where (m.restaurant_id,m.occasion_id) = (o.restaurant_id,o.id) and m.active
    ) limit max_results;
$$;

create function public.swm_special_status(o public.swm_special_occasions, restaurant_published boolean)
returns text language sql stable set search_path = '' as $$
  select case
    when not o.active then 'disabled'
    when o.publish_until <= statement_timestamp() then 'expired'
    when not restaurant_published or not exists (
      select 1 from public.swm_special_menus m
      join public.swm_special_groups g on (g.restaurant_id,g.menu_id)=(m.restaurant_id,m.id)
      join public.swm_special_items i on (i.restaurant_id,i.group_id)=(g.restaurant_id,g.id)
      where (m.restaurant_id,m.occasion_id)=(o.restaurant_id,o.id) and m.active
    ) then 'incomplete'
    when o.publish_from > statement_timestamp() then 'scheduled'
    else 'published'
  end;
$$;

create function public.swm_special_tree(target_restaurant uuid, target_occasion uuid, published_only boolean)
returns jsonb language sql stable set search_path = '' as $$
  select (case when published_only then to_jsonb(o) - array['restaurant_id','active','publish_from','publish_until','revision','position']
    else to_jsonb(o) || jsonb_build_object('publication_status',public.swm_special_status(o,r.is_published),
      'publish_from',to_char(o.publish_from at time zone 'Europe/Rome','YYYY-MM-DD"T"HH24:MI'),
      'publish_until',to_char(o.publish_until at time zone 'Europe/Rome','YYYY-MM-DD"T"HH24:MI')) end)
    || jsonb_build_object('menus',coalesce((
      select jsonb_agg((to_jsonb(m) - array['restaurant_id','occasion_id','active','position']) ||
        (case when published_only then '{}'::jsonb else jsonb_build_object('active',m.active) end) ||
        jsonb_build_object('groups',coalesce((
          select jsonb_agg((to_jsonb(g) - array['restaurant_id','menu_id','position']) ||
            jsonb_build_object('items',coalesce((
              select jsonb_agg((to_jsonb(i) - array['restaurant_id','group_id','position']) || jsonb_build_object(
                'allergens',coalesce((
                  select jsonb_agg(a.allergen_id order by a.allergen_id) from public.swm_special_item_allergens a
                  where (a.restaurant_id,a.item_id) = (i.restaurant_id,i.id)
                ),'[]'::jsonb),
                'wine',case when w.id is not null then jsonb_build_object(
                  'name',w.name,'winery',b.name,'vintage',w.vintage,'volume_ml',w.volume_ml,
                  'image_url',w.image_url,'alcohol_pct',w.alcohol_pct,
                  'region_it',region.name_it,'region_en',region.name_en,
                  'grapes',coalesce((
                    select jsonb_agg(jsonb_build_object('name',grape.name,'percentage',wg.percentage) order by grape.name,grape.id)
                    from public.swm_wine_grapes wg join public.swm_grapes grape on grape.id=wg.grape_id
                    where wg.wine_id=w.id
                  ),'[]'::jsonb),
                  'appellation',ap.name,'appellation_detail',w.appellation_detail,
                  'nose_it',w.nose_it,'nose_en',w.nose_en,'palate_it',w.palate_it,'palate_en',w.palate_en) end
                ) order by i.position,i.id)
              from public.swm_special_items i
              left join public.swm_wines w on w.id = i.wine_id
              left join public.swm_wineries b on b.id = w.winery_id
              left join public.swm_appellations ap on ap.id = w.appellation_id
              left join public.swm_regions region on region.id=w.region_id
              where (i.restaurant_id,i.group_id) = (g.restaurant_id,g.id)
            ),'[]'::jsonb)) order by g.position,g.id)
          from public.swm_special_groups g
          where (g.restaurant_id,g.menu_id) = (m.restaurant_id,m.id)
            and (not published_only or exists (select 1 from public.swm_special_items i
              where (i.restaurant_id,i.group_id) = (g.restaurant_id,g.id)))
        ),'[]'::jsonb)) order by m.position,m.id)
      from public.swm_special_menus m
      where (m.restaurant_id,m.occasion_id) = (o.restaurant_id,o.id)
        and (not published_only or (m.active and exists (
          select 1 from public.swm_special_groups g join public.swm_special_items i
            on (i.restaurant_id,i.group_id) = (g.restaurant_id,g.id)
          where (g.restaurant_id,g.menu_id) = (m.restaurant_id,m.id))))
    ),'[]'::jsonb))
  from public.swm_special_occasions o join public.swm_restaurants r on r.id=o.restaurant_id
  where (o.restaurant_id,o.id) = (target_restaurant,target_occasion);
$$;

create function public.swm_public_special_menus(restaurant_slug text, occasion_slug text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'restaurant',jsonb_build_object('name',r.name,'slug',r.slug,'logo_url',r.logo_url,
      'primary_color',r.primary_color,'instagram_url',r.instagram_url),
    'sections',case when occasion_slug is not null then jsonb_build_object(
      'wine',exists(select 1 from public.swm_restaurant_wines w where w.restaurant_id=r.id and w.status='available'),
      'menu',exists(select 1 from public.swm_dishes d where d.restaurant_id=r.id and d.status='available'),
      'cocktail',r.cocktail_enabled and exists(select 1 from public.swm_cocktails c where c.restaurant_id=r.id and c.status='available')
    ) end,
    'occasions',coalesce((
      select jsonb_agg(jsonb_build_object('slug',o.slug,'title_it',o.title_it,'title_en',o.title_en) order by o.position,o.id)
      from public.swm_special_public_ids(r.id) ids(id)
      join public.swm_special_occasions o on o.id = ids.id
    ),'[]'::jsonb),
    'occasion',(
      select public.swm_special_tree(r.id,o.id,true)
      from public.swm_special_public_ids(r.id) ids(id)
      join public.swm_special_occasions o on o.id = ids.id
      where occasion_slug is null or o.slug = occasion_slug
      order by o.position,o.id limit 1
    ))
  from public.swm_restaurants r where r.slug = restaurant_slug and r.is_published;
$$;

create function public.swm_admin_special_menu(target_restaurant uuid, target_occasion uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if (auth.jwt()->'app_metadata'->'swm_admin') is distinct from 'true'::jsonb then
    raise exception 'Accesso riservato' using errcode = '42501';
  end if;
  if target_occasion is null then
    return (select coalesce(jsonb_agg(jsonb_build_object(
      'id',o.id,'slug',o.slug,'title_it',o.title_it,'publication_status',public.swm_special_status(o,r.is_published),
      'menus',coalesce((
        select jsonb_agg(jsonb_build_object('id',m.id,'title_it',m.title_it,'active',m.active)
          order by m.position,m.id)
        from public.swm_special_menus m
        where (m.restaurant_id,m.occasion_id)=(o.restaurant_id,o.id) and exists (
          select 1 from public.swm_special_groups g join public.swm_special_items i
            on (i.restaurant_id,i.group_id)=(g.restaurant_id,g.id)
          where (g.restaurant_id,g.menu_id)=(m.restaurant_id,m.id)
        )
      ),'[]'::jsonb)) order by o.position,o.id),'[]'::jsonb)
      from public.swm_special_occasions o join public.swm_restaurants r on r.id=o.restaurant_id
      where o.restaurant_id=target_restaurant);
  end if;
  return public.swm_special_tree(target_restaurant,target_occasion,false);
end;
$$;

create function public.swm_special_rome(local_time text)
returns timestamptz language plpgsql stable set search_path = '' as $$
declare instant timestamptz;
begin
  if local_time is null or local_time = '' then return null; end if;
  if local_time !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}$' then
    raise exception 'Data di pubblicazione non valida' using errcode = '22023';
  end if;
  instant := local_time::timestamp at time zone 'Europe/Rome';
  if instant at time zone 'Europe/Rome' <> local_time::timestamp then
    raise exception 'Orario inesistente per il cambio dell’ora in Italia' using errcode = '22023';
  end if;
  return instant;
end;
$$;

create function public.swm_save_special_menu(target_restaurant uuid, target_occasion uuid,
  expected_revision integer, operation text, payload jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  current_row public.swm_special_occasions%rowtype;
  new_id uuid;
  menu_id uuid;
  group_id uuid;
  item_id uuid;
  total_items integer := 0;
  m record; g record; i record;
begin
  if (auth.jwt()->'app_metadata'->'swm_admin') is distinct from 'true'::jsonb then
    raise exception 'Accesso riservato' using errcode = '42501';
  end if;
  if target_occasion is not null then
    select * into current_row from public.swm_special_occasions
      where (restaurant_id,id) = (target_restaurant,target_occasion) for update;
    if not found or current_row.revision is distinct from expected_revision then
      raise exception 'Occasione modificata o non disponibile. Ricarica la pagina.' using errcode = '40001';
    end if;
  end if;
  if operation = 'delete' and target_occasion is not null then
    delete from public.swm_special_occasions where id = target_occasion;
    return target_occasion;
  end if;
  if operation = 'duplicate' and target_occasion is not null then
    payload := public.swm_special_tree(target_restaurant,target_occasion,false) ||
      jsonb_build_object('slug',left(current_row.slug,64)||'-copia-'||left(gen_random_uuid()::text,8),
        'title_it',left(current_row.title_it,150)||' (copia)','active',false,'publish_from',null,'publish_until',null);
    target_occasion := null;
  elsif operation is distinct from 'save' then
    raise exception 'Operazione non valida' using errcode = '22023';
  end if;
  if jsonb_typeof(payload) is distinct from 'object' or (operation = 'save' and octet_length(payload::text) > 350000)
    or jsonb_typeof(payload->'menus') is distinct from 'array' or jsonb_array_length(payload->'menus') > 12 then
    raise exception 'Dati non validi o documento troppo grande' using errcode = '22023';
  end if;
  new_id := coalesce(target_occasion,gen_random_uuid());
  insert into public.swm_special_occasions(id,restaurant_id,slug,title_it,title_en,description_it,description_en,
    conditions_it,conditions_en,valid_from,valid_until,publish_from,publish_until,active,position,
    booking_kind,booking_value,booking_it,booking_en)
  values(new_id,target_restaurant,case when target_occasion is null then payload->>'slug' else current_row.slug end,
    btrim(payload->>'title_it'),payload->>'title_en',payload->>'description_it',payload->>'description_en',
    payload->>'conditions_it',payload->>'conditions_en',nullif(payload->>'valid_from','')::date,
    nullif(payload->>'valid_until','')::date,public.swm_special_rome(payload->>'publish_from'),
    public.swm_special_rome(payload->>'publish_until'),coalesce((payload->>'active')::boolean,false),
    coalesce((payload->>'position')::integer,0),nullif(payload->>'booking_kind',''),nullif(payload->>'booking_value',''),
    payload->>'booking_it',payload->>'booking_en')
  on conflict (id) do update set title_it=excluded.title_it,title_en=excluded.title_en,
    description_it=excluded.description_it,description_en=excluded.description_en,
    conditions_it=excluded.conditions_it,conditions_en=excluded.conditions_en,
    valid_from=excluded.valid_from,valid_until=excluded.valid_until,publish_from=excluded.publish_from,
    publish_until=excluded.publish_until,active=excluded.active,position=excluded.position,
    booking_kind=excluded.booking_kind,booking_value=excluded.booking_value,booking_it=excluded.booking_it,
    booking_en=excluded.booking_en,revision=swm_special_occasions.revision+1;
  delete from public.swm_special_menus where (restaurant_id,occasion_id) = (target_restaurant,new_id);

  for m in select value as row, ordinality::integer as pos from jsonb_array_elements(payload->'menus') with ordinality loop
    if jsonb_typeof(m.row->'groups') is distinct from 'array' or jsonb_array_length(m.row->'groups') > 16 then
      raise exception 'Troppi gruppi nel percorso o dati non validi' using errcode = '22023';
    end if;
    insert into public.swm_special_menus(restaurant_id,occasion_id,title_it,title_en,description_it,description_en,
      inclusions_it,inclusions_en,price,price_label_it,price_label_en,active,position)
    values(target_restaurant,new_id,btrim(m.row->>'title_it'),m.row->>'title_en',m.row->>'description_it',
      m.row->>'description_en',m.row->>'inclusions_it',m.row->>'inclusions_en',nullif(m.row->>'price','')::numeric,
      m.row->>'price_label_it',m.row->>'price_label_en',coalesce((m.row->>'active')::boolean,true),m.pos)
    returning id into menu_id;
    for g in select value as row, ordinality::integer as pos from jsonb_array_elements(m.row->'groups') with ordinality loop
      if jsonb_typeof(g.row->'items') is distinct from 'array' or jsonb_array_length(g.row->'items') > 40 then
        raise exception 'Troppe voci nel gruppo o dati non validi' using errcode = '22023';
      end if;
      total_items := total_items + jsonb_array_length(g.row->'items');
      if total_items > 240 then raise exception 'Massimo 240 voci per occasione' using errcode = '22023'; end if;
      insert into public.swm_special_groups(restaurant_id,menu_id,title_it,title_en,position)
      values(target_restaurant,menu_id,btrim(g.row->>'title_it'),g.row->>'title_en',g.pos)
      returning id into group_id;
      for i in select value as row, ordinality::integer as pos from jsonb_array_elements(g.row->'items') with ordinality loop
        insert into public.swm_special_items(restaurant_id,group_id,kind,title_it,title_en,description_it,description_en,wine_id,position)
        values(target_restaurant,group_id,i.row->>'kind',btrim(i.row->>'title_it'),i.row->>'title_en',
          i.row->>'description_it',i.row->>'description_en',nullif(i.row->>'wine_id','')::uuid,i.pos)
        returning id into item_id;
        insert into public.swm_special_item_allergens(restaurant_id,item_id,allergen_id)
        select target_restaurant,item_id,value::smallint from jsonb_array_elements_text(coalesce(i.row->'allergens','[]'::jsonb));
      end loop;
    end loop;
  end loop;
  return new_id;
end;
$$;

revoke all on function public.swm_special_public_ids(uuid,integer), public.swm_special_tree(uuid,uuid,boolean),
  public.swm_special_status(public.swm_special_occasions,boolean),
  public.swm_special_rome(text), public.swm_admin_special_menu(uuid,uuid),
  public.swm_save_special_menu(uuid,uuid,integer,text,jsonb), public.swm_public_special_menus(text,text)
  from public, anon, authenticated, service_role;
grant execute on function public.swm_admin_special_menu(uuid,uuid), public.swm_save_special_menu(uuid,uuid,integer,text,jsonb)
  to authenticated;
grant execute on function public.swm_public_special_menus(text,text) to anon, authenticated;

-- Same 5.5 contract and implementation, with one additional top-level boolean.
create or replace function public.swm_public_menu(restaurant_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with restaurant as (
    select id, name, slug, logo_url, primary_color, cocktail_enabled, instagram_url, show_glass_section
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
      d.description_it, d.description_en, d.price, d.status,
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
    left join lateral (
      select jsonb_agg(p.wine_id order by p.slot) as ids,
        jsonb_agg(jsonb_build_object('wine_id',p.wine_id,'mode',p.serving_mode) order by p.slot) as modes
      from public.swm_dish_pairings p join visible_wines w on w.id=p.wine_id
      where p.restaurant_id=d.restaurant_id and p.dish_id=d.id
        and (p.serving_mode<>'glass' or w.glass_price is not null)
    ) recommendations on true
    where d.status = 'available'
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
      'instagram_url', r.instagram_url, 'show_glass_section', r.show_glass_section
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
    'menu', coalesce((
      select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', c.id, 'name_it', c.name_it,
        'name_en', coalesce(nullif(btrim(c.name_en), ''), c.name_it), 'dishes', entries.dishes
      )) order by c.position, c.name_it, c.id)
      from public.swm_menu_categories c
      cross join lateral (
        select jsonb_agg(jsonb_strip_nulls(to_jsonb(d) - 'category_id' - 'position')
          order by d.position, d.name_it, d.id) as dishes
        from visible_dishes d
        where d.category_id = c.id
      ) entries
      where c.restaurant_id = r.id and entries.dishes is not null
    ), '[]'::jsonb)
  )
  from restaurant r;
$$;

commit;
