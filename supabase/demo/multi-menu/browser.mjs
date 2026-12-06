import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ExcelJS from "exceljs";
import { accounts, password, slugs } from "../smart-glass-pricing/database.mjs";
import { breakfast, brunch, closed, multi, single } from "./database.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP, "swm-phase2-browser-check/node_modules/playwright-core"));
const pdfTools = resolve(process.env.SWM_DEMO_PDF_TOOLS || "supabase/.temp/fase-6-1/node_modules");
const { DOMMatrix, ImageData, Path2D } = await import(pathToFileURL(join(pdfTools, "@napi-rs/canvas/index.js")).href);
Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
const { getDocument } = await import(pathToFileURL(join(pdfTools, "pdfjs-dist/legacy/build/pdf.mjs")).href);
const app = process.env.SWM_DEMO_ROOT ?? "http://127.0.0.1:3084";
const api = process.env.SWM_DEMO_API ?? "http://127.0.0.1:55484";
assert.match(app, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(api, /^http:\/\/127\.0\.0\.1:\d+$/);
const browser = await chromium.launch({ executablePath: process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const screenshots = "supabase/.temp/multi-menu";
await mkdir(screenshots, { recursive: true });
const publicPage = await browser.newPage({ viewport: { width: 375, height: 812 } });
const wait = locator => locator.waitFor({ state: "visible", timeout: 20000 });
const heading = (page, name) => wait(page.getByRole("heading", { name, exact: true }));
const restaurantPath = id => app + "/admin/ristoranti/" + id;
const card = app + "/r/" + slugs[0];
const callsPath = api + "/demo-calls?scope=anon";
const post = (page, endpoint, pairs) => page.request.post(app + endpoint, {
  data: new URLSearchParams(pairs).toString(), headers: { "Content-Type": "application/x-www-form-urlencoded" },
});
const login = async (page, account, admin = false) => {
  await page.goto(app + (admin ? "/login" : "/servizio/login"));
  await page.getByLabel("Email", { exact: true }).fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Accedi", exact: true }).click();
  await page.waitForURL(app + (admin ? "/admin" : "/servizio"));
};
async function readPdf(response) {
  assert.equal(response.status(), 200, response.ok() ? "" : await response.text());
  const task = getDocument({ data: new Uint8Array(await response.body()), useSystemFonts: true });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      pages.push((await page.getTextContent()).items.map(item => item.str ?? "").join(" "));
    }
    return { text: pages.join(" "), pages };
  } finally { await task.destroy(); }
}

try {
  await fetch(callsPath, { method: "DELETE" });
  await publicPage.goto(card + "?sezione=" + breakfast + "&lingua=en");
  await heading(publicPage, "Breakfast");
  await wait(publicPage.getByText("Breakfast at our table", { exact: true }));
  await heading(publicPage, "House cappuccino");
  assert.equal(await publicPage.getByRole("link", { name: "Trial menu", exact: true }).count(), 0);
  assert.ok(await publicPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await publicPage.screenshot({ path: screenshots + "/pubblico-breakfast-mobile.png" });
  await publicPage.getByRole("searchbox", { name: "Search dishes" }).fill("cappuccino");
  await publicPage.locator(".dish-pairings button").filter({ hasText: "Rosso della carta ordinaria" }).click();
  await publicPage.getByRole("button", { name: "Back to the dish" }).click();
  await heading(publicPage, "Breakfast");
  assert.equal(await publicPage.getByRole("searchbox", { name: "Search dishes" }).inputValue(), "cappuccino");
  await publicPage.getByRole("link", { name: "Brunch", exact: true }).click();
  await heading(publicPage, "Brunch orange juice");
  await wait(publicPage.getByText("Il nostro fine settimana", { exact: true }));
  assert.equal(await publicPage.getByRole("searchbox", { name: "Search dishes" }).inputValue(), "");
  await publicPage.getByRole("searchbox", { name: "Search dishes" }).fill("cappuccino");
  await wait(publicPage.getByText("No dishes match your search.", { exact: true }));
  assert.deepEqual(await (await fetch(callsPath)).json(), ["swm_public_menu"]);
  const specialRequest = publicPage.waitForResponse(response => response.url().includes("/speciali"));
  await publicPage.getByRole("button", { name: /special menus/i }).click();
  await specialRequest;
  assert.deepEqual(await (await fetch(callsPath)).json(), ["swm_public_menu","swm_public_special_menus"]);
  await publicPage.goto(card + "?sezione=menu");
  await heading(publicPage, "Menù");
  await publicPage.goto(app + "/r/" + slugs[1] + "?sezione=menu");
  await heading(publicPage, "Tagliatelle della casa");
  await publicPage.goto(app + "/r/" + slugs[2]);
  assert.equal(await publicPage.getByRole("link", { name: "Menù", exact: true }).count(), 0);

  const admin = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  await login(admin, accounts[0], true);
  await admin.goto(restaurantPath(single) + "?tab=menu");
  assert.equal(await admin.getByLabel("Menù", { exact: true }).count(), 0);
  await wait(admin.getByRole("button", { name: "Tagliatelle della casa", exact: true }));
  await admin.goto(restaurantPath(multi) + "?tab=menu");
  await admin.getByLabel("Menù", { exact: true }).selectOption(breakfast);
  await wait(admin.getByRole("button", { name: "Cappuccino della casa", exact: true }));
  await wait(admin.getByText("Pagina 1 di 2", { exact: true }));
  await admin.screenshot({ path: screenshots + "/gestionale-breakfast.png" });
  await admin.getByRole("button", { name: "Cappuccino della casa", exact: true }).click();
  await admin.getByLabel("Nome italiano", { exact: true }).fill("Cappuccino aggiornato");
  admin.once("dialog", dialog => dialog.dismiss());
  await admin.getByRole("button", { name: "Torna all’elenco", exact: true }).click();
  await heading(admin, "Cappuccino della casa");
  await admin.getByRole("button", { name: "Salva modifiche", exact: true }).click();
  await wait(admin.getByText("Piatto salvato.", { exact: true }));
  await admin.getByRole("button", { name: "Torna all’elenco", exact: true }).click();
  await wait(admin.getByRole("button", { name: "Cappuccino aggiornato", exact: true }));
  await admin.getByText("Gestisci i menù", { exact: true }).click();
  await admin.getByText("Nuovo menù", { exact: true }).click();
  const newMenu = admin.locator('details:has(> summary:text-is("Nuovo menù"))');
  await newMenu.getByLabel("Nome italiano").fill("Merenda di collaudo");
  await newMenu.getByLabel("Nome inglese").fill("Afternoon snacks");
  await newMenu.getByRole("button", { name: "Crea menù" }).click();
  await wait(admin.getByText("Menù salvato.", { exact: true }));
  const createdOption = admin.locator('select[aria-label="Menù"] option').filter({ hasText: "Merenda di collaudo" });
  await createdOption.waitFor({ state: "attached" });
  const createdId = await createdOption.getAttribute("value");
  const createdForm = admin.locator('details:has(> summary:text-is("Merenda di collaudo"))');
  await createdForm.locator("summary").click();
  await createdForm.getByLabel("Posizione", { exact: true }).fill("15");
  await createdForm.getByRole("checkbox", { name: "Attivo", exact: true }).uncheck();
  await createdForm.getByRole("button", { name: "Salva menù", exact: true }).click();
  await admin.locator('select[aria-label="Menù"] option').filter({ hasText: "Merenda di collaudo · Inattivo" }).waitFor({ state: "attached" });
  await admin.getByLabel("Menù", { exact: true }).selectOption(createdId);
  await admin.getByText("Categorie del menù", { exact: true }).click();
  const categoryForm = admin.locator('details:has(> summary:text-is("Categorie del menù")) form');
  await categoryForm.getByLabel("Nome italiano", { exact: true }).fill("Bevande");
  await categoryForm.getByRole("button", { name: "Aggiungi categoria", exact: true }).click();
  await wait(admin.getByText("Categoria salvata.", { exact: true }));
  await admin.getByRole("button", { name: "Nuovo piatto", exact: true }).click();
  await admin.getByLabel("Nome italiano", { exact: true }).fill("Tè del pomeriggio");
  await admin.getByLabel("Prezzo (€)", { exact: true }).fill("4");
  await admin.getByRole("button", { name: "Salva piatto", exact: true }).click();
  await heading(admin, "Tè del pomeriggio");
  await publicPage.goto(card + "?sezione=" + createdId);
  assert.equal(await publicPage.getByRole("link", { name: "Merenda di collaudo", exact: true }).count(), 0);

  const print = (ids, extra = []) => post(admin, "/admin/print", [
    ["restaurant",multi], ["section","menu"], ["language","en"], ["pairings","on"], ["separate_pages","on"],
    ...ids.map(id => ["ordinary_menu",id]), ...extra,
  ]);
  const pdf = await readPdf(await print([brunch, breakfast], [[`title_menu_${brunch}`,"Sunday Brunch"]]));
  assert.match(pdf.text, /Breakfast at our table/);
  assert.match(pdf.text, /House cappuccino/);
  assert.match(pdf.text, /Rosso della carta ordinaria/);
  assert.match(pdf.text, /Allergens 7/);
  assert.match(pdf.text, /Sunday Brunch/);
  assert.match(pdf.text, /Brunch orange juice/);
  assert.ok(pdf.text.indexOf("House cappuccino") < pdf.text.indexOf("Brunch orange juice"));
  assert.match(pdf.pages.at(-1), /Brunch orange juice/);
  assert.doesNotMatch(pdf.text, /Hidden tea|House tagliatelle/);
  assert.equal((await print([closed])).status(), 422);
  assert.match((await readPdf(await print([closed], [["draft","on"]]))).text, /Draft.*Hidden tea/s);
  await admin.goto(restaurantPath(multi) + "?tab=print");
  await admin.getByRole("checkbox", { name: "Menù", exact: true }).check();
  await wait(admin.getByRole("checkbox", { name: "Breakfast", exact: true }));
  await admin.getByRole("checkbox", { name: "Stampa come bozza", exact: true }).check();
  await wait(admin.getByRole("checkbox", { name: /Menù di prova/ }));

  const exportResult = await post(admin, "/admin/export", [
    ["restaurant",multi], ["status","all"], ["area","menu"], ["area","pairs"], ["ordinary_menu",breakfast],
  ]);
  assert.equal(exportResult.status(), 200, exportResult.ok() ? "" : await exportResult.text());
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await exportResult.body());
  const exportedMenu = book.getWorksheet("Menù");
  assert.equal(exportedMenu.rowCount, 29);
  assert.deepEqual(exportedMenu.getRow(1).values.slice(7,9), ["Menù","ID menù"]);
  assert.deepEqual(exportedMenu.getRow(2).values.slice(7,9), ["Breakfast",breakfast]);
  assert.deepEqual(book.getWorksheet("Abbinamenti gastronomici").getRow(2).values.slice(-2), ["Breakfast",breakfast]);

  const service = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await login(service, accounts[5]);
  await heading(service, "I tuoi ristoranti");
  await service.getByRole("link", { name: /Osteria Dimostrativa/ }).click();
  await service.getByRole("link", { name: "Menù", exact: true }).click();
  const choose = async id => {
    await service.getByLabel("Menù", { exact: true }).selectOption(id);
    await service.getByRole("button", { name: "Seleziona menù", exact: true }).click();
  };
  await choose(breakfast);
  await wait(service.getByText("Cappuccino aggiornato", { exact: true }));
  await wait(service.getByText("Pagina 1 di 2", { exact: true }));
  await service.getByRole("link", { name: "Successiva" }).click();
  await wait(service.getByText("Pagina 2 di 2", { exact: true }));
  assert.equal(await service.getByLabel("Menù", { exact: true }).inputValue(), breakfast);
  await service.getByRole("link", { name: "Abbinamenti", exact: true }).click();
  await choose(breakfast);
  await service.getByText("Cappuccino aggiornato", { exact: true }).click();
  await service.getByRole("button", { name: "Rimuovi vino 1" }).click();
  service.once("dialog", dialog => dialog.dismiss());
  await choose(brunch);
  await wait(service.getByRole("button", { name: "Salva abbinamenti" }));
  assert.ok(new URL(service.url()).searchParams.get("menu") === breakfast);
  service.once("dialog", dialog => dialog.accept());
  await service.getByRole("button", { name: "Seleziona menù", exact: true }).click();
  await wait(service.getByText("Spremuta del Brunch", { exact: true }));
  await service.screenshot({ path: screenshots + "/smart-service-brunch-mobile.png" });
  await service.getByRole("link", { name: "Ristoranti", exact: true }).click();
  await heading(service, "I tuoi ristoranti");
  await service.getByRole("link", { name: /Enosteria dimostrativa/ }).click();
  await service.getByRole("link", { name: "Menù", exact: true }).click();
  await wait(service.getByText("Tagliatelle della casa", { exact: true }));
  assert.equal(await service.getByLabel("Menù", { exact: true }).count(), 0);
  console.log("Multi Menu browser OK · pubblico IT/EN con una RPC, bozza e salvaguardia delle modifiche, Smart Service multiristorante, PDF e XLSX");
} finally {
  await browser.close();
}
