// Explicit server-side migration state. Never silently fall back after selecting the master.
export const masterUrl = "https://raaiynjgyrifwizzlaqn.supabase.co";
export const inLocaleUrl = "https://inlocale.superstart.it/";
export type CutoverMode = "off" | "preview" | "live";
export function cutoverMode(): CutoverMode {
  const mode = process.env.SWM_INLOCALE_CUTOVER?.trim() || "off";
  if (mode === "off" || mode === "preview" || mode === "live") return mode;
  throw new Error("Invalid SWM_INLOCALE_CUTOVER configuration");
}
export function legacyEnabled() { return cutoverMode() === "off"; }
export function masterPublicConfig() {
  const key = process.env.SWM_MASTER_SUPABASE_PUBLISHABLE_KEY?.trim();
  return key && key.startsWith("sb_publishable_") ? { url: masterUrl, key } : null;
}

