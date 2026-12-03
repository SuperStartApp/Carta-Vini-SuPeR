import { readFile } from "node:fs/promises";
import { adminId, newsletterDatabase, restaurants, slugs } from "../newsletter/database.mjs";
import { id } from "../special-menus/fixtures.mjs";

export { adminId, id, restaurants, slugs };
export const migration = "20261203000000_swm_smart_glass_pricing.sql";
export const originalWine = id(201);
export const firstWine = id(210);
export const staffId = id(901);
const noPermissionsRestaurant = id(64);
export const password = "Calici-Demo-82!";
export const accounts = [
  { id: adminId, email: "studio@example.test", app_metadata: { swm_admin: true } },
  { id: staffId, email: "calici@example.test", app_metadata: {} },
  { id: id(902), email: "prezzi@example.test", app_metadata: {} },
  { id: id(903), email: "disponibilita@example.test", app_metadata: {} },
  { id: id(904), email: "senza-permessi@example.test", app_metadata: {} },
  { id: id(905), email: "multiristorante@example.test", app_metadata: {} },
].map(user => ({ ...user, role: "authenticated", aud: "authenticated", user_metadata: {}, created_at: "2026-01-01T00:00:00Z" }));

export const seed = `
  insert into public.swm_restaurants(id,name,slug) values ('${noPermissionsRestaurant}','Sala senza permessi','sala-demo');
  insert into auth.users(id,email,raw_app_meta_data) values
    ${accounts.map(user => `('${user.id}','${user.email}','${JSON.stringify(user.app_metadata)}')`).join(",")};
  insert into public.swm_service_settings(restaurant_id,enabled,can_glass,can_glass_prices,can_pairings,can_wines)
  values ('${restaurants[0]}',true,true,true,true,true), ('${restaurants[1]}',true,false,true,false,false),
    ('${restaurants[2]}',true,true,false,false,false);
  update public.swm_service_settings set can_dishes=true,can_drinks=true where restaurant_id='${restaurants[0]}';
  insert into public.swm_service_settings(restaurant_id,enabled) values ('${noPermissionsRestaurant}',true);
  insert into public.swm_service_memberships(user_id,restaurant_id,enabled) values
    ('${staffId}','${restaurants[0]}',true), ('${id(902)}','${restaurants[1]}',true),
    ('${id(903)}','${restaurants[2]}',true), ('${id(904)}','${noPermissionsRestaurant}',true),
    ('${id(905)}','${restaurants[0]}',true), ('${id(905)}','${restaurants[1]}',true),
    ('${id(905)}','${restaurants[2]}',true);
  update public.swm_restaurant_wines set glass_price=6.50 where restaurant_id='${restaurants[0]}' and wine_id='${originalWine}';
  update public.swm_restaurant_wines set glass_price=0 where restaurant_id='${restaurants[1]}';
  insert into public.swm_wines(id,name,category_id,winery_id,region_id)
    select ('45000000-0000-4000-8000-' || lpad(i::text,12,'0'))::uuid,
      'Vino del servizio ' || i, category_id, winery_id, region_id
    from public.swm_wines cross join generate_series(210,236) i where id='${originalWine}';
  insert into public.swm_restaurant_wines(restaurant_id,wine_id,bottle_price,status)
    select '${restaurants[0]}',id,28,case right(name,3) when '211' then 'suspended'
      when '212' then 'unavailable' else 'available' end
    from public.swm_wines where name like 'Vino del servizio %';
  insert into public.swm_restaurant_wines(restaurant_id,wine_id,bottle_price,glass_price,status)
    values ('${restaurants[2]}','${originalWine}',25,6.50,'available'),
      ('${restaurants[2]}','${firstWine}',28,null,'available'),
      ('${restaurants[2]}','${id(211)}',28,0,'available');
  insert into public.swm_dishes(id,restaurant_id,category_id,name_it,price,status)
    select ('45000000-0000-4000-8000-' || lpad((310+i)::text,12,'0'))::uuid,
      '${restaurants[0]}','${id(301)}', (array['Piatto Bottiglia','Piatto Calice','Piatto Entrambi'])[i],16,'available'
    from generate_series(1,3) i;
  insert into public.swm_dish_pairings(restaurant_id,dish_id,wine_id,slot,serving_mode)
    select restaurant_id,id,'${originalWine}',1,
      case name_it when 'Piatto Bottiglia' then 'bottle' when 'Piatto Calice' then 'glass' else 'both' end
    from public.swm_dishes where name_it like 'Piatto %';
`;

export async function smartGlassDatabase() {
  const demo = await newsletterDatabase();
  await demo.db.exec(await readFile("supabase/migrations/" + migration, "utf8"));
  await demo.db.exec(seed);
  const as = (role, claims, callback) => demo.db.transaction(async tx => {
    await tx.exec(role === "anon" ? "set local role anon" : "set local role authenticated");
    await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(claims)]);
    return callback(tx);
  });
  return { ...demo, as };
}
