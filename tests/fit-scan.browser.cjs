"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const OFF = "https://world.openfoodfacts.org";
const axeSource = require.resolve("axe-core/axe.min.js");
const CODE = "3017620422003";

const NUTELLA = {
  status: 1,
  product: {
    code: CODE, product_name: "Nutella", brands: "Ferrero", product_quantity_unit: "g", serving_quantity: 15,
    ingredients_text: "Zucker, <img src=x onerror=alert(1)>, Haselnüsse",
    nutriments: { "energy-kcal_100g": 539, "energy-kj_100g": 2252, fat_100g: 30.9, "saturated-fat_100g": 10.6, carbohydrates_100g: 57.5, sugars_100g: 56.3, fiber_100g: 0, proteins_100g: 6.3, salt_100g: 0.107, sodium_100g: 0.0428 }
  }
};

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

// Every request to Open Food Facts is answered here; nothing leaves the machine.
async function browse(callback, { reply = { status: 200, body: NUTELLA }, url = "/?fit=on#fit/scan", ...options } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width: 1280, height: 900 }, ...options });
  try {
    const page = await context.newPage();
    const errors = [];
    const asked = [];
    const blocked = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && !message.location().url.startsWith(OFF)) errors.push(message.text()); });
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.origin === OFF) {
        asked.push({ url: target.href, headers: await route.request().allHeaders() });
        if (reply === "offline") return route.abort();
        if (reply.delay) await new Promise(done => setTimeout(done, reply.delay));
        return route.fulfill({ status: reply.status, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(reply.body) });
      }
      if (target.origin !== origin) { blocked.push(target.href); return route.abort(); }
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
    await callback(page, { asked });
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
  } finally {
    await context.close();
  }
}

const stored = (page, key) => page.evaluate(name => JSON.parse(localStorage.getItem(name) || "null"), key);
const records = async page => (await stored(page, "melora-fit-data-v1"))?.records || [];
const diary = async page => (await stored(page, "foodlab-nutrition-diary-v1"))?.entries || [];

async function search(page, code = CODE) {
  await page.locator("#fitCode").fill(code);
  await page.getByRole("button", { name: /^(Найти|Suchen)$/ }).click();
}

async function lookUp(page) {
  await search(page);
  await page.locator("#fitOffFind").click();
  await page.locator(".fit-dialog").getByRole("button", { name: /Продолжить|Weiter/ }).click();
}

const reviewReady = page => page.waitForSelector("#fitReviewForm");

test("a wrong code gets an explanation and no request", async () => {
  await browse(async (page, { asked }) => {
    await search(page, "3017620422004");
    assert.match(await page.locator("#fitCodeError").innerText(), /Контрольная цифра/);
    assert.equal(await page.locator("#fitCode").getAttribute("aria-invalid"), "true");
    await search(page, "12ab");
    assert.match(await page.locator("#fitCodeError").innerText(), /только из цифр/);
    assert.equal(await page.locator("#fitOffFind").count(), 0);
    assert.equal(asked.length, 0);
  });
});

test("Open Food Facts is not asked without a click and a consent", async () => {
  await browse(async (page, { asked }) => {
    await search(page);
    assert.match(await page.locator("#fitScanResult").innerText(), /такого кода нет/);
    await page.locator("#fitOffFind").click();
    assert.match(await page.locator(".fit-dialog").innerText(), /IP-адрес/);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".fit-dialog", { state: "detached" });
    await page.locator("#fitOffFind").click();
    await page.locator(".fit-dialog").getByRole("button", { name: "Отмена" }).click();
    assert.equal(asked.length, 0);
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-off-consent-v1")), null);
  });
});

