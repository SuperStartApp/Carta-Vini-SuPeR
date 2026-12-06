import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { accounts, id, slugs, originalWine } from "../smart-glass-pricing/database.mjs";
import { multiMenuDatabase, multi, breakfast, breakfastCategory, single } from "../multi-menu/database.mjs";
import { american, italian, emptyFormula, croissant, migration, smartFormulaDatabase } from "./database.mjs";

const demo = await smartFormulaDatabase();
const { db, sql, before, after, beforeData, afterData, publicMenu, as } = demo;
const [admin, staff] = accounts;
const query = (statement, args = [], user = admin) => as("authenticated", {
  sub: user.id, app_metadata: user.app_metadata,
}, tx => tx.query(statement,args));
const call = async (name, args, user = admin) => (await query(
  `select public.${name}(${args.map((_,i) => "$"+(i+1)).join(",")}) as value`, args,user)).rows[0].value;
const save = fields => call("swm_save_dish", [{ restaurant_id: multi, menu_id: breakfast,
  category_id: italian, name_it: "Cornetto alla crema", status: "available", ...fields }, [1,7], [originalWine]]);
const categories = async () => (await publicMenu(slugs[0])).menus.find(m => m.id === breakfast).categories;
const toggle = (id, value) => query("update public.swm_menu_categories set formula_enabled=$1 where restaurant_id=$2 and id=$3", [value,multi,id]);

try {
  assert.deepEqual(before, after);
  assert.deepEqual(beforeData, afterData);
  const { rows } = await db.query(await readFile("supabase/verify/"+migration,"utf8"));
  for (const { controllo, ok } of rows) assert.equal(ok,true,controllo);
  const legacy = await multiMenuDatabase();
  try {
    const legacyBefore = await Promise.all(slugs.map(legacy.publicMenu));
    await assert.rejects(legacy.db.exec(sql.replace(/commit;\s*$/i,"select 1/0; commit;")), { code: "22012" });
    await legacy.db.exec("rollback");
    assert.equal((await legacy.db.query(`select count(*)::int as columns from information_schema.columns
      where table_name='swm_menu_categories' and column_name='formula_enabled'`)).rows[0].columns,0);
    assert.deepEqual(await Promise.all(slugs.map(legacy.publicMenu)),legacyBefore);
  } finally { await legacy.db.close(); }
  const legacyCategory = await query(`insert into public.swm_menu_categories(restaurant_id,name_it)
    values ($1,'Categoria aggiunta dal frontend precedente') returning formula_enabled`,[multi]);
  assert.equal(legacyCategory.rows[0].formula_enabled,false);
  let groups = await categories();
  assert.equal(groups.find(c => c.id===breakfastCategory).dishes.find(d => d.id===id(878)).price,0);
  assert.equal(groups.find(c => c.id===italian).formula.price,12);
  assert.equal(groups.find(c => c.id===american).formula.price,20);
  assert.ok(groups.filter(c=>c.formula).every(c=>c.dishes.every(d=>!Object.hasOwn(d,"price"))));
  assert.equal(groups.find(c=>c.id===emptyFormula),undefined);
  assert.deepEqual(groups.find(c=>c.id===italian).dishes.find(d=>d.id===croissant).allergens.map(a=>a.id),[1,7]);
  assert.equal(groups.find(c=>c.id===italian).dishes.find(d=>d.id===croissant).pairings[0].wine_id,originalWine);
  for (const invalid of ["0","-1","NaN",null]) {
    await assert.rejects(query("update public.swm_menu_categories set formula_price=$1 where restaurant_id=$2 and id=$3",
      [invalid,multi,italian]),{code:"23514"});
  }
  await assert.rejects(toggle(italian,false),error=>error.code==="P8502" && error.message.includes("Cornetto alla crema"));
  await assert.rejects(save({id:croissant,category_id:breakfastCategory}),{code:"P8501"});
  await assert.rejects(save({id:croissant,restaurant_id:single}),{code:"42501"});
  await assert.rejects(query("update public.swm_dishes set price=null where restaurant_id=$1 and id=$2",[multi,id(878)]),{code:"P8501"});
  const copied = await save({name_it:"Cornetto duplicato",status:"suspended",price:null,pairing_source:croissant});
  assert.equal((await query("select price from public.swm_dishes where id=$1",[copied])).rows[0].price,null);
  await query("update public.swm_dishes set price=0 where id=$1",[copied]);
  await save({id:croissant,price:0,serving_modes:["both"]});
  await save({id:croissant,serving_modes:["both"]});
  await toggle(italian,false);
  groups = await categories();
  assert.equal(groups.find(c=>c.id===italian).formula,undefined);
  assert.equal(groups.find(c=>c.id===italian).dishes.find(d=>d.id===croissant).price,0);
  assert.equal(groups.find(c=>c.id===italian).dishes.find(d=>d.id===id(875)).price,4.5);
  await toggle(italian,true);
  const service = await call("swm_service_list",[multi,"dishes","cornetto",null,"all",1,breakfast],staff);
  assert.equal(service.items.find(d=>d.id===croissant).formula_name,"Colazione italiana");
  assert.equal(service.items.find(d=>d.id===croissant).price,null);
  assert.equal(service.can_edit_price,false);
  assert.equal(await call("swm_service_set_availability",[multi,"dishes",croissant,"available","suspended"],staff),true);
  assert.equal((await categories()).find(c=>c.id===italian).dishes.some(d=>d.id===croissant),false);
  const pairings = await call("swm_service_pairing_dishes",[multi,"cornetto",null,"all",1,breakfast],staff);
  assert.equal(pairings.items.find(d=>d.id===croissant).formula_name,"Colazione italiana");
  assert.equal(pairings.items.find(d=>d.id===croissant).wines.length,1);
  console.log(`Smart Formula SQL OK · ${rows.length} verifiche, compatibilità, prezzi zero e NULL, isolamento, duplicazione e sospensione`);
} finally {
  await db.close();
}
