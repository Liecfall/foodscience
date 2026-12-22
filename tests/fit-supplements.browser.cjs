"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(callback, { url = "/?fit=on#fit/supplements", seed = null, ...options } = {}) {
  const { german, ...rest } = options;
  const context = await browser.newContext({ locale: german ? "de-DE" : "ru-RU", reducedMotion: "reduce", viewport: { width: 1280, height: 900 }, ...rest });
  try {
    if (seed) {
      await context.addInitScript(records => {
        if (!localStorage.getItem("melora-fit-data-v1")) localStorage.setItem("melora-fit-data-v1", JSON.stringify({ version: 1, records }));
      }, seed);
    }
    const page = await context.newPage();
    const errors = [];
    const asked = []; // Texts of the confirmation dialogs; `answer` decides the next one.
    const state = { answer: true };
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("dialog", dialog => { asked.push(dialog.message()); return state.answer ? dialog.accept() : dialog.dismiss(); });
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.origin !== origin) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "load" });
    // Scripts and stylesheets that follow the page restyle it, and under reduced motion that is a short transition which
    // ends only with the next frame: a click in between misses.
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    await page.waitForSelector("#fitTitle");
    await callback(page, { asked, state });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const records = (page, kind) => page.evaluate(name =>
  (JSON.parse(localStorage.getItem("melora-fit-data-v1") || "null")?.records || []).filter(item => item.kind === name), kind);
const go = async (page, hash, ready) => {
  await page.evaluate(next => { location.hash = next; }, hash);
  await page.waitForSelector(ready);
};
const supplement = (id, name, items, extra) => ({ id: "fit:supplement-" + id, kind: "personal_product", category: "supplement", name, type: "vitamins", count: 1, form: "capsule", items, ...extra });
const PAIR = [
  supplement("0001", "Магний вечер", [{ name: "Magnesium", amount: 0.4, unit: "g" }, { name: "Vitamin D", amount: 800, unit: "IU" }]),
  supplement("0002", "Минералы", [{ name: "Магний", amount: 300, unit: "mg" }, { name: "Цинк", amount: 10, unit: "mg" }])
];
const open = page => page.waitForSelector("#fitSupForm");
const row = (page, number) => page.locator("#fitRows > li").nth(number - 1);
const axe = async page => {
  await page.addScriptTag({ path: axeSource });
  const result = await page.evaluate(() => window.axe.run(document.querySelector("#fitPage")));
  assert.deepEqual(result.violations.map(item => item.id + ": " + item.nodes.map(node => node.target).join(" ")), []);
};
const fits = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("a card is checked, saved, explained, changed and deleted only after a confirmation", async () => {
  await browse(async (page, { state }) => {
    await page.getByText("Карточек пока нет.").waitFor();
    await page.getByRole("button", { name: "Новая добавка" }).click();
    await open(page);
    const save = page.getByRole("button", { name: "Сохранить карточку" });
    await save.click();
    assert.match(await page.locator("#fitSupNote").innerText(), /Укажите название/);
    await page.getByRole("textbox", { name: "Название" }).fill("Магний комплекс");
    await row(page, 1).locator("input[name=amount]").fill("400");
    await save.click();
    assert.match(await page.locator("#fitSupNote").innerText(), /в строке 1/);
    await row(page, 1).locator("input[name=item]").fill("Магний");
    await page.locator("#fitAddRow").click();
    await row(page, 2).locator("input[name=item]").fill("Кофеин");
    await row(page, 2).locator("input[name=amount]").fill("50");
    await page.getByRole("textbox", { name: "Сколько в порции" }).fill("2");
    await page.getByRole("textbox", { name: "Предупреждения с упаковки" }).fill("Не превышать порцию.");
    await save.dblclick();
    await page.getByRole("heading", { level: 1, name: "Магний комплекс" }).waitFor();
    await page.getByText("Карточка сохранена.").waitFor();
    const table = await page.locator("#fitPage table").innerText();
    assert.match(table, /400 мг\s+200 мг/);
    assert.match(table, /50 мг\s+25 мг/);
    const about = await page.locator("section[aria-labelledby=fitAboutHead]").innerText();
    assert.match(about, /Магний способствует нормальной функции мышц/);
    assert.match(about, /Кофеин\s+В перечне разрешённых заявлений ЕС для этого вещества записей нет/);
    await page.getByText("Не сверено с упаковкой").waitFor();
    let saved = await records(page, "personal_product");
    assert.equal(saved.length, 1);
    assert.deepEqual([saved[0].category, saved[0].count, saved[0].items.length], ["supplement", 2, 2]);

    await page.getByRole("link", { name: "Изменить" }).click();
    await open(page);
    await page.getByRole("button", { name: "Убрать вещество 2" }).click();
    await page.getByRole("checkbox", { name: "Значения сверены с упаковкой" }).check();
    await save.click();
    await page.getByText(/^Сверено с упаковкой/).waitFor();
    saved = await records(page, "personal_product");
    assert.equal(saved[0].items.length, 1);
    assert.ok(saved[0].confirmedAt);

    await go(page, "#fit/products", "#fitTitle");
    await page.getByText("Сохранённых продуктов пока нет.").waitFor();
    await go(page, "#fit/supplements", "#fitSupplements");
    state.answer = false;
    await page.getByRole("button", { name: "Удалить: Магний комплекс" }).click();
    assert.equal((await records(page, "personal_product")).length, 1);
    state.answer = true;
    await page.getByRole("button", { name: "Удалить: Магний комплекс" }).click();
    await page.getByText("Карточка удалена.").waitFor();
    assert.equal((await records(page, "personal_product")).length, 0);
  });
});

