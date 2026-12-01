import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { newsletterDatabase, privacy, restaurants, slugs, source } from "./database.mjs";

const { db, as, subscribe, invoke, before } = await newsletterDatabase();
try {
  const { rows: checks } = await db.query(await readFile("supabase/verify/20261201000000_swm_newsletter.sql", "utf8"));
  for (const { controllo, ok } of checks) assert.equal(ok, true, controllo);
  const rpc = (name, restaurant, role = "authenticated", admin = true) =>
    as(role, async tx => (await tx.query(`select public.swm_newsletter_${name}($1) as value`, [restaurant])).rows[0].value, admin);

  const menu = await invoke("swm_public_menu", { restaurant_slug: slugs[0] }, "anon", false);
  assert.deepEqual(menu.restaurant.newsletter, { privacy_url: privacy });
  delete menu.restaurant.newsletter;
  delete menu.restaurant.instagram_url;
  delete before.restaurant.instagram_url;
  assert.deepEqual(menu, before);
  const special = await invoke("swm_public_special_menus", { restaurant_slug: slugs[0], occasion_slug: "degustazione" }, "anon", false);
  assert.deepEqual(special.restaurant.newsletter, { privacy_url: privacy });
  assert.ok(special.occasion);
  assert.equal(JSON.stringify(special).includes("condivisa@example.test"), false);
  assert.equal((await invoke("swm_public_menu", { restaurant_slug: slugs[2] }, "anon", false)).restaurant.newsletter, undefined);

  assert.equal(await subscribe(slugs[2], "terzo@example.test"), "unavailable");
  assert.equal(await subscribe(slugs[0], "bad", {}), "invalid");
  assert.equal(await subscribe(slugs[0], "senza@example.test", { accepted: false }), "invalid");
  assert.equal(await subscribe(slugs[0], "stale@example.test", { version: "old" }), "invalid");
  assert.equal(await subscribe(slugs[0], "stale@example.test", { privacy: privacy + "-changed" }), "unavailable");
  const duplicate = await Promise.all(["DOPPIA@example.test", " doppia@example.test "].map(email => subscribe(slugs[0], email)));
  assert.deepEqual(duplicate, ["received","received"]);
  assert.equal(await subscribe(slugs[1], "doppia@example.test"), "received");
  assert.equal((await db.query("select email from public.swm_newsletter_subscriptions where email='doppia@example.test'")).rows.length, 2);
  assert.equal(await subscribe(slugs[0], "revocata@example.test"), "received");

  const rate = await Promise.all(Array.from({ length: 10 }, (_, n) =>
    subscribe(slugs[1], `rate-${n}@example.test`, { source: source("one-ip") })));
  assert.equal(rate.filter(value => value === "received").length, 8);
  assert.equal(rate.filter(value => value === "limited").length, 2);
  await db.query(`update public.swm_restaurants
    set newsletter_rate=jsonb_build_object('bucket',floor(extract(epoch from statement_timestamp())/600),'total',120,'sources','{}'::jsonb)
    where id=$1`, [restaurants[1]]);
  assert.equal(await subscribe(slugs[1], "nuova-sorgente@example.test"), "limited");
  await db.query(`update public.swm_restaurants set newsletter_rate=jsonb_set(newsletter_rate,'{bucket}',
    to_jsonb(floor(extract(epoch from statement_timestamp())/600)::bigint - 1)) where id=$1`, [restaurants[0]]);
  const manual = (await readFile("DATABASE.md", "utf8"))
    .match(/update public\.swm_restaurants\r?\nset newsletter_rate = '\{\}'::jsonb[\s\S]*?;/)[0];
  assert.equal((await db.query(manual)).affectedRows, 1);
  const { rows: cleared } = await db.query("select newsletter_rate,newsletter_contact_email from public.swm_restaurants where id=$1", [restaurants[0]]);
  assert.deepEqual(cleared[0], { newsletter_rate: {}, newsletter_contact_email: "privacy@example.test" });
  assert.equal(await subscribe(slugs[1], "ancora-limitata@example.test"), "limited");

  const rows = tx => tx.query("select id from public.swm_newsletter_subscriptions");
  await assert.rejects(as("anon", rows), /permission denied/);
  assert.deepEqual((await as("authenticated", rows, false)).rows, []);
  await assert.rejects(as("authenticated", tx => tx.query(
    "select public.swm_newsletter_subscribe(null,null,null,null,null,null,null)")), /permission denied/);
  await assert.rejects(rpc("revoke", restaurants[0], "authenticated", false), { code: "42501" });
  assert.equal(await rpc("export", restaurants[0], "authenticated", false), null);
  const first = await rpc("export", restaurants[0]);
  assert.ok(first.emails.includes("condivisa@example.test"));
  assert.ok(!first.emails.includes("revocata@example.test"));
  const shared = await db.query("select id from public.swm_newsletter_subscriptions where restaurant_id=$1 and email=$2",
    [restaurants[0], "condivisa@example.test"]);
  await rpc("revoke", shared.rows[0].id);
  assert.ok(!(await rpc("export", restaurants[0])).emails.includes("condivisa@example.test"));
  assert.ok((await rpc("export", restaurants[1])).emails.includes("condivisa@example.test"));
  console.log(`${checks.length}/${checks.length} controlli post-installazione e scenari SQL superati.`);
} finally {
  await db.close();
}
