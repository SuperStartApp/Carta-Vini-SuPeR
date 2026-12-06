import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import ExcelJS from "exceljs";
import { accounts, password, slugs } from "../smart-glass-pricing/database.mjs";
import { breakfast, multi } from "../multi-menu/database.mjs";
import { italian, american } from "./database.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.SWM_DEMO_PLAYWRIGHT ||
  join(process.env.TEMP,"swm-phase2-browser-check/node_modules/playwright-core"));
const tools = resolve(process.env.SWM_DEMO_PDF_TOOLS || "supabase/.temp/fase-6-1/node_modules");
const { DOMMatrix, ImageData, Path2D } = await import(pathToFileURL(join(tools,"@napi-rs/canvas/index.js")).href);
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
const { getDocument } = await import(pathToFileURL(join(tools,"pdfjs-dist/legacy/build/pdf.mjs")).href);
const app = process.env.SWM_DEMO_ROOT ?? "http://127.0.0.1:3085";
const api = process.env.SWM_DEMO_API ?? "http://127.0.0.1:55487";
assert.match(app,/^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(api,/^http:\/\/127\.0\.0\.1:\d+$/);
const browser = await chromium.launch({executablePath:process.env.SWM_DEMO_CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true});
const card = app+"/r/"+slugs[0]+"?sezione="+breakfast;
const adminPath = app+"/admin/ristoranti/"+multi;
const wait = locator => locator.waitFor({state:"visible",timeout:20000});
const heading = (page,name) => wait(page.getByRole("heading",{name,exact:true}));
const login = async (page, user, admin=false) => {
  await page.goto(app+(admin?"/login":"/servizio/login"));
  await page.getByLabel("Email",{exact:true}).fill(user.email);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Accedi",exact:true}).click();
  await page.waitForURL(app+(admin?"/admin":"/servizio"));
};
const post = (page, endpoint, pairs) => page.request.post(app+endpoint,{
  data:new URLSearchParams(pairs).toString(),headers:{"Content-Type":"application/x-www-form-urlencoded"},
});
async function pdfText(response) {
  assert.equal(response.status(),200,response.ok()?"":await response.text());
  const task=getDocument({data:new Uint8Array(await response.body()),useSystemFonts:true});
  try {
    const pdf=await task.promise;
    const pages=[];
    for(let i=1;i<=pdf.numPages;i++){
      const page=await pdf.getPage(i);
      pages.push((await page.getTextContent()).items.map(item=>item.str??"").join(" "));
    }
    return pages.join(" ");
  } finally { await task.destroy(); }
}

try {
  const publicPage=await browser.newPage({viewport:{width:375,height:812}});
  const calls=api+"/demo-calls?scope=anon";
  await fetch(calls,{method:"DELETE"});
  await publicPage.goto(card);
  const category=name=>publicPage.getByRole("button",{name,exact:true});
  await heading(publicPage,"Acqua al banco");
  assert.match(await publicPage.locator(".dish-card").filter({hasText:"Acqua al banco"}).innerText(),/0,00/);
  await category("Colazione italiana").click();
  await heading(publicPage,"Colazione italiana");
  await wait(publicPage.getByText("Colazione dolce della casa.",{exact:true}));
  assert.match(await publicPage.locator("section").filter({has:publicPage.getByRole("heading",{name:"Colazione italiana",exact:true})})
    .locator("header").first().innerText(),/12,00/);
  const included=publicPage.locator(".dish-card header").filter({hasText:"Yogurt e miele"});
  assert.doesNotMatch(await included.innerText(),/4,50|0,00/);
  await wait(publicPage.getByText("Impasto al burro",{exact:true}));
  assert.equal(await publicPage.getByRole("button",{name:"Formula senza disponibilità",exact:true}).count(),0);
  await category("Colazione americana").click();
  await heading(publicPage,"Colazione americana");
  await publicPage.getByRole("searchbox",{name:"Cerca piatti"}).fill("cornetto");
  await heading(publicPage,"Colazione italiana");
  await heading(publicPage,"Cornetto alla crema");
  await wait(publicPage.getByText("Portate incluse nella formula",{exact:true}));
  assert.deepEqual(await (await fetch(calls)).json(),["swm_public_menu"]);
  await publicPage.goto(card+"&lingua=en");
  await category("Italian breakfast").click();
  await heading(publicPage,"Custard croissant");
  await wait(publicPage.getByText("Our sweet breakfast.",{exact:true}));
  await wait(publicPage.getByText("Butter pastry",{exact:true}));
  assert.ok(await publicPage.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth));

  const admin=await browser.newPage();
  await login(admin,accounts[0],true);
  for(const draft of [false,true]){
    const response=await post(admin,"/admin/print",[
      ["restaurant",multi],["language","en"],["section","menu"],["ordinary_menu",breakfast],["pairings","on"],["descriptions","on"],
      ...(draft?[["draft","on"]]:[]),
    ]);
    const text=await pdfText(response);
    assert.match(text,/Italian breakfast.*12\.00.*Custard croissant/s);
    assert.match(text,/American breakfast.*20\.00.*Scrambled eggs/s);
    assert.match(text,/Our sweet breakfast\./);
    assert.match(text,/Rosso della carta ordinaria/);
    assert.match(text,/Allergens 1, 7/);
    assert.equal((text.match(/12\.00/g)??[]).length,1);
    assert.equal((text.match(/20\.00/g)??[]).length,1);
    assert.doesNotMatch(text,/4\.50|Formula senza disponibilità/);
  }
  const xlsx=await post(admin,"/admin/export",[
    ["restaurant",multi],["status","available"],["area","menu"],["area","pairs"],["ordinary_menu",breakfast],
  ]);
  assert.equal(xlsx.status(),200);
  const book=new ExcelJS.Workbook();
  await book.xlsx.load(await xlsx.body());
  const formulas=book.getWorksheet("Formule");
  assert.equal(formulas.rowCount,3);
  assert.deepEqual([2,3].map(n=>formulas.getRow(n).values.slice(4,6)),[[italian,12],[american,20]]);
  const items=book.getWorksheet("Menù").getSheetValues().filter(Boolean);
  assert.equal(items.find(row=>row[2]==="Acqua al banco")[4],0);
  assert.equal(items.find(row=>row[2]==="Yogurt e miele")[4],undefined);
  assert.equal(items.find(row=>row[2]==="Yogurt e miele")[9],"Formula a prezzo fisso");

  const service=await browser.newPage({viewport:{width:375,height:812}});
  await login(service,accounts[1]);
  const serviceUrl=module=>app+`/servizio?ristorante=${multi}&modulo=${module}&menu=${breakfast}&q=cornetto`;
  await service.goto(serviceUrl("pairings"));
  await heading(service,"Colazione italiana · Formula");
  await service.goto(serviceUrl("dishes"));
  await wait(service.getByText("Formula · Colazione italiana",{exact:true}));
  const cardRow=service.locator("li").filter({hasText:"Cornetto alla crema"});
  assert.equal(await cardRow.locator("input").count(),0);
  await cardRow.getByRole("switch").click();
  await wait(cardRow.getByRole("switch",{checked:false}));
  await publicPage.goto(card);
  await category("Colazione italiana").click();
  assert.equal(await publicPage.getByRole("heading",{name:"Cornetto alla crema",exact:true}).count(),0);
  await cardRow.getByRole("switch").click();
  await wait(cardRow.getByRole("switch",{checked:true}));

  await admin.goto(adminPath+"?tab=menu");
  await admin.getByLabel("Menù",{exact:true}).selectOption(breakfast);
  await admin.getByText("Categorie del menù",{exact:true}).click();
  const formula=admin.locator('details:has(> summary:text-matches("^Colazione italiana"))');
  await formula.locator("summary").click();
  await formula.getByRole("checkbox",{name:"Formula a prezzo fisso"}).uncheck();
  await formula.getByRole("button",{name:"Salva categoria"}).click();
  await wait(formula.getByRole("alert").filter({hasText:"Cornetto alla crema"}));
  await formula.getByRole("checkbox",{name:"Formula a prezzo fisso"}).check();
  const adminRow=admin.locator("article").filter({has:admin.getByRole("button",{name:"Cornetto alla crema",exact:true})});
  const itemSearch=admin.getByRole("searchbox",{name:"Cerca piatto"});
  await itemSearch.fill("cornetto");
  await wait(adminRow);
  await adminRow.getByRole("button",{name:"Aggiorna",exact:true}).click();
  await wait(adminRow.getByText("Piatto aggiornato.",{exact:true}));
  await adminRow.getByRole("button",{name:"Duplica",exact:true}).click();
  await admin.getByText("Copia creata come piatto sospeso.",{exact:true}).waitFor();
  const copies=admin.locator("article").filter({has:admin.getByRole("button",{name:"Cornetto alla crema",exact:true})});
  assert.equal(await copies.count(),2);
  for (const row of await copies.all()) {
    await row.getByLabel("Prezzo individuale (€)").fill("0");
    await row.getByRole("button",{name:"Aggiorna",exact:true}).click();
    await wait(row.getByText("Piatto aggiornato.",{exact:true}));
  }
  if (await formula.getByRole("checkbox",{name:"Formula a prezzo fisso"}).isChecked()) {
    await formula.getByRole("checkbox",{name:"Formula a prezzo fisso"}).uncheck();
  }
  await formula.getByRole("button",{name:"Salva categoria"}).click();
  await wait(formula.getByText("Categoria salvata.",{exact:true}));
  await publicPage.goto(card);
  await category("Colazione italiana").click();
  assert.match(await publicPage.locator(".dish-card header").filter({hasText:"Cornetto alla crema"}).innerText(),/0,00/);
  await formula.getByRole("checkbox",{name:"Formula a prezzo fisso"}).check();
  await formula.getByRole("button",{name:"Salva categoria"}).click();
  await wait(formula.getByText("Categoria salvata.",{exact:true}));
  await publicPage.goto(card);
  await category("Colazione italiana").click();
  await heading(publicPage,"Colazione italiana");
  assert.doesNotMatch(await publicPage.locator(".dish-card header").filter({hasText:"Cornetto alla crema"}).innerText(),/0,00/);
  console.log("Smart Formula browser OK · pubblico IT/EN con una RPC, PDF pubblicato e bozza, XLSX, Smart Service e gestionale.");
} finally {
  await browser.close();
}
