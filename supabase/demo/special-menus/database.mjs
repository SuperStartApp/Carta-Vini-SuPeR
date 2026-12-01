import { readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { id, restaurants, slugs, samples, catalogWine } from "./fixtures.mjs";

const require = createRequire(import.meta.url);
const dependency = process.env.SWM_DEMO_PGLITE || join(process.env.TEMP, "super-wine-menu-sql-check/node_modules/@electric-sql/pglite");
const { PGlite } = require(dependency);
const migration = "20261129000000_swm_special_menus.sql";
const dir = "supabase/migrations";
const functions = {
  swm_public_menu: ["restaurant_slug"],
  swm_public_special_menus: ["restaurant_slug", "occasion_slug"],
  swm_admin_special_menu: ["target_restaurant", "target_occasion"],
  swm_save_special_menu: ["target_restaurant", "target_occasion", "expected_revision", "operation", "payload"],
};

export async function isolatedSpecialDatabase() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create role service_role bypassrls;
    create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb);
    grant usage on schema auth to authenticated,anon;
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
    create function auth.uid() returns uuid language sql stable as $$select nullif(auth.jwt()->>'sub','')::uuid$$;`);
  for (const file of (await readdir(dir)).filter(name => name.endsWith(".sql") && name < migration).sort()) {
    await db.exec(await readFile(join(dir, file), "utf8"));
  }
  for (const [i, restaurant] of restaurants.entries()) {
    await db.query("insert into public.swm_restaurants(id,name,slug,is_published) values ($1,$2,$3,true)",
      [restaurant, i ? "Enosteria dimostrativa del Gallo" : "Osteria Dimostrativa SuPeR", slugs[i]]);
  }
  await db.query(`insert into public.swm_regions(country_id,name_it) select id,'Territorio prova' from public.swm_countries where code='IT'`);
  await db.exec(`insert into public.swm_wineries(id,name) values ('${id(51)}','Tenuta Alba');
    insert into public.swm_wine_categories(id,name_it) values ('${id(41)}','Rossi demo');`);
  await db.query(`insert into public.swm_wines(id,category_id,name,winery_id,region_id,vintage,volume_ml)
    select $1,$2,'Selezione demo 01',$3,id,2022,750 from public.swm_regions where name_it='Territorio prova'`,
  [catalogWine, id(41), id(51)]);
  await db.query("insert into public.swm_restaurant_wines(restaurant_id,wine_id,bottle_price,status) values($1,$2,35,'available')",
    [restaurants[1], catalogWine]);
  await db.query(`insert into public.swm_wines(id,category_id,name,winery_id,region_id)
    select $1,category_id,'Rosso della carta ordinaria',winery_id,region_id from public.swm_wines where id=$2`, [id(201), catalogWine]);
  await db.query("insert into public.swm_restaurant_wines(restaurant_id,wine_id,bottle_price,status) values($1,$2,25,'available')",
    [restaurants[0], id(201)]);
  await db.exec(`
    update public.swm_restaurants set cocktail_enabled=true where id='${restaurants[0]}';
    update public.swm_wines set image_url='http://127.0.0.1:55472/bottle',alcohol_pct=13.5 where id='${catalogWine}';
    insert into public.swm_menu_categories(restaurant_id,id,name_it) values('${restaurants[0]}','${id(301)}','Primi');
    insert into public.swm_dishes(restaurant_id,category_id,name_it,price,status)
      values('${restaurants[0]}','${id(301)}','Primo del giorno',12,'available');
    insert into public.swm_cocktail_categories(restaurant_id,id,name_it) values('${restaurants[0]}','${id(302)}','Aperitivi');
    insert into public.swm_cocktails(restaurant_id,category_id,name_it,price,status)
      values('${restaurants[0]}','${id(302)}','Aperitivo della casa',9,'available');
  `);
  const previous = await db.query("select public.swm_public_menu($1) as menu", [slugs[1]]);
  await db.exec(await readFile(join(dir, migration), "utf8"));

  const as = (role, claims, callback) => db.transaction(async tx => {
    await tx.exec(role === "anon" ? "set local role anon" : "set local role authenticated");
    await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(claims)]);
    return callback(tx);
  });
  const invoke = (name, body, role = "authenticated", admin = true) => as(role, { app_metadata: { swm_admin: admin } }, async tx => {
    const args = functions[name];
    if (!args) throw new Error("RPC non prevista nella demo");
    const marks = args.map((_, index) => "$" + (index + 1)).join(",");
    const { rows } = await tx.query(`select public.${name}(${marks}) as result`, args.map(key => body[key] ?? null));
    return rows[0].result;
  });
  const save = (restaurant, payload, operation = "save", occasion = null, revision = null) =>
    invoke("swm_save_special_menu", { target_restaurant: restaurant, target_occasion: occasion,
      expected_revision: revision, operation, payload });
  const ids = [];
  for (const [restaurant, payload] of samples) ids.push(await save(restaurant, payload));
  return { db, previous: previous.rows[0].menu, as, invoke, save, ids };
}
