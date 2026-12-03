import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ExcelJS from "exceljs";
import { accounts, password, restaurants, slugs } from "./database.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP, "swm-phase2-browser-check/node_modules/playwright-core"));
const pdfTools = resolve(process.env.SWM_DEMO_PDF_TOOLS || "supabase/.temp/fase-6-1/node_modules");
await import(pathToFileURL(join(pdfTools, "@napi-rs/canvas/index.js")).href).then(({ DOMMatrix, ImageData, Path2D }) => {
  Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
});
const { getDocument } = await import(pathToFileURL(join(pdfTools, "pdfjs-dist/legacy/build/pdf.mjs")).href);
const browser = await chromium.launch({ executablePath: process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true });
const root = process.env.SWM_DEMO_ROOT ?? "http://127.0.0.1:3082";
const api = process.env.SWM_DEMO_API ?? "http://127.0.0.1:55482";
const card = `${root}/r/${slugs[0]}`;
const restaurantPath = `${root}/admin/ristoranti/${restaurants[0]}`;
const service = `${root}/servizio?modulo=glass`;
const original = "Rosso della carta ordinaria";
const wait = locator => locator.waitFor({ state: "visible", timeout: 20000 });
const resetCalls = async (anonymous = false) => (await fetch(api + "/demo-calls" + (anonymous ? "?scope=anon" : ""), {
  method: "DELETE",
})).json();
const login = async (page, index, admin = false) => {
  await page.goto(root + (admin ? "/login" : "/servizio/login"));
  await page.getByLabel("Email", { exact: true }).fill(accounts[index].email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Accedi", exact: true }).click();
  await page.waitForURL(root + (admin ? "/admin" : "/servizio"));
};
const row = (page, wine = original) => page.locator("li").filter({ has: page.getByText(wine, { exact: true }) });
const draftPrice = (page, wine = original) => row(page, wine).getByLabel("Prezzo al calice (€)", { exact: true });
const savePrice = (page, wine = original) => row(page, wine).getByRole("button", { name: "Salva prezzo", exact: true });
const save = async (page, input, wine = original) => {
  await draftPrice(page, wine).fill(input);
  await savePrice(page, wine).click();
  await wait(page.getByText("Prezzo al calice aggiornato.", { exact: true }));
  await page.waitForFunction(() => !document.body.innerText.includes("Aggiornamento elenco in corso"));
};
const formRequest = (page, endpoint, pairs) => page.request.post(root + endpoint, {
  data: new URLSearchParams(pairs).toString(),
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
});
const print = (page, id = restaurants[0]) => formRequest(page, "/admin/print", [
  ["restaurant",id], ["language","it"], ["section","glass"], ["section","menu"], ["pairings","on"],
]);
const exportBook = async page => {
  const response = await formRequest(page, "/admin/export", [
    ["restaurant",restaurants[0]], ["status","all"], ["area","glass"], ["area","pairs"],
  ]);
  assert.equal(response.status(), 200, response.ok() ? "" : await response.text());
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await response.body());
  return workbook;
};
const pdfText = async response => {
  assert.equal(response.status(), 200, response.ok() ? "" : await response.text());
  const task = getDocument({ data: new Uint8Array(await response.body()), useSystemFonts: true });
  try {
    const pdf = await task.promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) pages.push((await (await pdf.getPage(i)).getTextContent()).items.map(item => item.str).join(" "));
    return pages.join(" ");
  } finally { await task.destroy(); }
};

