import { readFile } from "node:fs/promises";
import { id, originalWine, restaurants, slugs, smartGlassDatabase } from "../smart-glass-pricing/database.mjs";

export const migration = "20261205000000_swm_multi_menu.sql";
export const breakfast = id(841);
export const brunch = id(842);
export const closed = id(843);
export const breakfastCategory = id(851);
export const brunchCategory = id(852);
export const closedCategory = id(853);
export const multi = restaurants[0];
export const single = restaurants[1];
export const empty = restaurants[2];

export async function multiMenuDatabase() {
  const demo = await smartGlassDatabase();
  const { db, invoke } = demo;
  await db.exec(`
    update public.swm_restaurants set is_published = true where id in ('${single}','${empty}');
    insert into public.swm_dishes(id,restaurant_id,category_id,name_it,name_en,price,status)
    select '${id(825)}',restaurant_id,id,'Tagliatelle della casa','House tagliatelle',13.50,'available'
    from public.swm_menu_categories where restaurant_id = '${single}' and name_it = 'Primi piatti';
    insert into public.swm_dish_allergens(restaurant_id,dish_id,allergen_id) values ('${single}','${id(825)}',1);
    insert into public.swm_dishes(id,restaurant_id,category_id,name_it,price,status)
    select '${id(826)}',restaurant_id,id,'Acqua minerale',2,'available'
    from public.swm_menu_categories where restaurant_id = '${multi}' and name_it = 'Bevande';
  `);
  const publicMenu = slug => invoke("swm_public_menu", { restaurant_slug: slug }, "anon", false);
  const publicSpecial = occasion => invoke("swm_public_special_menus", { restaurant_slug: slugs[0], occasion_slug: occasion }, "anon", false);
  const snapshot = async () => (await db.query(`
    select
      (select jsonb_agg(to_jsonb(c) - 'menu_id' order by restaurant_id,id) from public.swm_menu_categories c) categories,
      (select jsonb_agg(to_jsonb(d) order by restaurant_id,id) from public.swm_dishes d) dishes,
      (select jsonb_agg(to_jsonb(a) order by restaurant_id,dish_id,allergen_id) from public.swm_dish_allergens a) allergens,
      (select jsonb_agg(to_jsonb(p) order by restaurant_id,dish_id,slot) from public.swm_dish_pairings p) pairs
  `)).rows[0];
  const previous = { data: await snapshot(), public: await Promise.all(slugs.map(publicMenu)), special: await publicSpecial() };
  await db.exec(await readFile("supabase/migrations/" + migration, "utf8"));
  const migrated = { data: await snapshot(), public: await Promise.all(slugs.map(publicMenu)), special: await publicSpecial() };
  await db.exec(`
    update public.swm_service_settings set can_dishes=true,can_pairings=true where restaurant_id='${single}';
    insert into public.swm_menus(restaurant_id,id,name_it,name_en,subtitle_it,subtitle_en,position,active) values
      ('${multi}','${breakfast}','Breakfast','Breakfast','La colazione della casa','Breakfast at our table',10,true),
      ('${multi}','${brunch}','Brunch','Brunch','Il nostro fine settimana',null,20,true),
      ('${multi}','${closed}','Menù di prova','Trial menu',null,null,30,false);
    insert into public.swm_menu_categories(restaurant_id,id,menu_id,name_it,name_en,position) values
      ('${multi}','${breakfastCategory}','${breakfast}','Bevande','Drinks',0),
      ('${multi}','${brunchCategory}','${brunch}','Bevande','Drinks',0),
      ('${multi}','${closedCategory}','${closed}','Bevande','Drinks',0);
    insert into public.swm_dishes(id,restaurant_id,category_id,name_it,name_en,description_it,description_en,price,status,position) values
      ('${id(861)}','${multi}','${breakfastCategory}','Cappuccino della casa','House cappuccino','Latte fresco','Fresh milk',3.50,'available',0),
      ('${id(862)}','${multi}','${brunchCategory}','Spremuta del Brunch','Brunch orange juice',null,null,5,'available',0),
      ('${id(863)}','${multi}','${closedCategory}','Tisana riservata','Hidden tea',null,null,4,'available',0),
      ('${id(864)}','${multi}','${breakfastCategory}','Caffè sospeso','Suspended coffee',null,null,2,'suspended',1);
    insert into public.swm_dish_allergens(restaurant_id,dish_id,allergen_id) values ('${multi}','${id(861)}',7);
    insert into public.swm_dish_pairings(restaurant_id,dish_id,wine_id,slot,serving_mode) values
      ('${multi}','${id(861)}','${originalWine}',1,'both');
    insert into public.swm_dishes(restaurant_id,category_id,name_it,name_en,price,status,position)
      select '${multi}','${breakfastCategory}','Frullato ' || i,'Smoothie ' || i,6,'available',i
      from generate_series(2,27) i;
  `);
  return { ...demo, previous, migrated, publicMenu, publicSpecial };
}
