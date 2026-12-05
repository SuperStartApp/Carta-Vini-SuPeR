import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { accounts, id, originalWine, slugs } from "../smart-glass-pricing/database.mjs";
import { breakfast, breakfastCategory, brunch, closed, empty, migration, multi, multiMenuDatabase, single } from "./database.mjs";

const demo = await multiMenuDatabase();
const { db, previous, migrated, publicMenu, publicSpecial, as } = demo;
const [admin, staff] = accounts;
const claims = user => ({ sub: user.id, app_metadata: user.app_metadata });
const argList = args => args.map((_, i) => "$" + (i + 1)).join(",");
const rpc = (name, args, user = staff) => as("authenticated", claims(user), async tx =>
  (await tx.query(`select public.${name}(${argList(args)}) as value`, args)).rows[0].value);
const sqlAs = (user, sql, args) => as("authenticated", claims(user), tx => tx.query(sql, args));
const withoutMenus = ({ menus, ...legacy }) => { assert.ok(Array.isArray(menus)); return legacy; };
const list = (restaurant, menu, page = 1) =>
  rpc("swm_service_list", [restaurant, "dishes", "", null, "all", page, menu]);
const pairs = (restaurant, menu, page = 1) =>
  rpc("swm_service_pairing_dishes", [restaurant, "", null, "all", page, menu]);
const categories = (card, menu) => menu.is_default ? card.menu : menu.categories;
const dishes = categories => categories.flatMap(category => category.dishes);

