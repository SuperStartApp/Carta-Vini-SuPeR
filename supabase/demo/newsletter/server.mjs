import { createServer } from "node:http";
import { createHmac } from "node:crypto";
import { adminId, newsletterDatabase } from "./database.mjs";

const { as, db, invoke } = await newsletterDatabase();
const user = {
  id: adminId, aud: "authenticated", role: "authenticated", email: "studio@example.test",
  app_metadata: { swm_admin: true }, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
};
const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
const payload = [encode({ alg: "HS256", typ: "JWT" }), encode({
  sub: adminId, exp: Math.floor(Date.now() / 1000) + 3600, app_metadata: user.app_metadata,
})].join(".");
const token = payload + "." + createHmac("sha256", "demo-only").update(payload).digest("base64url");
const rpcArgs = {
  swm_newsletter_subscribe: ["target_slug","submitted_email","submitted_language","accepted","displayed_version","displayed_privacy_url","source_key"],
  swm_newsletter_export: ["target_restaurant"],
  swm_newsletter_revoke: ["subscription_id"],
};
const settings = ["name","slug","logo_url","primary_color","is_published","cocktail_enabled","show_glass_section","instagram_url",
  "newsletter_enabled","newsletter_privacy_url","newsletter_contact_email"];
let calls = [];

createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:55481");
  const path = url.pathname;
  const send = (data, status = 200, headers = {}) => {
    res.writeHead(status, { "Content-Type": "application/json", ...headers });
    res.end(JSON.stringify(data));
  };
  if (path === "/demo-calls") {
    const snapshot = calls;
    if (req.method === "DELETE") calls = [];
    return send(snapshot);
  }
  const admin = req.headers.authorization === "Bearer " + token;
  const privileged = req.headers.apikey === "newsletter-demo-server";
  const single = req.headers.accept?.includes("application/vnd.pgrst.object");
  const role = privileged ? "service_role" : admin ? "authenticated" : "anon";
  try {
    let body = "";
    for await (const chunk of req) body += chunk;
    const input = body ? JSON.parse(body) : {};
    if (path === "/auth/v1/token" && input.email === user.email && input.password === "Newsletter-Demo!") {
      return send({ access_token: token, token_type: "bearer", expires_in: 3600, refresh_token: token, user });
    }
    if (path === "/auth/v1/user") return send(admin ? user : { message: "Unauthorized" }, admin ? 200 : 401);

    calls.push(path);
    const name = path.split("/").at(-1);
    if (name === "swm_public_menu" || name === "swm_public_special_menus") {
      return send(await invoke(name, input, "anon", false));
    }
    if (Object.hasOwn(rpcArgs, name)) {
      const values = rpcArgs[name].map(key => input[key] ?? null);
      const marks = values.map((_, n) => "$" + (n + 1)).join(",");
      const result = await as(role, async tx => (await tx.query(
        `select public.${name}(${marks}) as value`, values)).rows[0].value, admin);
      return send(result ?? null);
    }
    if (name === "swm_restaurants" && admin) {
      const id = url.searchParams.get("id")?.slice(3);
      if (req.method === "PATCH") {
        const keys = settings.filter(key => Object.hasOwn(input, key));
        const values = keys.map(key => input[key]);
        const sets = keys.map((key, index) => `${key}=$${index + 1}`).join(",");
        const { rows } = await db.query(`update public.swm_restaurants set ${sets}
          where id=$${keys.length + 1} returning id`, [...values,id]);
        return send(single ? rows[0] ?? null : rows);
      }
      const { rows } = await db.query(`select * from public.swm_restaurants ${id ? "where id=$1" : ""}
        order by name`, id ? [id] : []);
      return send(single ? rows[0] ?? null : rows);
    }
    if (name === "swm_newsletter_subscriptions" && req.method === "GET") {
      const values = [];
      const clauses = [];
      for (const [field, op] of [["restaurant_id","eq"],["language","eq"],["status","eq"],["email","ilike"],["consent_at","gte"],["consent_at","lte"]]) {
        const value = url.searchParams.getAll(field).find(item => item.startsWith(op + "."));
        if (!value) continue;
        values.push(value.slice(op.length + 1));
        clauses.push(`${field} ${{ eq: "=", ilike: "ilike", gte: ">=", lte: "<=" }[op]} $${values.length}`);
      }
      const offset = Number(url.searchParams.get("offset") ?? 0);
      const limit = Number(url.searchParams.get("limit") ?? 25);
      const where = clauses.length ? "where " + clauses.join(" and ") : "";
      const result = await as(role, async tx => {
        const count = (await tx.query(`select count(*)::integer as total from public.swm_newsletter_subscriptions ${where}`, values)).rows[0].total;
        const { rows } = await tx.query(`select * from public.swm_newsletter_subscriptions ${where}
          order by consent_at desc,id desc limit $${values.length + 1} offset $${values.length + 2}`, [...values,limit,offset]);
        return { count, rows };
      }, admin);
      return send(result.rows, 200, { "Content-Range": result.rows.length
        ? `${offset}-${offset + result.rows.length - 1}/${result.count}` : `*/${result.count}` });
    }
    if (admin && path.startsWith("/rest/v1/")) return send([], 200, { "Content-Range": "*/0" });
    return send({ message: "Non disponibile nella demo" }, 404);
  } catch (error) {
    return send({ code: error.code, message: error.message }, error.code === "42501" ? 403 : 400);
  }
}).listen(55481, "127.0.0.1", () => console.log("API demo Newsletter Studio su http://127.0.0.1:55481"));
