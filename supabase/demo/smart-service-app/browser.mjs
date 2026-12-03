import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import sharp from "sharp";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP, "swm-phase2-browser-check/node_modules/playwright-core"));
const root = process.env.SWM_DEMO_ROOT ?? "http://127.0.0.1:3083";
const api = process.env.SWM_DEMO_API ?? "http://127.0.0.1:55484";
assert.equal(new URL(root).hostname, "127.0.0.1");
assert.equal(new URL(api).hostname, "127.0.0.1");
const login = root + "/servizio/login";
const panel = root + "/servizio?modulo=glass";
const paths = ["/login", "/admin", "/r/osteria-dimostrativa",
  "/r/osteria-dimostrativa?sezione=menu", "/r/osteria-dimostrativa?sezione=cocktail",
  "/r/osteria-dimostrativa/speciali/degustazione"];
const calls = () => fetch(api + "/demo-calls", { method: "DELETE" }).then(res => res.json());
const visible = locator => locator.waitFor({ state: "visible", timeout: 15000 });
const browser = await chromium.launch({ executablePath: process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });

try {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const authPage = await page.goto(login);
  assert.match(authPage.headers()["cache-control"], /private.*no-store|no-store.*private/);
  assert.equal(await page.locator('link[rel="manifest"]').getAttribute("href"), "/servizio/manifest.webmanifest");
  assert.equal(await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"), "/servizio/icons/apple-touch-icon.png");
  const manifestResponse = await page.request.get(root + "/servizio/manifest.webmanifest");
  assert.match(manifestResponse.headers()["content-type"], /manifest\+json/);
  const manifest = await manifestResponse.json();
  assert.deepEqual([manifest.name, manifest.short_name, manifest.id, manifest.start_url, manifest.scope, manifest.display,
    manifest.theme_color], ["SuPeR Smart Service", "Smart Service", "/servizio", "/servizio", "/servizio", "standalone", "#801D3B"]);
  for (const [file, size] of [["icon-192",192],["icon-512",512],["icon-maskable-512",512],["apple-touch-icon",180]]) {
    const response = await page.request.get(root + "/servizio/icons/" + file + ".png");
    assert.equal(response.status(), 200);
    const { data, info } = await sharp(await response.body()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [size, size]);
    assert.deepEqual([...data.slice(0, 3)], [128, 29, 59]);
    if (file.includes("maskable")) {
      for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) {
        if (data[(y * size + x) * 3 + 1] > 45) assert.ok(Math.hypot(x - size / 2, y - size / 2) <= size * 0.4);
      }
    }
  }
  const install = page.getByRole("button", { name: "Installa l’app" });
  await install.click();
  await visible(page.getByText(/In Safari tocca Condividi/));
  await visible(page.getByText(/In Chrome apri il menu/));
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt");
    Object.defineProperty(event, "prompt", { value: () => { document.body.dataset.promptCalled = "true"; } });
    window.dispatchEvent(event);
  });
  await install.click();
  await page.waitForFunction(() => document.body.dataset.promptCalled === "true");
  const standalone = await browser.newPage();
  await standalone.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await standalone.goto(login);
  await visible(standalone.getByRole("button", { name: "Accedi", exact: true }));
  assert.equal(await standalone.getByRole("button", { name: "Installa l’app" }).count(), 0);
  await standalone.close();
  for (const path of paths) {
    assert.equal((await page.goto(root + path)).status(), 200);
    assert.equal(await page.locator('link[rel="manifest"],link[rel="apple-touch-icon"]').count(), 0);
  }
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);

  await page.goto(login);
  await page.getByLabel("Email", { exact: true }).fill("calici@example.test");
  await page.getByLabel("Password", { exact: true }).fill("Calici-Demo-82!");
  await page.getByRole("button", { name: "Accedi", exact: true }).click();
  await page.waitForURL(root + "/servizio");
  const panelResponse = await page.goto(panel);
  assert.match(panelResponse.headers()["cache-control"], /private.*no-store|no-store.*private/);
  const rsc = await page.request.get(panel, { headers: { RSC: "1" } });
  assert.match(rsc.headers()["content-type"], /text\/x-component/);
  assert.match(rsc.headers()["cache-control"], /private.*no-store|no-store.*private/);
  const row = page.locator("li").filter({ hasText: "Rosso della carta ordinaria" });
  const input = row.getByLabel("Prezzo al calice (€)", { exact: true });
  const save = row.getByRole("button", { name: "Salva prezzo" });
  await input.fill("8,25");
  await calls();
  await context.setOffline(true);
  await visible(page.getByText("Connessione assente. Riconnettiti per continuare."));
  assert.ok(await save.isDisabled());
  assert.ok(await row.getByRole("switch").isDisabled());
  assert.ok(!(await calls()).includes("swm_service_save_glass_price"));
  await context.setOffline(false);
  await page.getByText("Connessione assente. Riconnettiti per continuare.").waitFor({ state: "hidden" });
  assert.equal(await input.inputValue(), "8,25");

  let submissions = 0;
  const dropResponse = async route => {
    if (route.request().method() !== "POST") return route.continue();
    submissions++;
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    await route.abort("connectionreset");
  };
  await page.route(/\/servizio\?modulo=glass/, dropResponse);
  await save.click();
  await visible(page.getByText(/Esito del salvataggio incerto/));
  assert.ok(await save.isDisabled());
  await page.unroute(/\/servizio\?modulo=glass/, dropResponse);
  await page.getByRole("button", { name: "Verifica stato", exact: true }).click();
  await visible(row.getByText(/8,25.*Disponibile/));
  await visible(row.getByRole("button", { name: "Usa prezzo attuale" }));
  assert.equal(submissions, 1);
  assert.equal((await calls()).filter(call => call === "swm_service_save_glass_price").length, 1);
  await row.getByRole("button", { name: "Usa prezzo attuale" }).click();

  await input.fill("9,50");
  let versionChecks = 0;
  await page.route("**/servizio/versione", async route => {
    if (++versionChecks === 1) return route.fulfill({ json: { version: "next-release-test" } });
    return route.continue();
  });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await visible(page.getByText(/Aggiornamento disponibile/));
  assert.equal(await input.inputValue(), "9,50");
  assert.equal(versionChecks, 1);
  const reload = page.waitForNavigation();
  await row.getByRole("button", { name: "Annulla", exact: true }).click();
  await reload;
  await visible(input);
  assert.equal(await input.inputValue(), "8,25");
  assert.equal(await page.evaluate(() => caches.keys().then(keys => keys.length)), 0);

  await page.unroute("**/servizio/versione");
  await page.getByRole("link", { name: "Abbinamenti", exact: true }).click();
  const pairing = page.locator("details").filter({ hasText: "Piatto Calice" });
  await pairing.locator("summary").click();
  const mode = pairing.locator("select");
  await mode.selectOption("bottle");
  await page.route("**/servizio/versione", route => route.fulfill({ json: { version: "next-release-test" } }), { times: 1 });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await visible(page.getByText(/Aggiornamento disponibile/));
  assert.equal(await mode.inputValue(), "bottle");
  await context.setOffline(true);
  await visible(page.getByText(/Connessione assente/));
  assert.ok(await pairing.getByRole("button", { name: "Salva abbinamenti" }).isDisabled());
  await context.setOffline(false);
  await page.getByText(/Connessione assente/).waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Esci", exact: true }).click();
  await page.waitForURL(login);
  await page.goBack();
  await page.waitForURL(login);
  await visible(page.getByRole("button", { name: "Accedi", exact: true }));
  assert.equal(await input.count(), 0);
  console.log("Smart Service App OK · manifest, icone, scope, installazione simulata, connessione, esito incerto, deploy e logout");
} finally {
  await browser.close();
}
