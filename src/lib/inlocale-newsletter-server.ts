import "server-only";
import { cutoverMode, masterUrl } from "./inlocale-cutover";

export function masterNewsletterConfig() {
  if (cutoverMode() !== "live") return null;
  const key = process.env.SWM_MASTER_NEWSLETTER_KEY?.trim();
  // This credential is used exclusively by the server newsletter route.
  return key && key.startsWith("sb_secret_") ? { url: masterUrl, key } : null;
}

