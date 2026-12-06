import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import { accounts, password, smartGlassDatabase } from "./database.mjs";

const port = Number(process.env.SWM_DEMO_API_PORT ?? 55482);
const formula = process.env.SWM_DEMO_SMART_FORMULA === "1";
const multiMenu = formula || process.env.SWM_DEMO_MULTI_MENU === "1";
const { as, invoke, subscribe } = multiMenu
  ? await (await import("../smart-formula/database.mjs")).smartFormulaDatabase({ seedFormulas: formula })
  : await smartGlassDatabase();
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const tokens = new Map(accounts.map(user => {
  const payload = [encode({ alg: "HS256", typ: "JWT" }), encode({
    sub: user.id, exp: Math.floor(Date.now() / 1000) + 86400, app_metadata: user.app_metadata,
  })].join(".");
  return [payload + "." + createHmac("sha256", "glass-demo-only").update(payload).digest("base64url"), user];
}));
const rpc = {
  swm_service_password_state: [],
  swm_service_restaurants: [],
  swm_service_modules: ["target_restaurant"],
  swm_service_list: ["target_restaurant","target_kind","search_text","target_category","availability","page_number"],
  swm_service_set_availability: ["target_restaurant","target_kind","product","expected","desired"],
  swm_service_save_glass_price: ["target_restaurant","product","expected_price","expected_enabled","expected_status","desired_price"],
  swm_service_pairing_dishes: ["target_restaurant","search_text","target_category","pairing_filter","page_number"],
  swm_service_pairing_wines: ["target_restaurant","search_text"],
  swm_service_save_pairing_modes: ["target_restaurant","target_dish","expected","desired","expected_modes","desired_modes"],
  swm_service_member_emails: ["target_restaurant"],
  swm_newsletter_export: ["target_restaurant"],
  swm_newsletter_revoke: ["subscription_id"],
};
const rowFunctions = new Set(["swm_service_restaurants","swm_service_pairing_wines","swm_service_member_emails"]);
const tables = new Set([
  "swm_restaurants","swm_countries","swm_regions","swm_wineries","swm_wines","swm_wine_categories",
  "swm_grapes","swm_aging_methods","swm_appellations","swm_wine_characteristics","swm_wine_grapes","swm_wine_aging",
  "swm_wine_characteristic_links","swm_restaurant_wines","swm_restaurant_wine_categories","swm_dishes","swm_menu_categories",
  "swm_cocktails","swm_cocktail_categories","swm_dish_pairings","swm_allergens","swm_dish_allergens","swm_cocktail_allergens",
  "swm_service_settings","swm_service_memberships","swm_service_audit_log","swm_newsletter_subscriptions",
]);
if (multiMenu) {
  tables.add("swm_menus");
  rpc.swm_service_menus = ["target_restaurant"];
  rpc.swm_save_dish = ["dish_data","allergen_ids","wine_ids"];
}

const scalarFields = new Set(["id","restaurant_id","wine_id","user_id","status","glass_enabled","glass_price","slug","language"]);
const writable = {
  swm_restaurant_wines: ["bottle_price","glass_price","glass_enabled","status"],
  swm_restaurants: ["name","slug","is_published","logo_url","primary_color","cocktail_enabled","show_glass_section","instagram_url",
    "newsletter_enabled","newsletter_privacy_url","newsletter_contact_email"],
  swm_service_memberships: ["enabled","label"],
  swm_service_settings: ["restaurant_id","enabled","can_glass","can_glass_prices","can_wines","can_dishes","can_drinks","can_pairings"],
};
if (multiMenu) {
  for (const field of ["menu_id","dish_id","cocktail_id"]) scalarFields.add(field);
  writable.swm_menus = ["restaurant_id","name_it","name_en","subtitle_it","subtitle_en","position","active"];
  writable.swm_menu_categories = ["restaurant_id","menu_id","name_it","name_en","position"];
  writable.swm_dishes = ["price","status","position"];
  writable.swm_menu_categories.push("formula_enabled","formula_price","formula_description_it","formula_description_en");
}
const wineProjection = `to_jsonb(t) || jsonb_build_object('wine', (
  select to_jsonb(w) || jsonb_build_object('category',to_jsonb(c),'winery',to_jsonb(b),
    'region',to_jsonb(r)||jsonb_build_object('country',to_jsonb(n)),
    'appellation',to_jsonb(a),'grapes','[]'::jsonb,'aging','[]'::jsonb,'characteristics','[]'::jsonb)
  from public.swm_wines w join public.swm_wine_categories c on c.id=w.category_id
  join public.swm_wineries b on b.id=w.winery_id join public.swm_regions r on r.id=w.region_id
  join public.swm_countries n on n.id=r.country_id left join public.swm_appellations a on a.id=w.appellation_id
  where w.id=t.wine_id))`;
