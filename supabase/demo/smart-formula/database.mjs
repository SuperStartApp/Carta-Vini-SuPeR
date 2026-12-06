import { readFile } from "node:fs/promises";
import { id, slugs, originalWine } from "../smart-glass-pricing/database.mjs";
import { multiMenuDatabase, multi, breakfast, breakfastCategory } from "../multi-menu/database.mjs";

export const migration = "20261206000000_swm_smart_formula.sql";
export const italian = id(871);
export const american = id(872);
export const emptyFormula = id(873);
export const croissant = id(874);

export async function smartFormulaDatabase({ seedFormulas = true } = {}) {
  const demo = await multiMenuDatabase();
  const sql = await readFile("supabase/migrations/" + migration, "utf8");
  const snapshot = async () => (await demo.db.query(`
    select
      (select jsonb_agg(to_jsonb(c) - 'formula_enabled' - 'formula_price' - 'formula_description_it' - 'formula_description_en'
        order by restaurant_id,id) from public.swm_menu_categories c) categories,
      (select jsonb_agg(to_jsonb(d) order by restaurant_id,id) from public.swm_dishes d) dishes,
      (select jsonb_agg(to_jsonb(a) order by restaurant_id,dish_id,allergen_id) from public.swm_dish_allergens a) allergens,
      (select jsonb_agg(to_jsonb(p) order by restaurant_id,dish_id,slot) from public.swm_dish_pairings p) pairings
  `)).rows[0];
  const beforeData = await snapshot();
  const before = await Promise.all(slugs.map(demo.publicMenu));
  await demo.db.exec(sql);
  const after = await Promise.all(slugs.map(demo.publicMenu));
  const afterData = await snapshot();
  if (seedFormulas) await demo.db.exec(`
    update public.swm_menu_categories set name_it='Caffetteria',name_en='Coffee bar'
    where restaurant_id='${multi}' and id='${breakfastCategory}';
    insert into public.swm_menu_categories(restaurant_id,id,menu_id,name_it,name_en,position,formula_enabled,
      formula_price,formula_description_it,formula_description_en) values
      ('${multi}','${italian}','${breakfast}','Colazione italiana','Italian breakfast',10,true,12,
        'Colazione dolce della casa.','Our sweet breakfast.'),
      ('${multi}','${american}','${breakfast}','Colazione americana','American breakfast',20,true,20,
        'Colazione salata della casa.','Our savoury breakfast.'),
      ('${multi}','${emptyFormula}','${breakfast}','Formula senza disponibilità',null,30,true,14,null,null);
    insert into public.swm_dishes(id,restaurant_id,category_id,name_it,name_en,description_it,description_en,price,status) values
      ('${croissant}','${multi}','${italian}','Cornetto alla crema','Custard croissant','Impasto al burro','Butter pastry',null,'available'),
      ('${id(875)}','${multi}','${italian}','Yogurt e miele','Yogurt and honey','Miele locale',null,4.50,'available'),
      ('${id(876)}','${multi}','${american}','Uova strapazzate','Scrambled eggs','Con erba cipollina',null,null,'available'),
      ('${id(877)}','${multi}','${american}','Pane tostato','Toast','Pane ai cereali',null,0,'available'),
      ('${id(878)}','${multi}','${breakfastCategory}','Acqua al banco','Counter water',null,null,0,'available'),
      ('${id(879)}','${multi}','${emptyFormula}','Portata non disponibile',null,null,null,null,'suspended');
    insert into public.swm_dish_allergens(restaurant_id,dish_id,allergen_id) values
      ('${multi}','${croissant}',1), ('${multi}','${croissant}',7), ('${multi}','${id(876)}',3);
    insert into public.swm_dish_pairings(restaurant_id,dish_id,wine_id,slot,serving_mode)
    values ('${multi}','${croissant}','${originalWine}',1,'both');
  `);
  return { ...demo, sql, before, after, beforeData, afterData };
}