try {
  const phone = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const publicPage = await browser.newPage();
  const admin = await browser.newPage();
  const gate = await browser.newPage();
  await login(phone, 1);
  await phone.goto(service);
  await wait(draftPrice(phone));
  assert.ok(await savePrice(phone).isDisabled());
  await draftPrice(phone).fill("6,50");
  assert.ok(await savePrice(phone).isDisabled());
  await resetCalls();
  await draftPrice(phone).fill("8,25");
  await wait(phone.getByText(/Prezzi non salvati: 1/));
  assert.ok(!(await resetCalls()).includes("swm_service_save_glass_price"));
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);

  await phone.getByRole("link", { name: "Successiva" }).click();
  await wait(phone.getByText("Pagina 2 di 2"));
  await wait(phone.getByText(/Prezzi non salvati: 1/));
  await phone.getByRole("link", { name: "Precedente" }).click();
  await wait(draftPrice(phone));
  assert.equal(await draftPrice(phone).inputValue(), "8,25");
  await phone.locator('select[name="stato"]').selectOption("no_price");
  await phone.getByLabel("Cerca", { exact: true }).fill("Tenuta Alba");
  await phone.getByRole("button", { name: "Applica filtri" }).click();
  await phone.waitForURL(/stato=no_price/);
  await wait(phone.getByText(/Prezzi non salvati: 1/));
  await wait(phone.getByText("Vino del servizio 210", { exact: true }));
  await phone.getByRole("link", { name: "Vini", exact: true }).click();
  await phone.waitForURL(/modulo=wines/);
  await phone.getByRole("link", { name: "Calici", exact: true }).click();
  await wait(draftPrice(phone));
  assert.equal(await draftPrice(phone).inputValue(), "8,25");
  await savePrice(phone).click();
  await wait(phone.getByText("Prezzo al calice aggiornato.", { exact: true }));
  await wait(row(phone).getByText(/8,25.*Disponibile/));

  const glassTab = publicPage.getByRole("button", { name: "Vini al calice", exact: true });
  await resetCalls();
  await publicPage.goto(card);
  await wait(glassTab);
  await glassTab.click();
  await wait(publicPage.getByText(/8,25/).filter({ visible: true }).first());
  assert.deepEqual(await resetCalls(true), ["swm_public_menu"]);
  await login(admin, 0, true);
  const published = await pdfText(await print(admin));
  assert.match(published, /8,25/);
  assert.match(published, /Piatto Calice/);
  let book = await exportBook(admin);
  assert.ok(JSON.stringify(book.getWorksheet("Vini al calice").getSheetValues()).includes("8.25"));
  const pairSheet = workbook => workbook.getWorksheet("Abbinamenti gastronomici").getSheetValues();
  assert.ok(JSON.stringify(pairSheet(book)).includes("8.25"));
  assert.ok(JSON.stringify(pairSheet(book)).includes("Piatto Bottiglia"));

  await admin.goto(restaurantPath);
  const adminPrice = row(admin).locator('input[name="glass_price"]');
  const adminSave = row(admin).getByRole("button", { name: "Salva", exact: true });
  await wait(adminPrice);
  await save(phone, "");
  await adminPrice.fill("11.50");
  await adminSave.click();
  await wait(admin.getByText(/La referenza è cambiata o è stata rimossa/));
  await publicPage.reload();
  assert.equal(await glassTab.count(), 0);
  book = await exportBook(admin);
  assert.match(JSON.stringify(pairSheet(book)), /Mescita non disponibile/);
  assert.match(JSON.stringify(pairSheet(book)), /Solo bottiglia/);
  await save(phone, "9,40");
  await publicPage.reload();
  await wait(glassTab);
  await row(phone).getByRole("switch").click();
  await wait(phone.getByText("Disponibilità aggiornata.", { exact: true }));
  await save(phone, "10,35");
  await publicPage.reload();
  assert.equal(await glassTab.count(), 0);
  await row(phone).getByRole("switch").click();
  await wait(phone.getByText("Disponibilità aggiornata.", { exact: true }));
  await publicPage.reload();
  await wait(glassTab);

  await save(phone, "13,40", "Vino del servizio 211");
  await save(phone, "14,45", "Vino del servizio 212");
  await admin.goto(restaurantPath + "?tab=impostazioni");
  await admin.getByLabel("Pubblica il ristorante", { exact: true }).uncheck();
  await admin.getByRole("button", { name: "Salva impostazioni", exact: true }).click();
  await wait(admin.getByText("Bozza", { exact: true }));
  const draft = await pdfText(await print(admin));
  assert.match(draft, /10,35/);
  assert.match(draft, /Bozza/i);
  assert.doesNotMatch(draft, /13,40|14,45|Vino del servizio 211|Vino del servizio 212/);
  await admin.getByLabel("Pubblica il ristorante", { exact: true }).check();
  await admin.getByRole("button", { name: "Salva impostazioni", exact: true }).click();
  await wait(admin.getByText("Pubblicato", { exact: true }));
  await admin.locator('input[name="show_glass_section"]').uncheck();
  await admin.getByRole("button", { name: "Salva impostazioni", exact: true }).click();
  await wait(admin.getByText("Impostazioni salvate.", { exact: true }));
  await publicPage.reload();
  assert.equal(await glassTab.count(), 0);
  await admin.locator('input[name="show_glass_section"]').check();
  await admin.getByRole("button", { name: "Salva impostazioni", exact: true }).click();
  await wait(admin.getByText("Impostazioni salvate.", { exact: true }));
  await admin.goto(restaurantPath + "?tab=service");
  await wait(admin.getByLabel("Modifica prezzi al calice", { exact: true }));
  assert.ok(await admin.getByText(/Prezzo al calice ·/).count() > 0);
  await draftPrice(phone).fill("12,60");
  await admin.getByLabel("Modifica prezzi al calice", { exact: true }).uncheck();
  await admin.getByRole("button", { name: "Salva autorizzazioni", exact: true }).click();
  await wait(admin.getByText("Autorizzazioni salvate."));
  await savePrice(phone).click();
  await wait(phone.getByText("Accesso o autorizzazione revocati."));
  await phone.waitForFunction(() => !document.querySelector('input[inputmode="decimal"]'));
  await admin.getByLabel("Modifica prezzi al calice", { exact: true }).check();
  await admin.getByRole("button", { name: "Salva autorizzazioni", exact: true }).click();
  await wait(admin.getByText("Autorizzazioni salvate."));

  for (const [index, edit, toggle] of [[2,true,false],[3,false,true],[4,false,false]]) {
    const page = await browser.newPage();
    await login(page, index);
    await page.goto(service);
    assert.equal(await page.getByLabel("Prezzo al calice (€)", { exact: true }).count() > 0, edit);
    assert.equal(await page.getByRole("switch").count() > 0, toggle);
    assert.equal(await page.locator('option[value="no_price"]').count(), Number(edit));
    if (toggle && !edit) {
      assert.equal(await page.getByText("Vino del servizio 210", { exact: true }).count(), 0);
      assert.equal(await page.getByText(/senza prezzo/i).count(), 0);
      await page.goto(service + "&stato=no_price");
      assert.equal(await page.getByRole("switch").count(), 0);
    }
    await page.close();
  }
  assert.equal((await print(gate)).status(), 403);
  assert.equal((await gate.request.get(root + "/admin/newsletter/export?restaurant=" + restaurants[0])).status(), 403);
  await publicPage.reload();
  await wait(publicPage.getByText("Restiamo in contatto", { exact: true }));
  await publicPage.getByLabel("Il tuo indirizzo email").fill("browser-calici@example.test");
  await publicPage.getByRole("checkbox", { name: /Acconsento/ }).check();
  await publicPage.getByRole("button", { name: "Iscriviti", exact: true }).click();
  await wait(publicPage.getByText("Abbiamo ricevuto la tua richiesta.", { exact: true }));
  console.log("Smart Glass Pricing browser OK · smartphone, bozze, permessi, carta, PDF pubblicato e bozza, XLSX e Newsletter");
} finally {
  await browser.close();
}