let calls = [];

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const name = url.pathname.split("/").at(-1);
  const token = req.headers.authorization?.slice(7);
  const user = tokens.get(token);
  const single = req.headers.accept?.includes("application/vnd.pgrst.object");
  const send = (data, status = 200, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(JSON.stringify(data));
  };
  try {
    if (url.pathname === "/demo-calls") {
      const snapshot = calls.filter(call => url.searchParams.get("scope") !== "anon" || !call.authenticated);
      if (req.method === "DELETE") calls = [];
      return send(snapshot.map(call => call.name));
    }
    let body = "";
    for await (const chunk of req) body += chunk;
    const input = body ? JSON.parse(body) : {};
    if (url.pathname === "/auth/v1/token") {
      const account = [...tokens].find(([key, demoUser]) =>
        (input.email === demoUser.email && input.password === password) || input.refresh_token === key);
      if (!account) return send({ message: "Credenziali demo non valide" }, 400);
      return send({ access_token: account[0], refresh_token: account[0], expires_in: 86400, token_type: "bearer", user: account[1] });
    }
    if (url.pathname === "/auth/v1/user") return send(user ?? { message: "Unauthorized" }, user ? 200 : 401);
    if (url.pathname === "/auth/v1/logout") return send(null);
    calls.push({ name, authenticated: Boolean(user) });
    if (["swm_public_menu","swm_public_special_menus","swm_admin_special_menu"].includes(name)) {
      return send(await invoke(name, input, user ? "authenticated" : "anon", user?.app_metadata.swm_admin === true));
    }
    if (name === "swm_newsletter_subscribe" && req.headers.apikey === "glass-demo-server") {
      return send(await subscribe(input.target_slug, input.submitted_email, {
        language: input.submitted_language, accepted: input.accepted, version: input.displayed_version,
        privacy: input.displayed_privacy_url, source: input.source_key,
      }));
    }
    const run = callback => as(user ? "authenticated" : "anon",
      user ? { sub: user.id, app_metadata: user.app_metadata } : {}, callback);
    if (Object.hasOwn(rpc, name)) {
      const values = rpc[name].map(key => input[key] ?? null);
      if (name === "swm_service_pairing_wines") values[1] ??= "";
      if (multiMenu && ["swm_service_list","swm_service_pairing_dishes"].includes(name) && Object.hasOwn(input,"target_menu")) {
        values.push(input.target_menu);
      }
      const marks = values.map((_, n) => "$" + (n + 1)).join(",");
      const rows = await run(async tx => (await tx.query(rowFunctions.has(name)
        ? `select * from public.${name}(${marks})` : `select public.${name}(${marks}) as value`, values)).rows);
      return send(rowFunctions.has(name) ? rows : rows[0]?.value ?? null);
    }
    if (!tables.has(name)) return send({ message: "Rotta demo sconosciuta" }, 404);
    const values = [];
    const parameter = value => "$" + values.push(value);
    const predicates = [];
    for (const [field, condition] of url.searchParams) {
      if (!scalarFields.has(field)) continue;
      if (condition.startsWith("eq.")) predicates.push(`t.${field}=${parameter(condition.slice(3))}`);
      if (condition === "is.null") predicates.push(`t.${field} is null`);
    }
    const categoryMenu = url.searchParams.get("category.menu_id");
    if (multiMenu && name === "swm_dishes" && categoryMenu?.startsWith("eq.")) {
      predicates.push(`exists (select 1 from public.swm_menu_categories c
        where c.restaurant_id=t.restaurant_id and c.id=t.category_id and c.menu_id=${parameter(categoryMenu.slice(3))})`);
    }
    const where = predicates.length ? "where " + predicates.join(" and ") : "";
    const keys = (writable[name] ?? []).filter(key => Object.hasOwn(input, key));
    if (req.method === "PATCH" && keys.length && predicates.length) {
      const set = keys.map(key => `${key}=${parameter(input[key])}`).join(",");
      const { rows } = await run(tx => tx.query(`update public.${name} t set ${set} ${where} returning *`, values));
      return send(single ? rows[0] ?? null : rows);
    }
    if (multiMenu && req.method === "POST" && keys.length && ["swm_menus","swm_menu_categories"].includes(name)) {
      const marks = keys.map(key => parameter(input[key])).join(",");
      const { rows } = await run(tx => tx.query(`insert into public.${name}(${keys.join(",")}) values(${marks}) returning id`, values));
      return send(single ? rows[0] ?? null : rows, 201);
    }
    if (multiMenu && req.method === "DELETE" && predicates.length && ["swm_menu_categories","swm_dishes"].includes(name)) {
      const { rows } = await run(tx => tx.query(`delete from public.${name} t ${where} returning id`, values));
      return send(single ? rows[0] ?? null : rows);
    }
    if (req.method === "POST" && name === "swm_service_settings") {
      const marks = keys.map(key => parameter(input[key])).join(",");
      const set = keys.filter(key => key !== "restaurant_id").map(key => `${key}=excluded.${key}`).join(",");
      const { rows } = await run(tx => tx.query(`insert into public.${name}(${keys.join(",")}) values(${marks})
        on conflict(restaurant_id) do update set ${set} returning *`, values));
      return send(rows);
    }
    if (req.method !== "GET" && req.method !== "HEAD") return send({ message: "Metodo demo non disponibile" }, 405);
    const selected = url.searchParams.get("select") ?? "";
    let projection = "to_jsonb(t)";
    if (multiMenu && name === "swm_dishes" && selected === "category_id,name_it,name_en,description_it,description_en,price") {
      projection = "jsonb_build_object('category_id',t.category_id,'name_it',t.name_it,'name_en',t.name_en," +
        "'description_it',t.description_it,'description_en',t.description_en,'price',t.price)";
    }
    if (name === "swm_restaurant_wines" && selected.includes("wine:")) projection = wineProjection;
    if (multiMenu && name === "swm_dishes" && selected.includes("category:")) {
      projection += ` || jsonb_build_object('category',(select to_jsonb(c) || jsonb_build_object('menu',to_jsonb(m))
        from public.swm_menu_categories c join public.swm_menus m on m.restaurant_id=c.restaurant_id and m.id=c.menu_id
        where c.restaurant_id=t.restaurant_id and c.id=t.category_id),
        'allergens',coalesce((select jsonb_agg(jsonb_build_object('allergen',to_jsonb(a)))
          from public.swm_dish_allergens l join public.swm_allergens a on a.id=l.allergen_id
          where l.restaurant_id=t.restaurant_id and l.dish_id=t.id),'[]'::jsonb))`;
    } else if (["swm_dishes","swm_cocktails"].includes(name) && selected.includes("category:")) {
      const categories = name === "swm_dishes" ? "swm_menu_categories" : "swm_cocktail_categories";
      projection += ` || jsonb_build_object('category',(select to_jsonb(c) from public.${categories} c
        where c.id=t.category_id and c.restaurant_id=t.restaurant_id),'allergens','[]'::jsonb)`;
    }
    const order = (url.searchParams.get("order") ?? "").split(",").filter(value => /^[a-z_]+\.(?:asc|desc)$/.test(value))
      .map(value => value.replace(".", " ")).join(",");
    const limit = Math.min(1000, Math.max(0, Number(url.searchParams.get("limit") ?? 1000)));
    const offset = Math.max(0, Number(url.searchParams.get("offset") ?? 0));
    const result = await run(async tx => {
      const total = (await tx.query(`select count(*)::int as total from public.${name} t ${where}`, values)).rows[0].total;
      const { rows } = await tx.query(`select ${projection} as value from public.${name} t ${where}
        ${order ? "order by " + order : ""} limit ${parameter(limit)} offset ${parameter(offset)}`, values);
      return { rows: rows.map(row => row.value), total };
    });
    return send(single ? result.rows[0] ?? null : result.rows, 200, { "Content-Range": result.rows.length
      ? `${offset}-${offset + result.rows.length - 1}/${result.total}` : `*/${result.total}` });
  } catch (error) {
    return send({ code: error.code, message: error.message }, error.code === "42501" ? 403 : 400);
  }
}).listen(port, "127.0.0.1", () => console.log(`API demo ${formula ? "Smart Formula" : multiMenu ? "Smart Multi Menu" : "Smart Glass Pricing"} su http://127.0.0.1:${port}`));
