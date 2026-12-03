import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { accounts, firstWine, id, migration, originalWine, restaurants, slugs, smartGlassDatabase } from "./database.mjs";

const { db, as, invoke, subscribe } = await smartGlassDatabase();
const [restaurant, second, third] = restaurants;
const [admin, staff, priceOnly, toggleOnly] = accounts;
const call = (name, args, user = staff, role = "authenticated") => as(role, {
  sub: user.id, app_metadata: user.app_metadata,
}, async tx => (await tx.query(
  `select public.${name}(${args.map((_, i) => "$" + (i + 1)).join(",")}) as value`, args,
)).rows[0].value);
const save = (price, expected, enabled, status = "available", wine = originalWine, target = restaurant, user = staff) =>
  call("swm_service_save_glass_price", [target, wine, expected, enabled, status, price], user);
const toggle = (target, wine, expected, desired, user) =>
  call("swm_service_set_availability", [target, "glass", wine, expected, desired], user);
const list = (target, user, availability = "all", page = 1, search = "") =>
  call("swm_service_list", [target, "glass", search, null, availability, page], user);
const menu = () => invoke("swm_public_menu", { restaurant_slug: slugs[0] }, "anon", false);
const current = async () => (await menu()).wines.find(wine => wine.id === originalWine);
const setPriceMode = (mode, expected = [], desired = [originalWine], expectedModes = []) =>
  call("swm_service_save_pairing_modes", [restaurant, id(311), expected, desired, expectedModes, mode]);
const unavailable = { code: "42501" };