test("going back closes the consent dialog and the page stays usable", async () => {
  await browse(async (page, { asked }) => {
    await page.evaluate(() => { location.hash = "#fit"; });
    await page.waitForSelector("#fitPage .fit-area");
    await page.locator('#fitPage a[href="#fit/scan"]').click();
    await page.waitForSelector("#fitScanForm");
    await search(page);
    await page.locator("#fitOffFind").click();
    await page.waitForSelector(".fit-dialog");
    await page.goBack();
    await page.waitForSelector(".fit-dialog", { state: "detached" });
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click({ timeout: 3000 });
    assert.equal(await page.locator("#overviewPage").isVisible(), true);
    assert.equal(asked.length, 0);
  });
});

test("an answer that arrives late does not pull the person back to Fit", async () => {
  await browse(async (page, { asked }) => {
    await lookUp(page);
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click();
    await page.waitForTimeout(900);
    assert.equal(asked.length, 1);
    assert.equal(await page.locator("#overviewPage").isVisible(), true);
    await page.evaluate(() => { location.hash = "#fit/scan"; });
    await page.waitForSelector("#fitScanForm");
    assert.equal(await page.locator("#fitOffFind").isDisabled(), false);
  }, { reply: { status: 200, body: NUTELLA, delay: 600 } });
});

test("lookup, review, save and one diary entry", async () => {
  await browse(async (page, { asked }) => {
    await lookUp(page);
    await reviewReady(page);
    assert.equal(new URL(page.url()).hash, "#fit/scan/review");
    assert.equal(asked.length, 1);
    assert.ok(asked[0].url.startsWith(OFF + "/api/v2/product/" + CODE + ".json?fields="));
    assert.equal(asked[0].headers.referer, undefined);
    assert.equal(asked[0].headers.cookie, undefined);
    assert.equal(await page.locator('input[name="name"]').inputValue(), "Nutella");
    assert.equal(await page.locator('input[name="kcal"]').inputValue(), "539");
    assert.equal(await page.locator('input[name="fat"]').inputValue(), "30,9");
    assert.match(await page.locator("#fitReviewForm").innerText(), /Open Food Facts, ODbL/);
    // Text from outside stays text.
    assert.equal(await page.locator("#fitPage img").count(), 0);

    await page.getByRole("button", { name: "Сохранить продукт" }).click();
    assert.match(await page.locator("#fitFormNote").innerText(), /сверены с упаковкой/);
    assert.deepEqual(await records(page), []);
    await page.locator('input[name="amount"]').fill("30");
    await page.locator("#fitToDiary").click();
    assert.deepEqual(await diary(page), [], "unconfirmed values stay out of the diary");
    // No amount is assumed, and a new unit forgets the old number.
    await page.locator("#fitChecked").check();
    await page.locator('input[name="amount"]').fill("");
    await page.locator("#fitToDiary").click();
    assert.match(await page.locator("#fitDiaryNote").innerText(), /сколько съедено/);
    await page.locator('input[name="amount"]').fill("30");
    await page.locator('select[name="servingUnit"]').selectOption("ml");
    assert.equal(await page.locator('input[name="amount"]').inputValue(), "30", "the card is still per 100 g");
    await page.locator('select[name="basis"]').selectOption("100ml");
    assert.equal(await page.locator('input[name="amount"]').inputValue(), "");
    await page.locator('select[name="basis"]').selectOption("100g");
    await page.locator('input[name="amount"]').fill("30");
    assert.deepEqual(await diary(page), []);

    await page.locator("#fitChecked").check();
    await page.getByRole("button", { name: "Сохранить продукт" }).click();
    assert.match(await page.locator("#fitFormNote").innerText(), /сохранён/);
    const [card] = await records(page);
    assert.equal(card.kind, "personal_product");
    assert.equal(card.gtin, CODE);
    assert.equal(card.values.kcal, 539);
    assert.equal(card.source.type, "off");

    await page.locator("#fitToDiary").dblclick();
    assert.equal(await page.locator("#fitToDiary").isDisabled(), true);
    const entries = await diary(page);
    assert.equal(entries.length, 1);
    assert.deepEqual([entries[0].source, entries[0].name, entries[0].kcal, entries[0].grams, entries[0].fitProductId], ["manual", "Nutella · Ferrero", 161.7, 30, card.id]);

    await page.locator("#fitOpenDiary").click();
    await page.waitForFunction(() => !document.querySelector("#diaryPage").hidden);
    assert.match(await page.locator("#diaryList").innerText(), /Nutella/);

    await page.evaluate(() => { location.hash = "#fit/products"; });
    await page.waitForSelector("#fitPage .fit-list");
    assert.equal(await page.locator("#fitPage .fit-list li").count(), 1);
    await page.getByRole("button", { name: "Открыть: Nutella" }).click();
    await reviewReady(page);
    assert.equal(await page.locator("#fitChecked").isChecked(), true);
    await page.locator('input[name="kcal"]').fill("540");
    assert.equal(await page.locator("#fitChecked").isChecked(), false, "a changed value has to be compared again");

    await page.evaluate(() => { location.hash = "#fit/scan"; });
    await page.waitForSelector("#fitScanForm");
    await search(page);
    assert.match(await page.locator("#fitScanResult").innerText(), /Есть в ваших продуктах: Nutella/);
    assert.equal(asked.length, 1);
  });
});

