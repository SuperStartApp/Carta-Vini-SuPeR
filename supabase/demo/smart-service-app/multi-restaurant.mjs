import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { id, restaurants } from "../smart-glass-pricing/database.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP, "swm-phase2-browser-check/node_modules/playwright-core"));
const root = "http://127.0.0.1:3084";
const api = "http://127.0.0.1:55485";
const browser = await chromium.launch({ executablePath: process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const shots = "supabase/.temp/multi-restaurant";
const calls = () => fetch(api + "/demo-calls", { method: "DELETE" }).then(res => res.json());
const wait = locator => locator.waitFor({ state: "visible", timeout: 10000 });
const names = ["Osteria Dimostrativa SuPeR", "Enosteria dimostrativa del Gallo", "Locanda dimostrativa"];
const panel = (id, suffix = "") => `${root}/servizio?ristorante=${id}${suffix}`;
const heading = (page, name) => page.getByRole("heading", { name, exact: true });
const tabs = page => page.getByRole("navigation", { name: "Moduli operativi" });
const chooser = page => page.getByRole("navigation", { name: "Ristoranti autorizzati" });
const back = page => page.getByRole("link", { name: "Ristoranti", exact: true });
const noModulesCalls = list => assert.ok(!list.some(call => ["swm_service_modules","swm_service_list","swm_service_pairing_dishes"].includes(call)));

async function login(page, email) {
  await page.goto(root + "/servizio/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("Calici-Demo-82!");
  await page.getByRole("button", { name: "Accedi", exact: true }).click();
  await page.waitForURL(root + "/servizio");
}

try {
  const phone = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await phone.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  if (process.argv.includes("--baseline")) {
    await login(phone, "multiristorante@example.test");
    const card = chooser(phone).getByRole("link", { name: names[0] });
    const waiting = phone.waitForRequest(request => request.url().includes(restaurants[0]) && request.headers().rsc === "1");
    let release;
    await phone.route("**/servizio?**", async route => {
      if (route.request().url().includes(restaurants[0]) && route.request().headers().rsc === "1") {
        await new Promise(resolve => { release = resolve; });
      }
      await route.continue();
    });
    await card.tap();
    await waiting;
    assert.equal(await tabs(phone).count(), 0);
    release();
    await wait(tabs(phone));
    console.log("8.3 · tap su viewport mobile dipendente da RSC: pannello fermo finché la risposta RSC è trattenuta.");
  } else {
    await mkdir(shots, { recursive: true });
    await calls();
    await login(phone, "multiristorante@example.test");
    await wait(heading(phone, "I tuoi ristoranti"));
    assert.equal(await chooser(phone).getByRole("link").count(), 3);
    assert.equal(await tabs(phone).count(), 0);
    noModulesCalls(await calls());
    const header = phone.locator("main header");
    const [title, logout] = await Promise.all([header.getByRole("heading").boundingBox(), header.getByRole("button", { name: "Esci" }).boundingBox()]);
    assert.ok(title.y < logout.y + logout.height && logout.y < title.y + title.height);
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await phone.screenshot({path: join(shots,"selezione-mobile.png"), fullPage: true});

    let blockedRsc = 0;
    await phone.route("**/servizio?**", route => {
      const request = route.request();
      if (request.headers().rsc === "1" && new URL(request.url()).searchParams.has("ristorante")
        && !new URL(request.url()).searchParams.has("modulo")) {
        blockedRsc++;
        return route.abort();
      }
      return route.continue();
    });
    async function open(index) {
      const documentLoad = phone.waitForRequest(request => request.isNavigationRequest()
        && request.resourceType() === "document" && request.url() === panel(restaurants[index]));
      await chooser(phone).getByRole("link", { name: names[index], exact: true }).tap();
      await documentLoad;
      await wait(heading(phone, names[index]));
      assert.equal(await chooser(phone).count(), 0);
    }

    await open(0);
    assert.deepEqual(await tabs(phone).getByRole("link").allTextContents(), ["Vini","Calici","Menù","Drink","Abbinamenti"]);
    assert.equal(await tabs(phone).evaluate(el => getComputedStyle(el).scrollbarWidth), "none");
    await phone.screenshot({path: join(shots,"pannello-mobile.png")});
    const nav = await tabs(phone).boundingBox();
    assert.equal(await tabs(phone).evaluate(el => el.scrollWidth > el.clientWidth), true);
    const touch = await phone.context().newCDPSession(phone);
    const start = { x: nav.x + nav.width - 22, y: nav.y + 20 };
    await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[start]});
    for (let step = 1; step <= 7; step++) {
      await touch.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:start.x-step*27,y:start.y}]});
    }
    await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await phone.waitForFunction(() => document.querySelector(".service-tabs").scrollLeft > 0);

    await tabs(phone).getByRole("link", { name: "Calici", exact: true }).click();
    const price = phone.getByLabel("Prezzo al calice (€)", { exact: true }).first();
    await price.fill("17,25");
    await back(phone).tap();
    await wait(phone.getByRole("group", { name: "Conferma cambio ristorante" }));
    await phone.getByRole("button", { name: "Resta qui", exact: true }).tap();
    assert.equal(await price.inputValue(), "17,25");
    await back(phone).tap();
    await phone.getByRole("button", { name: "Scarta e torna ai ristoranti", exact: true }).tap();
    await wait(heading(phone, "I tuoi ristoranti"));
    await open(0);
    await tabs(phone).getByRole("link", { name: "Calici", exact: true }).click();
    assert.equal(await price.inputValue(), "6,5");
    await tabs(phone).getByRole("link", { name: "Abbinamenti", exact: true }).click();
    const dish = phone.locator("details").filter({ hasText: "Piatto Calice" });
    await dish.locator("summary").click();
    await dish.locator("select").selectOption("bottle");
    await back(phone).tap();
    await wait(phone.getByRole("group", { name: "Conferma cambio ristorante" }));
    await phone.getByRole("button", { name: "Resta qui", exact: true }).tap();
    assert.equal(await dish.locator("select").inputValue(), "bottle");
    await back(phone).tap();
    await phone.getByRole("button", { name: "Scarta e torna ai ristoranti", exact: true }).tap();
    await wait(heading(phone, "I tuoi ristoranti"));
    await open(1);
    assert.deepEqual(await tabs(phone).getByRole("link").allTextContents(), ["Calici"]);
    assert.ok(await phone.getByRole("button", { name: "Salva prezzo" }).count() > 0);
    assert.equal(await phone.getByRole("switch").count(), 0);
    assert.equal(await phone.getByText("Vino del servizio 210", { exact: true }).count(), 0);
    await back(phone).tap();
    await wait(heading(phone, "I tuoi ristoranti"));
    await open(2);
    assert.deepEqual(await tabs(phone).getByRole("link").allTextContents(), ["Calici"]);
    assert.equal(await phone.getByRole("button", { name: "Salva prezzo" }).count(), 0);
    assert.equal(await phone.getByRole("switch").count(), 1);
    await phone.goBack();
    await wait(heading(phone, "I tuoi ristoranti"));
    await open(0);
    assert.equal(await phone.getByText(/Prezzi non salvati/).count(), 0);
    await tabs(phone).getByRole("link", { name: "Abbinamenti", exact: true }).click();
    await dish.locator("summary").click();
    assert.equal(await dish.locator("select").inputValue(), "glass");
    await calls();
    await phone.goto(panel(id(64)));
    await wait(phone.getByRole("alert").filter({ hasText: "Accesso non autorizzato" }));
    assert.equal(await tabs(phone).count(), 0);
    noModulesCalls(await calls());
    assert.equal(blockedRsc, 0);

    const desktop = await browser.newPage({ viewport: { width: 1200, height: 850 } });
    await login(desktop, "multiristorante@example.test");
    await desktop.screenshot({path: join(shots,"selezione-desktop.png"), fullPage: true});
    await chooser(desktop).getByRole("link", { name: names[0] }).click();
    await wait(heading(desktop, names[0]));
    await tabs(desktop).getByRole("link", { name: "Vini", exact: true }).focus();
    for (let i=0; i<4; i++) await desktop.keyboard.press("Tab");
    assert.equal(await desktop.evaluate(() => document.activeElement?.textContent), "Abbinamenti");
    await back(desktop).click();
    await wait(heading(desktop, "I tuoi ristoranti"));

    const single = await browser.newPage();
    await login(single, "calici@example.test");
    await wait(heading(single, names[0]));
    assert.equal(await chooser(single).count(), 0);
    assert.equal(await back(single).count(), 0);
    await calls();
    await single.goto(panel(restaurants[1]));
    await wait(single.getByRole("alert").filter({ hasText: "Accesso non autorizzato" }));
    assert.equal(await tabs(single).count(), 0);
    noModulesCalls(await calls());
    console.log("Multi-Restaurant OK · tre navigazioni documentali da mobile, ritorno, touch e tastiera, bozze, permessi, isolamento e accesso singolo.");
  }
} finally {
  await browser.close();
}