try {
  const { rows } = await db.query(await readFile("supabase/verify/" + migration, "utf8"));
  for (const { controllo, ok } of rows) assert.equal(ok, true, controllo);
  const initial = await list(restaurant, staff);
  assert.deepEqual([initial.available, initial.no_price, initial.total, initial.items.length], [1, 27, 28, 25]);
  assert.equal((await list(restaurant, staff, "no_price", 2)).items.length, 2);
  assert.equal((await list(restaurant, staff, "no_price", 1, "Tenuta Alba")).total, 27);
  assert.equal(initial.can_edit_price && initial.can_toggle_glass, true);
  const prices = await list(second, priceOnly);
  assert.deepEqual([prices.can_edit_price, prices.can_toggle_glass, prices.no_price], [true, false, 1]);
  const availability = await list(third, toggleOnly);
  assert.deepEqual([availability.can_edit_price, availability.can_toggle_glass], [false, true]);
  assert.deepEqual([availability.total, availability.no_price, availability.items.map(row => row.id)], [1, 0, [originalWine]]);
  assert.equal((await list(third, toggleOnly, "no_price")).total, 0);
  assert.equal((await list(third, toggleOnly, "all", 1, "Vino del servizio")).total, 0);
  await assert.rejects(save(8, 6.5, true, "available", originalWine, third, toggleOnly), unavailable);
  assert.equal(await toggle(third, originalWine, "true", "false", toggleOnly), true);
  await assert.rejects(toggle(second, id(200), "true", "false", priceOnly), unavailable);
  assert.equal(await save(8, 0, true, "available", id(200), second, priceOnly), true);
  await db.query("update public.swm_service_settings set can_glass=false where restaurant_id=$1", [third]);
  assert.deepEqual(await call("swm_service_modules", [third], toggleOnly), []);
  await assert.rejects(list(third, toggleOnly), unavailable);
  await assert.rejects(save(9, 8, true, "available", id(200), second), unavailable);
  await assert.rejects(call("swm_service_save_glass_price", [restaurant, originalWine, 6.5, true, "available", 9], staff, "anon"), unavailable);
  assert.equal((await as("authenticated", { sub: staff.id },
    tx => tx.query("select * from public.swm_service_audit_log"))).rows.length, 0);
  assert.equal(await save(8, null, true, "available", id(200)), false);
  for (const candidate of ["NaN", "Infinity", 0, -5, 1.005, 1000000]) {
    await assert.rejects(save(candidate, 6.5, true), { code: "22023" });
  }
  assert.equal(await save(7.5, 6.5, true), true);
  assert.equal((await current()).glass_price, 7.5);
  assert.equal((await current()).bottle_price, 25);
  assert.equal(await save(10, 6.5, true), false);
  const adminPrice = (before, after) => as("authenticated", { sub: admin.id, app_metadata: admin.app_metadata }, tx => tx.query(
    `update public.swm_restaurant_wines set glass_price=$1 where restaurant_id=$2 and wine_id=$3
      and glass_price is not distinct from $4 and glass_enabled and status='available' returning glass_price`,
    [after, restaurant, originalWine, before]));
  assert.equal((await adminPrice(6.5, 12)).rows.length, 0);
  assert.equal((await adminPrice(7.5, 8)).rows.length, 1);
  assert.equal(await save(10, 7.5, true), false);
  assert.equal(await toggle(restaurant, originalWine, "true", "false"), true);
  assert.equal(await save(9, 8, false), true);
  assert.equal((await current()).glass_price, undefined);
  assert.equal(await toggle(restaurant, originalWine, "false", "true"), true);
  assert.equal((await current()).glass_price, 9);
  assert.equal(await save(null, 9, true), true);
  const without = await menu();
  assert.equal(without.wines.some(wine => wine.glass_price > 0), false);
  const dish = (menu, index) => menu.menu.flatMap(category => category.dishes).find(dish => dish.id === id(index));
  assert.equal(dish(without, 311).pairings[0].mode, "bottle");
  assert.equal(dish(without, 312).pairings.length, 0);
  assert.equal(dish(without, 313).pairings[0].mode, "both");
  await assert.rejects(setPriceMode(["glass"], [originalWine], [originalWine], ["bottle"]), { code: "22023" });
  assert.equal(await save(7.25, null, false), true);
  assert.equal(await setPriceMode(["glass"], [originalWine], [originalWine], ["bottle"]), true);
  assert.equal((await current()).glass_price, 7.25);
  assert.equal(dish(await menu(), 312).pairings[0].mode, "glass");
  assert.equal(await save(null, 7.25, true), true);
  assert.equal(dish(await menu(), 311).pairings.length, 0);
  assert.equal(await save(7, null, true, "available", firstWine), true);
  for (const [wine, status] of [[id(211), "suspended"], [id(212), "unavailable"]]) {
    assert.equal(await save(15, null, true, status, wine), true);
    assert.equal((await menu()).wines.some(row => row.id === wine), false);
  }
  await db.query("update public.swm_restaurants set show_glass_section=false where id=$1", [restaurant]);
  const hidden = await menu();
  assert.equal(hidden.restaurant.show_glass_section, false);
  assert.ok(hidden.wines.some(wine => wine.glass_price === 7));
  assert.ok(hidden.restaurant.newsletter?.privacy_url);
  assert.equal(await subscribe(slugs[0], "glass-regression@example.test"), "received");
  const audit = (await db.query("select user_id, previous_state::jsonb as prior, new_state::jsonb as next from public.swm_service_audit_log where kind='glass_price'")).rows;
  assert.equal(audit.length, 10);
  assert.ok(audit.some(entry => entry.user_id === admin.id && entry.prior.price === 7.5 && entry.next.price === 8));
  assert.ok(audit.some(entry => entry.next.price === null && entry.next.enabled === false));
  await db.query("update public.swm_service_settings set can_glass_prices=false where restaurant_id=$1", [restaurant]);
  assert.equal((await list(restaurant, staff, "no_price")).total, 0);
  assert.ok((await list(restaurant, staff)).items.every(row => row.price > 0));
  await assert.rejects(save(9, 7, true, "available", firstWine), unavailable);
  await db.query("update public.swm_service_settings set can_glass_prices=true where restaurant_id=$1", [restaurant]);
  await db.query("update public.swm_service_memberships set enabled=false where restaurant_id=$1 and user_id=$2", [restaurant, staff.id]);
  await assert.rejects(save(9, 7, true, "available", firstWine), unavailable);
  await db.query("update public.swm_service_memberships set enabled=true where restaurant_id=$1 and user_id=$2", [restaurant, staff.id]);
  await db.query("insert into public.swm_service_accounts(user_id,email,credential_version,state) values ($1,$2,$3,'pending')",
    [staff.id, staff.email, id(999)]);
  await assert.rejects(save(9, 7, true, "available", firstWine), unavailable);
  console.log(`Smart Glass Pricing SQL OK · ${rows.length} verifiche di installazione, permessi, conflitti, audit, pairing e Newsletter`);
} finally {
  await db.close();
}
