import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { restaurants, slugs, privacy, consentVersion } from "./database.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP, "swm-phase2-browser-check/node_modules/playwright-core"));
const browser = await chromium.launch({ executablePath: process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const root = "http://127.0.0.1:3081";
const api = "http://127.0.0.1:55481";
const paths = slugs.map(slug => `${root}/r/${slug}`);
const screenshotDir = "supabase/.temp/newsletter";
const calls = async () => (await fetch(api + "/demo-calls", { method: "DELETE" })).json();
const wait = locator => locator.waitFor({ state: "visible" });
const studio = root + "/admin/newsletter";
const csv = restaurant => `${studio}/export?restaurant=${restaurant}`;

const submission = (slug, email, rest = {}) => fetch(root + "/api/newsletter", {
  method: "POST",
  body: new URLSearchParams({ slug, email, language: "it", consent: "on", version: consentVersion, privacy_url: privacy, ...rest }),
});

try {
  await mkdir(screenshotDir, { recursive: true });
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  phone.on("pageerror", error => errors.push(error.message));
  await calls();
  assert.equal((await phone.goto(paths[0])).status(), 200);
  const newsletter = phone.locator(".boutique-newsletter");
  await wait(newsletter.getByRole("heading", { name: "Restiamo in contatto" }));
  await wait(newsletter.getByText("Novità, eventi e degustazioni del ristorante", { exact: true }));
  assert.equal(await newsletter.getByRole("textbox", { name: "Il tuo indirizzo email" }).getAttribute("placeholder"), "Il tuo indirizzo email");
  assert.equal(await newsletter.getByRole("link").count(), 1);
  assert.equal(await newsletter.getByRole("link", { name: "Informativa privacy" }).getAttribute("href"), privacy);
  assert.equal(await newsletter.getByRole("button", { name: "Iscriviti", exact: true }).count(), 1);
  assert.deepEqual(await newsletter.evaluate(node => {
    const style = getComputedStyle(node);
    return [style.borderTopWidth, style.backgroundColor, style.textAlign];
  }), ["0px", "rgba(0, 0, 0, 0)", "center"]);
  assert.deepEqual(await calls(), ["/rest/v1/rpc/swm_public_menu"]);
  assert.equal(await newsletter.evaluate(node => node.nextElementSibling.className), "boutique-instagram");
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await newsletter.screenshot({ path: screenshotDir + "/smartphone.png", style: "nextjs-portal { display: none !important }" });

  const consent = newsletter.getByRole("checkbox");
  assert.equal(await consent.isChecked(), false);
  await newsletter.getByRole("textbox").fill("telefono@example.test");
  await newsletter.getByRole("button").click();
  assert.equal(await consent.evaluate(node => node.validity.valueMissing), true);
  assert.deepEqual(await calls(), []);
  await consent.check();
  await newsletter.getByRole("button").click();
  await wait(newsletter.getByText("Abbiamo ricevuto la tua richiesta."));
  assert.equal(await consent.isChecked(), false);
  await phone.getByRole("button", { name: "EN", exact: true }).click();
  await wait(newsletter.getByRole("heading", { name: "Let's stay in touch" }));
  assert.equal(await newsletter.getByRole("textbox", { name: "Your email address" }).getAttribute("placeholder"), "Your email address");
  await wait(newsletter.getByRole("link", { name: "Privacy notice" }));
  await newsletter.getByRole("textbox").fill("telefono@example.test");
  await consent.check();
  await newsletter.getByRole("button").click();
  await wait(newsletter.getByText("We received your request."));

  await calls();
  await phone.goto(paths[0]);
  await wait(newsletter);
  assert.deepEqual(await calls(), ["/rest/v1/rpc/swm_public_menu"]);
  await phone.getByRole("button", { name: "Menù Speciali", exact: true }).click();
  await wait(phone.getByText("Degustazione enogastronomica", { exact: true }).first());
  assert.deepEqual(await calls(), ["/rest/v1/rpc/swm_public_special_menus"]);
  await phone.goto(paths[0] + "/speciali/degustazione");
  await wait(newsletter);
  assert.deepEqual(await calls(), ["/rest/v1/rpc/swm_public_special_menus"]);

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  desktop.on("pageerror", error => errors.push(error.message));
  await desktop.goto(paths[1]);
  const desktopFields = desktop.locator(".boutique-newsletter-fields");
  const emailBox = await desktopFields.getByRole("textbox").boundingBox();
  const buttonBox = await desktopFields.getByRole("button").boundingBox();
  assert.ok(emailBox && buttonBox && emailBox.y === buttonBox.y && emailBox.x < buttonBox.x);
  await desktop.locator(".boutique-newsletter").screenshot({ path: screenshotDir + "/desktop.png", style: "nextjs-portal { display: none !important }" });
  await desktop.goto(paths[2]);
  assert.equal(await desktop.locator(".boutique-newsletter").count(), 0);
  assert.equal((await desktop.request.get(csv(restaurants[0]))).status(), 403);
  assert.equal((await desktop.goto(studio)).url(), root + "/login");
  await desktop.getByLabel("Email").fill("studio@example.test");
  await desktop.getByLabel("Password").fill("Newsletter-Demo!");
  await desktop.getByRole("button", { name: "Accedi" }).click();
  await wait(desktop.getByRole("link", { name: "Newsletter Studio" }));
  await desktop.getByRole("link", { name: "Newsletter Studio" }).click();
  await wait(desktop.getByRole("heading", { name: "Newsletter Studio" }));
  assert.equal(await desktop.locator("tbody tr").count(), 25);
  await desktop.getByRole("link", { name: "Successiva" }).click();
  await wait(desktop.getByText("Pagina 2 di 2"));
  assert.ok(await desktop.locator("tbody tr").count() < 25);
  await desktop.getByRole("link", { name: "Azzera filtri" }).click();
  await desktop.getByLabel("Ristorante").selectOption(restaurants[0]);
  await desktop.getByLabel("Email", { exact: true }).fill("condivisa");
  await desktop.getByLabel("Lingua").selectOption("it");
  await desktop.getByLabel("Stato").selectOption("active");
  await desktop.getByLabel("Consenso dal (UTC)").fill("2020-01-01");
  await desktop.getByLabel("Consenso al (UTC)").fill("2099-12-31");
  await desktop.getByRole("button", { name: "Applica filtri" }).click();
  await wait(desktop.getByText("1 iscrizione", { exact: true }));
  assert.equal(await desktop.locator("tbody tr").count(), 1);
  const download = await desktop.request.get(csv(restaurants[0]));
  assert.equal(download.status(), 200);
  assert.match(download.headers()["content-type"], /^text\/csv/);
  const content = await download.text();
  assert.ok(content.startsWith("Email\r\n"));
  await writeFile(screenshotDir + "/contatti-demo.csv", content);
  assert.ok(content.includes("condivisa@example.test"));
  assert.ok(!content.includes("revocata@example.test"));
  assert.equal((await desktop.request.get(studio + "/export")).status(), 400);

  await desktop.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      write: async ([item]) => { window.demoClipboard = await (await item.getType("text/plain")).text(); },
    } });
  });
  await desktop.reload();
  await desktop.getByRole("button", { name: "Copia indirizzi email" }).click();
  await wait(desktop.getByText("Indirizzi copiati."));
  assert.ok((await desktop.evaluate(() => window.demoClipboard)).includes("condivisa@example.test"));

  desktop.once("dialog", dialog => dialog.accept());
  await desktop.getByRole("button", { name: "Revoca consenso" }).click();
  await wait(desktop.getByText("0 iscrizioni", { exact: true }));
  assert.ok(!(await (await desktop.request.get(csv(restaurants[0]))).text()).includes("condivisa@example.test"));
  assert.ok((await (await desktop.request.get(csv(restaurants[1]))).text()).includes("condivisa@example.test"));
  assert.equal((await submission(slugs[0], "condivisa@example.test")).status, 204);
  assert.ok(!(await (await desktop.request.get(csv(restaurants[0]))).text()).includes("condivisa@example.test"));

  await desktop.goto(root + "/admin/ristoranti/" + restaurants[2] + "?tab=impostazioni");
  const enabled = desktop.getByRole("checkbox", { name: "Raccogli iscrizioni alla newsletter" });
  await enabled.check();
  await desktop.getByLabel("URL HTTPS dell’informativa privacy").fill(privacy);
  await desktop.getByLabel("Email per le disiscrizioni").fill("privacy@example.test");
  await desktop.getByRole("button", { name: "Salva impostazioni" }).click();
  await wait(desktop.getByText("Impostazioni salvate."));
  await phone.goto(paths[2]);
  await wait(newsletter);
  await enabled.uncheck();
  await desktop.getByRole("button", { name: "Salva impostazioni" }).click();
  await wait(desktop.getByText("Impostazioni salvate."));
  await phone.reload();
  assert.equal(await newsletter.count(), 0);
  assert.equal((await submission(slugs[2], "disabled@example.test")).status, 409);

  assert.equal((await submission(slugs[1], "invalid")).status, 400);
  assert.equal((await submission(slugs[1], "no-consent@example.test", { consent: "" })).status, 400);
  assert.equal((await submission(slugs[1], "bot@example.test", { website: "spam" })).status, 204);
  const parallel = await Promise.all(Array.from({ length: 10 }, (_, n) =>
    submission(slugs[1], `browser-rate-${n}@example.test`)));
  assert.equal(parallel.filter(response => response.status === 204).length, 8);
  assert.equal(parallel.filter(response => response.status === 429).length, 2);
  assert.deepEqual(errors, []);
  console.log("Collaudo Chrome superato su smartphone, desktop, carta, Menù Speciali, impostazioni, gestionale e API.");
} finally {
  await browser.close();
}
