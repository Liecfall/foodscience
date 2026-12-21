"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const { launch, browse, barcodePng, textPng, photo, axeSource } = require("./fit-camera-harness.cjs");

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

const GERMAN = [
  "Nährwerte je 100 g", "Energie 1505 kJ / 359 kcal", "Fett 1,5 g", "davon gesättigte Fettsäuren 0,3 g",
  "Kohlenhydrate 72 g", "davon Zucker 0,5 g", "Eiweiß 12 g", "Salz 0,08 g"
];
const RUSSIAN = [
  "Пищевая ценность на 100 г", "Белки 12,6 г", "Жиры 3,3 г", "Углеводы 62 г", "Энергетическая ценность 1320 кДж / 312 ккал"
];

const stored = page => page.evaluate(() => JSON.parse(localStorage.getItem("melora-fit-data-v1") || "null")?.records || []);
const value = (page, name) => page.locator("#fitReviewForm input[name=" + name + "]").inputValue();
const read = async (page, files, language) => {
  if (language) await page.locator("#fitLabelLanguage").selectOption(language);
  await page.locator("#fitLabelPhotos").setInputFiles(files);
};

test("a German label becomes a card that has to be checked before it is saved", { timeout: 120000 }, async () => {
  await browse(browser, async (page, { asked }) => {
    await read(page, photo("label.png", await textPng(page, GERMAN)), "deu");
    await page.waitForSelector("#fitReviewForm", { timeout: 90000 });
    // "1,5 g" is sometimes read as "1,59": then the field stays open, it never shows the wrong number.
    assert.ok(["1,5", ""].includes(await value(page, "fat")), "fat " + await value(page, "fat"));
    for (const [name, expected] of [["kcal", "359"], ["kj", "1505"], ["satFat", "0,3"], ["carb", "72"], ["sugar", "0,5"], ["protein", "12"], ["salt", "0,08"], ["fiber", ""], ["sodium", ""], ["name", ""]]) {
      assert.equal(await value(page, name), expected, name);
    }
    assert.equal(await page.locator("#fitReviewForm input[name=fiber]").getAttribute("placeholder"), "?");
    await page.getByText("Распознано с фото на этом устройстве.", { exact: false }).waitFor();
    assert.match(await page.locator(".fit-recognised").textContent(), /Kohlenhydrate/);
    assert.equal((await stored(page)).length, 0);

    await page.locator("#fitReviewForm input[name=name]").fill("Haferflocken");
    await page.getByRole("button", { name: "Сохранить продукт" }).click();
    await page.locator("#fitFormNote").getByText("Отметьте, что значения сверены с упаковкой.").waitFor();
    assert.equal((await stored(page)).length, 0);

    await page.locator("#fitChecked").check();
    await page.getByRole("button", { name: "Сохранить продукт" }).click();
    const [record] = await stored(page);
    assert.equal(record.source.type, "ocr");
    assert.equal(record.origin.protein, "ocr");
    assert.equal(record.values.fiber, null);
    assert.ok(JSON.stringify(record).length < 2000, "no picture or raw text in the record");

    // Only the needed languages, from this site, and nothing is sent anywhere.
    assert.ok(asked.some(line => line.endsWith("/deu.traineddata.gz")));
    assert.ok(!asked.some(line => line.endsWith("/rus.traineddata.gz")));
    assert.ok(asked.every(line => line.startsWith("GET ")));
  });
});

test("a Russian label keeps the barcode searched before it", { timeout: 120000 }, async () => {
  await browse(browser, async page => {
    await page.locator("#fitCodePhoto").setInputFiles(photo("code.png", await barcodePng(page, "4006381333931")));
    await page.locator("#fitOffFind").waitFor();
    await read(page, photo("label.png", await textPng(page, RUSSIAN)));
    await page.waitForSelector("#fitReviewForm", { timeout: 90000 });
    for (const [name, expected] of [["kcal", "312"], ["kj", "1320"], ["protein", "12,6"], ["fat", "3,3"], ["carb", "62"], ["sugar", ""], ["salt", ""]]) {
      assert.equal(await value(page, name), expected, name);
    }
    await page.getByText("4006381333931", { exact: false }).waitFor();
  });
});

test("a photo without a table is explained, too many photos are refused", { timeout: 120000 }, async () => {
  await browse(browser, async (page, { asked }) => {
    const blank = await textPng(page, ["Bio seit 1928"]);
    await read(page, [1, 2, 3, 4, 5].map(number => photo(number + ".png", blank)));
    await page.locator("#fitLabelNote").getByText("Не больше 4 фото за один раз.").waitFor();
    assert.deepEqual(asked.filter(line => line.includes("tesseract")), []);

    await read(page, photo("blank.png", blank), "deu");
    await page.locator("#fitLabelNote").getByText(/Значения не распознаны/).waitFor({ timeout: 90000 });
    assert.equal(await page.locator("#fitScanForm").count(), 1);
    assert.equal(await page.locator(".fit-progress").isVisible(), false);
  });
});

test("cancelling and leaving stop the recognition without pulling the person back", { timeout: 150000 }, async () => {
  await browse(browser, async page => {
    const label = photo("label.png", await textPng(page, GERMAN));
    await read(page, label, "deu");
    await page.locator("#fitLabelCancel").click();
    await page.locator("#fitLabelCancel").waitFor({ state: "hidden", timeout: 90000 });
    assert.equal(await page.locator("#fitLabelNote").textContent(), "");

    await read(page, label);
    await page.evaluate(() => { location.hash = "#fit"; });
    await page.waitForSelector("#fitAreasHead");
    await page.waitForTimeout(6000);
    assert.equal(await page.evaluate(() => location.hash), "#fit");

    await page.evaluate(() => { location.hash = "#fit/scan"; });
    await read(page, label);
    await page.waitForSelector("#fitReviewForm", { timeout: 90000 });
  });
});

test("a download that fails ends in a message, not in endless loading", { timeout: 150000 }, async () => {
  for (const missing of [/traineddata/, /vendor\/tesseract\/core/, /vendor\/tesseract\/worker/]) {
    await browse(browser, async page => {
      await read(page, photo("label.png", await textPng(page, GERMAN)), "deu");
      await page.locator("#fitLabelNote").getByText(/Распознавание не получилось/).waitFor({ timeout: 30000 });
      assert.equal(await page.locator("#fitLabelCancel").isVisible(), false, String(missing));
    }, { missing });
  }
});

test("the label card and the recognised card pass axe on a phone in German", { timeout: 120000 }, async () => {
  await browse(browser, async page => {
    await read(page, photo("label.png", await textPng(page, GERMAN)));
    await page.waitForSelector("#fitReviewForm", { timeout: 90000 });
    assert.equal(await page.locator("#fitReviewForm input[name=protein]").inputValue(), "12");
    await page.locator("#fitReviewForm details summary").last().click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.addScriptTag({ path: axeSource });
    const violations = await page.evaluate(() => axe.run("#fitPage").then(result => result.violations.map(item => item.id)));
    assert.deepEqual(violations, []);
  }, { locale: "de-DE", viewport: { width: 320, height: 800 } });
});
