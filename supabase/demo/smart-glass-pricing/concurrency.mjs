import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { accounts, id, migration, originalWine, restaurants, seed, slugs } from "./database.mjs";

const psql = process.env.SWM_DEMO_PSQL || "C:/Program Files/PostgreSQL/18/bin/psql.exe";
const formula = process.env.SWM_DEMO_SMART_FORMULA === "1";
const multiMenu = formula || process.env.SWM_DEMO_MULTI_MENU === "1";
const args = ["-X", "-w", "-h", "127.0.0.1", "-p", formula ? "55488" : multiMenu ? "55485" : "55483", "-U", "postgres", "-d", "postgres", "-qAt",
  "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose"];
const query = sql => execFileSync(psql, args, { input: sql, encoding: "utf8", timeout: 15000 }).trim();
const cluster = resolve(formula ? "supabase/.temp/smart-formula-pg" : multiMenu ? "supabase/.temp/multi-menu-pg" : "supabase/.temp/smart-glass-pg");
assert.equal(resolve(query("show data_directory;")).toLowerCase(), cluster.toLowerCase(), "Cluster demo dedicato richiesto");
assert.equal(query("select to_regclass('public.swm_restaurants') is null;"), "t", "Avviare con un cluster demo vuoto");

query(`create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users(id uuid primary key,email text,raw_app_meta_data jsonb);
  grant usage on schema auth to authenticated,anon;
  create function auth.jwt() returns jsonb language sql stable as $$
    select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;`);
const dir = "supabase/migrations";
for (const file of (await readdir(dir)).filter(name => /^\d+_.*\.sql$/.test(name) && name <= migration).sort()) {
  query(await readFile(`${dir}/${file}`, "utf8"));
}
const [restaurant, second, third] = restaurants;
query(`insert into public.swm_restaurants(id,name,slug,is_published) values
    ('${restaurant}','Demo','${slugs[0]}',true), ('${second}','Demo due','${slugs[1]}',true), ('${third}','Demo tre','${slugs[2]}',true);
  insert into public.swm_wineries(id,name) values ('${id(51)}','Cantina demo');
  insert into public.swm_wine_categories(id,name_it) values ('${id(41)}','Rossi');
  insert into public.swm_regions(country_id,name_it) select id,'Territorio demo' from public.swm_countries where code='IT';
  insert into public.swm_wines(id,name,category_id,winery_id,region_id)
    select '${originalWine}','Vino demo','${id(41)}','${id(51)}',id from public.swm_regions where name_it='Territorio demo';
  insert into public.swm_restaurant_wines(restaurant_id,wine_id,bottle_price,status)
    values ('${restaurant}','${originalWine}',25,'available');
  insert into public.swm_menu_categories(id,restaurant_id,name_it) values ('${id(301)}','${restaurant}','Primi');
  ${seed}`);

if (multiMenu) await query(await readFile("supabase/migrations/20261205000000_swm_multi_menu.sql", "utf8"));
if (formula) await query(await readFile("supabase/migrations/20261206000000_swm_smart_formula.sql", "utf8"));

const [admin, staff] = accounts;
const auth = user => `set local role authenticated;
  set local request.jwt.claims = '${JSON.stringify({ sub: user.id, app_metadata: user.app_metadata })}';`;
const price = (desired, before, enabled = true) => `select public.swm_service_save_glass_price(
  '${restaurant}','${originalWine}',${before},${enabled},'available',${desired});`;
const adminPrice = (desired, before) => `update public.swm_restaurant_wines set glass_price=${desired}
  where restaurant_id='${restaurant}' and wine_id='${originalWine}' and glass_price=${before}
    and glass_enabled and status='available' returning glass_price;`;
const pairing = `select public.swm_service_save_pairing_modes('${restaurant}','${id(311)}',
  array['${originalWine}']::uuid[], array['${originalWine}']::uuid[], array['bottle'], array['glass']);`;

function session(name) {
  const child = spawn(psql, args, { env: { ...process.env, PGAPPNAME: name }, stdio: ["pipe", "pipe", "pipe"] });
  let output = "";
  let error = "";
  child.stdout.on("data", data => { output += data; });
  child.stderr.on("data", data => { error += data; });
  const complete = new Promise((accept, reject) => {
    child.on("error", reject);
    child.on("close", code => accept({ code, output: output.trim(), error }));
  });
  return {
    run: sql => child.stdin.write(sql + "\n"),
    end: () => child.stdin.end(),
    stop: () => child.kill(),
    complete,
    output: () => output,
  };
}

async function until(predicate, description) {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (predicate()) return;
    await setTimeout(100);
  }
  assert.fail(description);
}

