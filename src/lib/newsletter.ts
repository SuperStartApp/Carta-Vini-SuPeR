export const newsletterConsentVersion = "2026-12-01-v1";

export type NewsletterSettings = { privacy_url: string };

export function newsletterEmail(value: string) {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && email.split("@")[0].length <= 64
    && /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(email) ? email : null;
}

export function newsletterPrivacyUrl(value: string) {
  if (value.length > 1500 || !/^https:\/\/[^\s]+$/.test(value) || value.includes("\\")) return null;
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url.href.length <= 1500 ? url.href : null;
  } catch {
    return null;
  }
}
