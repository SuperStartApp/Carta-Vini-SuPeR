import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { isolatedSpecialDatabase } from "../special-menus/database.mjs";
import { id, restaurants as specialRestaurants, slugs as specialSlugs } from "../special-menus/fixtures.mjs";

export const restaurants = [...specialRestaurants, id(63)];
export const slugs = [...specialSlugs, "locanda-demo"];
export const adminId = id(900);
export const privacy = "https://example.test/privacy/v1";
export const consentVersion = "2026-12-01-v1";
export const source = value => createHash("sha256").update(String(value)).digest("hex");

export async function newsletterDatabase() {
  const special = await isolatedSpecialDatabase();
  const { db } = special;
  const before = await special.invoke("swm_public_menu", { restaurant_slug: slugs[0] }, "anon", false);
  const migration = await readFile("supabase/migrations/20261201000000_swm_newsletter.sql", "utf8");
  await db.exec(migration);
  await db.query("insert into public.swm_restaurants(id,name,slug,is_published) values ($1,$2,$3,true)",
    [restaurants[2], "Locanda dimostrativa", slugs[2]]);
  await db.query(`update public.swm_restaurants set newsletter_enabled=true, newsletter_privacy_url=$1,
    newsletter_contact_email='privacy@example.test', instagram_url='https://www.instagram.com/superdemo/'
    where id in ($2,$3)`, [privacy, ...restaurants.slice(0, 2)]);

  const as = (role, callback, admin = true) => db.transaction(async tx => {
    await tx.exec("set local role " + role);
    await tx.query("select set_config('request.jwt.claims',$1,true)",
      [JSON.stringify({ sub: adminId, app_metadata: { swm_admin: admin } })]);
    return callback(tx);
  });
  const subscribe = (slug, email, options = {}) => as("service_role", async tx => {
    const { rows } = await tx.query("select public.swm_newsletter_subscribe($1,$2,$3,$4,$5,$6,$7) as outcome", [
      slug, email, options.language ?? "it", options.accepted ?? true,
      options.version ?? consentVersion, options.privacy ?? privacy, options.source ?? source(email),
    ]);
    return rows[0].outcome;
  });

  await db.query(`insert into public.swm_newsletter_subscriptions
    (restaurant_id,email,language,consent_at,consent_version,privacy_url)
    select $1, 'demo-' || lpad(i::text,2,'0') || '@example.test',
      case when i % 2 = 0 then 'it' else 'en' end, statement_timestamp() - i * interval '1 day',$2,$3
    from generate_series(1,30) i`, [restaurants[0], consentVersion, privacy]);
  await db.query(`insert into public.swm_newsletter_subscriptions
    (restaurant_id,email,language,consent_version,privacy_url) values ($1,'storica@example.test','it',$2,$3)`,
    [restaurants[2], consentVersion, privacy]);
  await subscribe(slugs[0], "condivisa@example.test");
  await subscribe(slugs[1], "condivisa@example.test", { language: "en" });
  await subscribe(slugs[0], "revocata@example.test");
  await as("authenticated", tx => tx.query(`select public.swm_newsletter_revoke(id)
    from public.swm_newsletter_subscriptions where email='revocata@example.test'`));
  return { ...special, as, subscribe, before };
}