for (const [label, reply, message] of [
  ["429", { status: 429, body: {} }, /перегружен/],
  ["503", { status: 503, body: {} }, /перегружен/],
  ["a missing product", { status: 404, body: { status: 0 } }, /такого продукта нет/],
  ["no connection", "offline", /Не удалось связаться/]
]) {
  test(label + " at Open Food Facts leaves manual entry", async () => {
    await browse(async page => {
      await lookUp(page);
      // The dialog closes one task after the click, so the button is still enabled for a moment: wait for the answer.
      await page.locator("#fitScanResult", { hasText: message }).waitFor();
      await page.locator("#fitManual").click();
      await reviewReady(page);
      assert.match(await page.locator("#fitReviewForm").innerText(), new RegExp("Штрихкод: " + CODE));
    }, { reply });
  });
}

test("manual cards: errors block, odd values ask, unknown stays unknown", async () => {
  await browse(async (page, { asked }) => {
    await page.locator("#fitManualNoCode").click();
    await reviewReady(page);
    const save = page.getByRole("button", { name: "Сохранить продукт" });
    await page.locator('input[name="name"]').fill("Мюсли");
    await page.locator('input[name="fat"]').fill("101");
    await save.click();
    assert.match(await page.locator("#fitIssues").innerText(), /больше 100 г/);
    assert.equal(await page.locator('input[name="fat"]').getAttribute("aria-invalid"), "true");
    assert.deepEqual(await records(page), []);

    await page.locator('input[name="fat"]').fill("20");
    await page.locator('input[name="kcal"]').fill("100");
    await page.locator('input[name="protein"]').fill("20");
    await page.locator('input[name="carb"]').fill("20");
    assert.match(await page.locator("#fitIssues").innerText(), /не сходятся/);
    await save.click();
    assert.deepEqual(await records(page), []);
    await page.locator("#fitChecked").check();
    await save.click();
    const [card] = await records(page);
    assert.equal(card.values.salt, null);
    assert.equal(card.source.type, "manual");

    // A second save updates the same card.
    await page.locator('input[name="brand"]').fill("Дом");
    await save.click();
    assert.equal((await records(page)).length, 1);
    assert.equal(asked.length, 0);
  });
});

