begin;

alter table public.swm_restaurants
  add column newsletter_enabled boolean not null default false,
  add column newsletter_privacy_url text,
  add column newsletter_contact_email text,
  add column newsletter_rate jsonb not null default '{}'::jsonb,
  add constraint swm_newsletter_settings check (
    (newsletter_privacy_url is null or (
      length(newsletter_privacy_url) <= 1500 and newsletter_privacy_url ~ '^https://[^[:space:]@/?#]+([/?#][^[:space:]]*)?$' and strpos(newsletter_privacy_url, chr(92)) = 0
    )) and
    (newsletter_contact_email is null or (
      length(newsletter_contact_email) <= 254 and newsletter_contact_email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)+$'
    )) and
    (not newsletter_enabled or (newsletter_privacy_url is not null and newsletter_contact_email is not null))
  );

create table public.swm_newsletter_subscriptions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.swm_restaurants(id) on delete restrict,
  email text not null check (length(email) <= 254 and email ~ '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)+$'),
  language text not null check (language in ('it','en')),
  consent_at timestamptz not null default statement_timestamp(),
  consent_version text not null,
  privacy_url text not null,
  revoked_at timestamptz,
  revoked_by uuid,
  status text generated always as (case when revoked_at is null then 'active' else 'revoked' end) stored,
  unique (restaurant_id, email),
  check ((revoked_at is null) = (revoked_by is null))
);
create index swm_newsletter_recent on public.swm_newsletter_subscriptions (consent_at desc, id desc);
create index swm_newsletter_restaurant_recent on public.swm_newsletter_subscriptions (restaurant_id, consent_at desc, id desc);
alter table public.swm_newsletter_subscriptions enable row level security;
revoke all on public.swm_newsletter_subscriptions from public, anon, authenticated, service_role;
grant select on public.swm_newsletter_subscriptions to authenticated;
create policy swm_newsletter_admin_read on public.swm_newsletter_subscriptions for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' -> 'swm_admin') = 'true'::jsonb);

create function public.swm_newsletter_revoke(subscription_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (auth.jwt() -> 'app_metadata' -> 'swm_admin') is distinct from 'true'::jsonb or auth.uid() is null then
    raise insufficient_privilege;
  end if;
  update public.swm_newsletter_subscriptions set revoked_at = statement_timestamp(), revoked_by = auth.uid()
  where id = subscription_id and revoked_at is null;
end;
$$;
revoke all on function public.swm_newsletter_revoke(uuid) from public, anon, authenticated, service_role;
grant execute on function public.swm_newsletter_revoke(uuid) to authenticated;

create function public.swm_newsletter_subscribe(
  target_slug text, submitted_email text, submitted_language text, accepted boolean,
  displayed_version text, displayed_privacy_url text, source_key text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  restaurant public.swm_restaurants%rowtype;
  address text := lower(btrim(submitted_email));
  rate jsonb;
  bucket bigint;
  attempts integer;
  total integer;
begin
  if accepted is distinct from true or displayed_version is distinct from '2026-12-01-v1'
    or submitted_language is null or submitted_language not in ('it','en')
    or address is null or length(address) > 254 or length(split_part(address,'@',1)) > 64
    or address !~ '^[a-z0-9._%+-]+@[a-z0-9-]+([.][a-z0-9-]+)+$'
    or source_key is null or source_key !~ '^[0-9a-f]{64}$' then
    return 'invalid';
  end if;

  select * into restaurant from public.swm_restaurants
  where slug = target_slug and is_published and newsletter_enabled for no key update;
  if not found or restaurant.newsletter_privacy_url is distinct from displayed_privacy_url then
    return 'unavailable';
  end if;

  -- A bounded window per restaurant, shared by every application instance.
  bucket := floor(extract(epoch from clock_timestamp()) / 600);
  rate := restaurant.newsletter_rate;
  if rate->>'bucket' is distinct from bucket::text then
    rate := jsonb_build_object('bucket', bucket, 'total', 0, 'sources', '{}'::jsonb);
  end if;
  attempts := coalesce((rate->'sources'->>source_key)::integer, 0);
  total := (rate->>'total')::integer;
  if attempts >= 8 or total >= 120 then return 'limited'; end if;

  update public.swm_restaurants
  set newsletter_rate = jsonb_set(jsonb_set(rate, array['sources',source_key], to_jsonb(attempts + 1)), '{total}', to_jsonb(total + 1))
  where id = restaurant.id;

  insert into public.swm_newsletter_subscriptions (restaurant_id,email,language,consent_version,privacy_url)
  values (restaurant.id,address,submitted_language,displayed_version,restaurant.newsletter_privacy_url)
  on conflict (restaurant_id,email) do nothing;
  return 'received';
end;
$$;
revoke all on function public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.swm_newsletter_subscribe(text,text,text,boolean,text,text,text) to service_role;


create or replace function public.swm_public_special_menus(restaurant_slug text, occasion_slug text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'restaurant',jsonb_build_object('name',r.name,'slug',r.slug,'logo_url',r.logo_url,
      'primary_color',r.primary_color,'instagram_url',r.instagram_url, 'newsletter', case when r.newsletter_enabled then jsonb_build_object('privacy_url',r.newsletter_privacy_url) end),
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

-- Read each export in one snapshot so pagination cannot race with a revocation.
create function public.swm_newsletter_export(target_restaurant uuid)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('slug', r.slug, 'emails', coalesce((
    select jsonb_agg(s.email order by s.email)
    from public.swm_newsletter_subscriptions s
    where s.restaurant_id = r.id and s.revoked_at is null
  ), '[]'::jsonb))
  from public.swm_restaurants r
  where r.id = target_restaurant
    and (select auth.jwt() -> 'app_metadata' -> 'swm_admin') = 'true'::jsonb;
$$;
revoke all on function public.swm_newsletter_export(uuid) from public, anon, authenticated, service_role;
grant execute on function public.swm_newsletter_export(uuid) to authenticated;

commit;
