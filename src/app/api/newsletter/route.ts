import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { cutoverMode } from "../../../lib/inlocale-cutover";
import { masterNewsletterConfig } from "../../../lib/inlocale-newsletter-server";
import { serviceAccountAdmin } from "../../../lib/service-account-admin";
import { newsletterConsentVersion, newsletterEmail, newsletterPrivacyUrl } from "../../../lib/newsletter";

const headers = { "Cache-Control": "no-store" };

async function readSubmission(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let body = "";
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return new URLSearchParams(body + decoder.decode());
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const reply = (status: number) => new Response(null, { status, headers });
  const origin = request.headers.get("origin");
  const requestUrl = new URL(request.url);
  const host = request.headers.get("host") ?? requestUrl.host;
  if (origin && origin !== requestUrl.protocol + "//" + host) return reply(403);
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return reply(415);
  const fields = await readSubmission(request);
  if (!fields) return reply(400);
  if (fields.get("website")) return reply(204);
  const email = newsletterEmail(fields.get("email") ?? "");
  const slug = fields.get("slug");
  const language = fields.get("language");
  const version = fields.get("version");
  const privacyUrl = fields.get("privacy_url") ?? "";
  if (!email || !slug || slug.length > 80 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || (language !== "it" && language !== "en") || fields.get("consent") !== "on"
    || version !== newsletterConsentVersion || !newsletterPrivacyUrl(privacyUrl)) return reply(400);

  const mode = cutoverMode();
  // Preview serves the new public data but never accepts a real subscription.
  if (mode === "preview") return reply(503);
  const target = mode === "live" ? masterNewsletterConfig() : null;
  const db = mode === "off" ? serviceAccountAdmin() : target ? createClient(target.url, target.key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: (input, options) => fetch(input, { ...options, cache: "no-store" }) },
  }) : null;
  const secret = mode === "off" ? process.env.SWM_SUPABASE_ADMIN_KEY?.trim() : target?.token;
  if (!db || !secret) return reply(503);
  const forwarded = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for") : null;
  const ip = forwarded && isIP(forwarded) ? forwarded : "unknown";
  const source = createHmac("sha256", secret).update(`swm-newsletter:${slug}:${ip}`).digest("hex");
  const { data, error } = await db.rpc(mode === "live" ? "inlocale_wm_newsletter_ingress" : "swm_newsletter_subscribe", {
    ...(target ? { ingress_token: target.token } : {}),
    target_slug: slug, submitted_email: email, submitted_language: language, accepted: true,
    displayed_version: version, displayed_privacy_url: privacyUrl, source_key: source,
  });
  if (error || data === "denied") return reply(503);
  if (data === "received") return reply(204);
  if (data === "limited") return reply(429);
  return reply(data === "invalid" ? 400 : 409);
}