async function race(leftUser, leftSql, rightUser, rightSql) {
  const left = session("glass_demo_left");
  const right = session("glass_demo_right");
  try {
    left.run(`begin; ${auth(leftUser)} ${leftSql}\n\\echo LOCK_ACQUIRED`);
    await until(() => left.output().includes("LOCK_ACQUIRED"), "La prima sessione non ha completato la scrittura");
    right.run(`begin; set local lock_timeout='10s'; ${auth(rightUser)} ${rightSql} commit;`);
    right.end();
    await until(() => query(`select count(*) from pg_stat_activity
      where application_name='glass_demo_right' and wait_event_type='Lock';`) === "1",
    "La seconda sessione non risulta in attesa di un lock");
    left.run("commit;");
    left.end();
    const [first, second] = await Promise.all([left.complete, right.complete]);
    assert.equal(first.code, 0, first.error);
    return second;
  } finally {
    left.stop();
    right.stop();
  }
}

const deletedFirst = await race(staff, price(null, 6.50), staff, pairing);
assert.notEqual(deletedFirst.code, 0);
assert.match(deletedFirst.error, /22023/);
query(`begin; ${auth(staff)} ${price(7, null, false)} commit;`);
const pairedFirst = await race(staff, pairing, staff, price(null, 7));
assert.equal(pairedFirst.code, 0, pairedFirst.error);
assert.equal(pairedFirst.output, "t");
assert.equal(query(`select serving_mode from public.swm_dish_pairings where dish_id='${id(311)}';`), "glass");
assert.equal(query(`select count(*) from jsonb_array_elements(public.swm_public_menu('${slugs[0]}')->'menu') c,
  jsonb_array_elements(c->'dishes') d, jsonb_array_elements(d->'pairings') p
  where d->>'id'='${id(311)}';`), "0");

query(`begin; ${auth(staff)} ${price(7, null, false)} commit;`);
const staleAdmin = await race(staff, price(8, 7), admin, adminPrice(9, 7));
assert.equal(staleAdmin.code, 0, staleAdmin.error);
assert.equal(staleAdmin.output, "");
const staleStaff = await race(admin, adminPrice(9, 8), staff, price(10, 8));
assert.equal(staleStaff.code, 0, staleStaff.error);
assert.equal(staleStaff.output, "f");
assert.equal(query(`select glass_price from public.swm_restaurant_wines where restaurant_id='${restaurant}' and wine_id='${originalWine}';`), "9.00");
if (multiMenu) {
  const menu = query(`select id from public.swm_menus where restaurant_id='${restaurant}' and is_default;`);
  const dish = id(311);
  const toggle = `select public.swm_service_set_availability('${restaurant}','dishes','${dish}','available','suspended');`;
  const save = `select public.swm_save_dish('${JSON.stringify({
    restaurant_id: restaurant, id: dish, category_id: id(301), menu_id: menu, name_it: "Piatto demo 8.4",
    price: 18, status: "suspended", expected_status: "available", expected_pairings: [originalWine],
    expected_modes: ["glass"], serving_modes: ["glass"],
  })}'::jsonb, '{}', array['${originalWine}']::uuid[]);`;
  const staleDish = await race(staff, toggle, admin, save);
  assert.notEqual(staleDish.code, 0);
  assert.match(staleDish.error, /40001/);
  assert.equal(query(`select price from public.swm_dishes where id='${dish}';`), "16.00");
  query(`update public.swm_dishes set status='available' where id='${dish}';`);
  const staleToggle = await race(admin, save, staff, toggle);
  assert.equal(staleToggle.code, 0, staleToggle.error);
  assert.equal(staleToggle.output, "f");
  assert.equal(query(`select price from public.swm_dishes where id='${dish}';`), "18.00");
}
if (formula) {
  const match = `restaurant_id='${restaurant}' and id='${id(301)}'`;
  const disable = `update public.swm_menu_categories set formula_enabled=false where ${match};`;
  const enable = `update public.swm_menu_categories set formula_enabled=true, formula_price=12 where ${match};`;
  const insert = `insert into public.swm_dishes(restaurant_id,id,category_id,name_it,price)
    values ('${restaurant}','${id(880)}','${id(301)}','Portata simultanea',null);`;
  query(enable);
  const inserted = await race(admin, insert, admin, disable);
  assert.notEqual(inserted.code, 0);
  assert.match(inserted.error, /P8502/);
  query(`delete from public.swm_dishes where id='${id(880)}';`);
  const disabled = await race(admin, disable, admin, insert);
  assert.notEqual(disabled.code, 0);
  assert.match(disabled.error, /P8501/);
  assert.equal(query(`select count(*) from public.swm_dishes where id='${id(880)}';`), "0");
}
console.log(`Concorrenza PostgreSQL OK · ${formula ? 8 : multiMenu ? 6 : 4} operazioni in attesa di lock osservate, entrambe le direzioni e prezzi finali verificati`);
