# InLocale public cutover — gated candidate
Branch only. No public URL, canonical QR, image URL, rendering or database production setting changed.

Modes (server deployment env only):
- absent/off: original public and management paths, original newsletter database.
- preview: public reads from InLocale master using its publishable key; legacy admin/service/login redirect to InLocale; valid newsletter submissions return 503 without writing.
- live: public reads and newsletter use InLocale master exclusively. Legacy admin/session/service-account clients fail closed. GET/HEAD legacy routes redirect 303 without query; other methods return 410.
Master URL is pinned to the approved InLocale project. InLocale canonical login is https://inlocale.superstart.it/. No fallback to source in master modes.

Settings: SWM_INLOCALE_CUTOVER=preview (branch preview only), SWM_MASTER_SUPABASE_PUBLISHABLE_KEY (master modern publishable key), SWM_NEWSLETTER_INGRESS_TOKEN (dedicated random server-only ingress token, **live only**; never NEXT_PUBLIC; hash registered in the private master schema). Keep legacy SWM_SUPABASE_ADMIN_KEY and NEXT_PUBLIC_SUPABASE_* untouched for rollback/off. In production use live only following verified consent transfer and source write freeze. Do not copy secret values into Git.

Required pre-publish: independently verified recovery for affected data, compare all five public menu and special payloads, visual desktop/mobile and remote images, test all legacy routes and QR URLs, confirm the official InLocale production deployment has the accepted integration, newsletter consent/expiry/revocation migration and rate-limit check, freeze old write paths including cached clients, capture both currently live deployment IDs, coordinate the two releases. No disabling source public reads. Rollback restores previous deployments and reconciles writes made after cutover, never discards new consents. Protect preview; no real newsletter submissions in preview. The public client uses only the publishable key, with a separate random token usable exclusively for write-only newsletter ingress. The master stores only the token hash. No service-role key from InLocale is used in this project.