try {
  assert.deepEqual(migrated.data, previous.data);
  assert.deepEqual(migrated.public.map(withoutMenus), previous.public);
  assert.deepEqual(migrated.special, previous.special);
  const { rows } = await db.query(await readFile("supabase/verify/" + migration, "utf8"));
  for (const { controllo, ok } of rows) assert.equal(ok, true, controllo);
  const card = await publicMenu(slugs[0]);
  assert.deepEqual(card.menus.map(menu => menu.name_it), ["Menù", "Breakfast", "Brunch"]);
  assert.equal(card.menus[0].categories, undefined);
  assert.deepEqual(withoutMenus(card), previous.public[0]);
  assert.deepEqual(await publicSpecial(), previous.special);
  assert.equal(card.menus[1].subtitle_en, "Breakfast at our table");
  assert.ok(card.menus.every(menu => categories(card, menu).some(category => category.name_it === "Bevande")));
  const cappuccino = dishes(card.menus[1].categories).find(dish => dish.id === id(861));
  assert.deepEqual([cappuccino.price, cappuccino.allergens[0].id, cappuccino.pairings[0].mode], [3.5, 7, "both"]);
  assert.ok(!JSON.stringify(card).match(/Tisana riservata|Caffè sospeso/));
  assert.equal((await publicMenu(slugs[1])).menus.length, 1);
  assert.equal((await publicMenu(slugs[2])).menus.length, 0);
  assert.deepEqual((await publicMenu(slugs[2])).menu, []);

  await assert.rejects(as("anon", {}, tx => tx.query("select * from public.swm_menus")), { code: "42501" });
  assert.equal((await sqlAs(staff, "select * from public.swm_menus")).rows.length, 0);
  assert.equal((await sqlAs(admin, "select * from public.swm_menus where restaurant_id=$1", [multi])).rows.length, 4);
  await assert.rejects(sqlAs(staff, "insert into public.swm_menus(restaurant_id,name_it) values($1,'Negato')", [multi]), { code: "42501" });
  await assert.rejects(sqlAs(admin, "delete from public.swm_menus where restaurant_id=$1 and id=$2", [multi, breakfast]), { code: "42501" });
  await assert.rejects(db.query("delete from public.swm_menus where restaurant_id=$1 and id=$2", [multi, breakfast]), { code: "23503" });
  await assert.rejects(db.query("delete from public.swm_menu_categories where restaurant_id=$1 and id=$2", [multi, breakfastCategory]), error => ["23503","23001"].includes(error.code));
  await assert.rejects(sqlAs(admin, `insert into public.swm_menu_categories(restaurant_id,menu_id,name_it) values($1,$2,'Isolamento')`,
    [single, breakfast]), { code: "23503" });
  await assert.rejects(sqlAs(admin, `insert into public.swm_menu_categories(restaurant_id,menu_id,name_it) values($1,$2,'Bevande')`,
    [multi, breakfast]), { code: "23505" });
  await assert.rejects(rpc("swm_save_dish", [{ restaurant_id: multi, id: id(861), menu_id: brunch,
    category_id: breakfastCategory, name_it: "Errato", price: 4, status: "available" }, [], []], admin), { code: "23503" });
  await assert.rejects(rpc("swm_save_dish", [{ restaurant_id: multi, id: id(861), menu_id: breakfast,
    category_id: breakfastCategory, name_it: "Bozza obsoleta", price: 4, status: "available", expected_status: "suspended" },
  [], []], admin), { code: "40001" });
  const future = id(866);
  await sqlAs(admin, "insert into public.swm_restaurants(id,name,slug) values ($1,'Nuovo locale','nuovo-multi-demo')", [future]);
  const futureMenu = (await db.query("select id from public.swm_menus where restaurant_id=$1 and is_default", [future])).rows[0].id;
  const seeded = (await db.query("select distinct menu_id from public.swm_menu_categories where restaurant_id=$1", [future])).rows;
  assert.deepEqual(seeded, [{ menu_id: futureMenu }]);
  await sqlAs(admin, "insert into public.swm_menu_categories(restaurant_id,name_it) values($1,'Categoria compatibile')", [future]);
  assert.equal(await publicMenu("nuovo-multi-demo"), null);
  await sqlAs(admin, "delete from public.swm_restaurants where id=$1", [future]);
  await db.query("update public.swm_menus set active=false where restaurant_id=$1 and is_default", [multi]);
  const noDefault = await publicMenu(slugs[0]);
  assert.deepEqual(noDefault.menu, []);
  assert.deepEqual(noDefault.menus.map(menu => menu.id), [breakfast, brunch]);
  const occasionSlug = previous.special.occasion.slug;
  const occasion = await publicSpecial(occasionSlug);
  assert.equal(occasion.sections.menu, true);
  await db.query("update public.swm_menus set active=false where restaurant_id=$1", [multi]);
  const allInactive = await publicSpecial(occasionSlug);
  assert.equal(allInactive.sections.menu, false);
  assert.deepEqual(allInactive.occasion, occasion.occasion);
  assert.deepEqual(allInactive.occasions, occasion.occasions);
  await db.query("update public.swm_menus set active=true where restaurant_id=$1 and id<>$2", [multi, closed]);

  assert.deepEqual((await rpc("swm_service_menus", [multi])).map(menu => menu.active), [true, true, true, false]);
  assert.deepEqual(await rpc("swm_service_menus", [empty]), []);
  const first = await list(multi, breakfast), second = await list(multi, breakfast, 2);
  assert.deepEqual([first.total, first.available, first.blocked, first.items.length, second.items.length], [28, 27, 1, 25, 3]);
  assert.deepEqual(first.categories.map(category => category.id), [breakfastCategory]);
  assert.equal((await list(multi, brunch)).total, 1);
  assert.equal((await list(multi, closed)).total, 1);
  assert.equal((await list(multi, id(866))).total, 0);
  assert.equal((await rpc("swm_service_list", [single, "dishes", "", null, "all", 1, breakfast], accounts[5])).total, 0);
  assert.equal((await rpc("swm_service_pairing_dishes", [single, "", null, "all", 1, breakfast], accounts[5])).total, 0);
  assert.equal((await pairs(multi, breakfast, 2)).items.length, 3);
  assert.equal((await pairs(multi, brunch)).total, 1);
  await assert.rejects(list(empty, breakfast), { code: "42501" });
  await assert.rejects(pairs(empty, breakfast), { code: "42501" });
  assert.equal((await rpc("swm_service_list", [multi, "glass", "", null, "all", 1])).total, 28);
  assert.equal(await rpc("swm_service_save_glass_price", [multi, originalWine, 6.5, true, "available", 7]), true);
  assert.equal((await publicMenu(slugs[0])).wines.find(wine => wine.id === originalWine).glass_price, 7);
  assert.equal(await rpc("swm_service_set_availability", [multi, "dishes", id(861), "available", "suspended"]), true);
  assert.equal(await rpc("swm_service_set_availability", [multi, "dishes", id(861), "available", "suspended"]), false);
  assert.ok(!dishes((await publicMenu(slugs[0])).menus[1].categories).some(dish => dish.id === id(861)));

  // Carico sintetico uniforme in tre menù popolati. La misura include decodifica JSON e chiamata locale.
  await db.query(`insert into public.swm_dishes(restaurant_id,category_id,name_it,name_en,description_it,price,status,position)
    select c.restaurant_id,c.id,'Piatto di carico ' || i,'Load dish ' || i,repeat('Descrizione dimostrativa ',8),9,'available',i
    from public.swm_menu_categories c cross join generate_series(1,100) i
    where c.restaurant_id=$1 and c.name_it='Bevande' and c.menu_id<>$2`, [multi, closed]);
  await publicMenu(slugs[0]);
  const times = [];
  let loaded;
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    loaded = await publicMenu(slugs[0]);
    times.push(performance.now() - start);
  }
  const count = loaded.menus.reduce((sum, menu) => sum + dishes(categories(loaded, menu)).length, 0);
  assert.ok(count >= 300);
  assert.equal(new Set(loaded.menus.flatMap(menu => dishes(categories(loaded,menu)).map(dish => dish.id))).size, count);
  const body = JSON.stringify(loaded);
  assert.ok(Buffer.byteLength(body) < 180_000);
  console.log(`Multi Menu SQL OK · ${rows.length} verifiche post-installazione · ${count} piatti pubblici · ${Buffer.byteLength(body)} B JSON · ${gzipSync(body).byteLength} B gzip · mediana ${times.sort((a,b) => a-b)[5].toFixed(1)} ms (PGlite)`);
} finally {
  await db.close();
}