test("cards are found by substance and compared in one unit", async () => {
  await browse(async page => {
    const names = () => page.locator("#fitSupplements h2").allInnerTexts();
    assert.equal((await names()).length, 2);
    await page.getByRole("searchbox").fill("цинк");
    assert.deepEqual(await names(), ["Минералы"]);
    await page.getByRole("searchbox").fill("селен");
    await page.getByText("Ничего не найдено.", { exact: true }).waitFor();
    await page.getByRole("searchbox").fill("magnesium");
    assert.equal((await names()).length, 2);
    await page.getByRole("combobox", { name: "Вещество" }).selectOption("magnesium");
    const rows = await page.locator("#fitCompare tbody tr").allInnerTexts();
    assert.deepEqual(rows.map(text => text.replace(/\s+/g, " ")), ["Магний вечер 1 капс. 400 мг", "Минералы 1 капс. 300 мг"]);
  }, { seed: PAIR });
});

test("a scanned or typed product can become a supplement card", async () => {
  await browse(async page => {
    await page.getByRole("button", { name: "Добавить без штрихкода" }).click();
    await page.waitForSelector("#fitReviewForm");
    await page.locator('#fitReviewForm input[name="name"]').fill("Креатин 500");
    await page.locator("#fitAsSupplement").click();
    await open(page);
    assert.equal(await page.getByRole("textbox", { name: "Название" }).inputValue(), "Креатин 500");
    assert.equal((await records(page, "personal_product")).length, 0);
  }, { url: "/?fit=on#fit/products" });
});

test("the German screens have no Russian text, fit a narrow phone and pass axe", async () => {
  await browse(async page => {
    for (const [hash, ready] of [["#fit/supplements", "#fitSupplements"], ["#fit/supplements/fit:supplement-0001", "#fitAboutHead"], ["#fit/supplements/fit:supplement-0001/edit", "#fitSupForm"]]) {
      await go(page, hash, ready);
      if (ready === "#fitSupplements") await page.getByRole("combobox", { name: "Stoff" }).selectOption("magnesium");
      assert.ok(await fits(page) <= 0, hash + " overflows");
      await axe(page);
      // Only what the person typed may be Cyrillic.
      const own = (await page.locator("#fitPage").innerText()).replace(/Магний вечер|Минералы/g, "");
      assert.doesNotMatch(own, /[А-Яа-яЁё]/, hash);
    }
  }, { seed: [PAIR[0], { ...PAIR[1], items: [{ name: "Magnesium", amount: 300, unit: "mg" }] }], viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true, german: true });
});