test("the language switch keeps what was typed, and German has no Russian left", async () => {
  await browse(async page => {
    await page.locator("#fitManualNoCode").click();
    await reviewReady(page);
    await page.locator('input[name="name"]').fill("Quark");
    await page.locator('#workspaceSidebar [data-workspace="language"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "de" && /Karte prüfen/.test(document.querySelector("#fitPage").innerText));
    assert.equal(await page.locator('input[name="name"]').inputValue(), "Quark");
    assert.doesNotMatch(await page.locator("#fitPage").innerText(), /[А-Яа-яЁё]/);
    for (const hash of ["#fit/scan", "#fit/products"]) {
      await page.evaluate(next => { location.hash = next; }, hash);
      await page.waitForFunction(next => next === "#fit/scan" ? document.querySelector("#fitScanForm") : /Meine Produkte/.test(document.querySelector("#fitTitle")?.innerText), hash);
      assert.doesNotMatch(await page.locator("#fitPage").innerText(), /[А-Яа-яЁё]/, hash);
    }
  });
});

test("deleting a card, revoking the consent and wiping Fit data", async () => {
  await browse(async page => {
    await lookUp(page);
    await reviewReady(page);
    await page.locator("#fitChecked").check();
    await page.getByRole("button", { name: "Сохранить продукт" }).click();
    await page.evaluate(() => { location.hash = "#fit/profile"; });
    await page.waitForSelector("#fitOffRevoke");
    await page.locator("#fitOffRevoke").click();
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-off-consent-v1")), null);
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-off-cache-v1")), null);

    await page.evaluate(() => { location.hash = "#fit/products"; });
    await page.waitForSelector("#fitPage .fit-list");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: "Удалить: Nutella" }).click();
    assert.match(await page.locator("#fitPage").innerText(), /Сохранённых продуктов пока нет/);
    assert.deepEqual(await records(page), []);

    await page.evaluate(() => { location.hash = "#fit/scan"; });
    await page.waitForSelector("#fitScanForm");
    await lookUp(page);
    await reviewReady(page);
    await page.evaluate(() => { location.hash = "#fit/profile"; });
    await page.waitForSelector("#fitWipe");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#fitWipe").click();
    await page.waitForFunction(() => localStorage.getItem("melora-fit-off-consent-v1") === null);
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-off-cache-v1")), null);
    await page.evaluate(() => { location.hash = "#fit/scan/review"; });
    await page.waitForFunction(() => /Проверять нечего/.test(document.querySelector("#fitPage").innerText));
  });
});

test("damaged stored data is reported, not shown as an empty list", async () => {
  await browse(async page => {
    await page.evaluate(() => localStorage.setItem("melora-fit-data-v1", "{broken"));
    await page.evaluate(() => { location.hash = "#fit/products"; });
    await page.waitForFunction(() => /повреждены/.test(document.querySelector("#fitPage").innerText));
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-data-v1")), "{broken");
  });
});

for (const width of [320, 390]) {
  test("on a " + width + " px phone the scanner screens fit, with large targets and no axe findings", async () => {
    await browse(async page => {
      const check = async where => {
        const report = await page.evaluate(() => {
          const small = [...document.querySelectorAll("#fitPage a, #fitPage button, #fitPage select, #fitPage summary, #fitPage input:not([type=checkbox]), #fitPage label.fit-choice")]
            .filter(node => node.offsetParent !== null || node.closest("dialog"))
            .map(node => ({ node, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.width > 0 && (box.width < 44 || box.height < 44))
            .map(({ node, box }) => node.tagName + " " + (node.name || node.textContent || "").trim().slice(0, 24) + " " + Math.round(box.width) + "x" + Math.round(box.height));
          return { overflow: document.documentElement.scrollWidth - innerWidth, small };
        });
        assert.ok(report.overflow <= 0, where + " overflows by " + report.overflow + " px");
        assert.deepEqual(report.small, [], where);
        await page.addScriptTag({ path: axeSource });
        const found = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
        assert.deepEqual(found.violations.map(item => item.id + ": " + item.nodes.map(node => node.target.join(" ")).join(", ")), [], where);
      };
      await search(page);
      await check("scan");
      await page.locator("#fitOffFind").click();
      await check("consent");
      await page.locator(".fit-dialog").getByRole("button", { name: "Продолжить" }).click();
      await reviewReady(page);
      await check("review");
      await page.locator("#fitChecked").check();
      await page.getByRole("button", { name: "Сохранить продукт" }).click();
      await page.evaluate(() => { location.hash = "#fit/products"; });
      await page.waitForSelector("#fitPage .fit-list");
      await check("products");
    }, { viewport: { width, height: 844 }, isMobile: true, hasTouch: true });
  });
}
