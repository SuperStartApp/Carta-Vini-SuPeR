import "server-only";
import { cutoverMode, masterPublicConfig } from "./inlocale-cutover";

export function masterNewsletterConfig() {
  if (cutoverMode() !== "live") return null;
  const connection = masterPublicConfig();
  const token = process.env.SWM_NEWSLETTER_INGRESS_TOKEN?.trim();
  return connection && token && /^[0-9a-f]{64}$/.test(token) ? { ...connection, token } : null;
}
