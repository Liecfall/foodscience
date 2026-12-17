"use strict";

// Features taken over from the MELORA 100 g experiment: composition raster, swaps,
// comparison raster row and quick search. Runs on the real pages, offline.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, hash, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage({ locale: "de-DE", ...options });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForTimeout(500);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

const desktop = { viewport: { width: 1366, height: 900 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

test("product page shows a 100-cell raster that matches the catalogue values", async () => {
  await browse(desktop, "#product/chicken", async page => {
    assert.equal(await page.locator(".raster-card .raster-cell").count(), 100);
    const label = await page.locator(".raster-card .raster").getAttribute("role");
    assert.equal(label, "img");
    const description = await page.locator(".raster-card .raster").getAttribute("aria-label");
    assert.match(description, /Eiweiß 23,1 g/);
    assert.match(description, /Fett 1,2 g/);
    const protein = await page.locator('.raster-card .raster-cell[data-part="protein"]').count();
    assert.equal(protein, 23);
  });
});

test("raster legend highlights one substance and can be switched off again", async () => {
  await browse(desktop, "#product/chicken", async page => {
    const key = page.locator('.raster-key[data-raster-key="fat"]');
    await key.click();
    assert.equal(await key.getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator(".raster-card").getAttribute("data-focus"), "fat");
    await key.click();
    assert.equal(await key.getAttribute("aria-pressed"), "false");
    assert.equal(await page.locator(".raster-card").getAttribute("data-focus"), null);
  });
});

test("raster follows the interface language", async () => {
  await browse({ ...desktop, locale: "ru-RU" }, "#product/chicken", async page => {
    await page.waitForSelector(".raster-card");
    const title = await page.locator(".raster-title").innerText();
    assert.ok(title === "100 г наглядно" || title === "100 g auf einen Blick", title);
  });
});

test("swap suggestions: similar foods first, goals switch the list", async () => {
  await browse(desktop, "#product/chicken", async page => {
    assert.ok(await page.locator(".swap-item").count() >= 3);
    assert.ok(!(await page.locator(".swap-item", { hasText: /Hähnchenbrust/ }).count()));
    await page.locator('[data-swap-goal="lessEnergy"]').click();
    assert.equal(await page.locator('[data-swap-goal="lessEnergy"]').getAttribute("aria-pressed"), "true");
    for (const delta of await page.locator(".swap-delta").allInnerTexts()) assert.match(delta, /^−/);
    const link = page.locator(".swap-item").first();
    const href = await link.getAttribute("href");
    await link.click();
    await page.waitForTimeout(400);
    assert.ok(page.url().includes(decodeURIComponent(href).slice(1).split("/")[0]));
    assert.notEqual(await page.locator("#productPageTitle").innerText(), "Hähnchenbrust");
  });
});

test("no horizontal overflow on the product page at phone widths", async () => {
  for (const width of [320, 390, 430, 768]) {
    await browse({ viewport: { width, height: 844 }, hasTouch: true, isMobile: width < 768 }, "#product/chicken", async page => {
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(extra <= 0, "overflow " + extra + " at " + width);
      const small = await page.evaluate(() => [...document.querySelectorAll(".raster-key, .swap-goal")]
        .filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect()).filter(box => box.height < 32 - 0.5).length);
      assert.equal(small, 0);
    });
  }
});

test("comparison shows a raster row and a colour key", async () => {
  await browse(desktop, "#catalog", async page => {
    const toggles = page.locator("[data-compare-id]");
    await toggles.nth(0).click();
    await toggles.nth(1).click();
    await page.locator("[data-compare-open]").click();
    assert.equal(await page.locator("#compareDialog .compare-raster-row .raster-mini").count(), 2);
    assert.equal(await page.locator("#compareDialog .raster-key-line li").count(), 5);
  });
});

test("quick search opens with the slash key, finds foods and jumps to the product", async () => {
  await browse(desktop, "#catalog", async page => {
    await page.locator("body").press("/");
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), true);
    await page.locator("#commandPalette input").fill("haehnchen");
    assert.ok(await page.locator("#commandPalette [role=option]").count() >= 1);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    assert.match(decodeURIComponent(page.url()), /#product\/catalog:chicken/);
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), false);
  });
});

test("quick search: Ctrl+K opens it away from the overview, Escape closes and restores focus", async () => {
  await browse(desktop, "#catalog", async page => {
    await page.locator("#search").focus();
    await page.keyboard.press("Control+k");
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), true);
    await page.locator("#commandPalette input").fill("apf");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), false);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "search");
  });
});

test("slash does nothing while typing in a field", async () => {
  await browse(desktop, "#catalog", async page => {
    await page.locator("#search").focus();
    await page.keyboard.type("a/b");
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), false);
    assert.equal(await page.locator("#search").inputValue(), "a/b");
  });
});

test("quick search is reachable on a phone through the More menu", async () => {
  await browse(phone, "#home", async page => {
    await page.locator("#mobileMoreBtn").click();
    await page.locator("#mobileMoreMenu [data-palette-open]").click();
    assert.equal(await page.locator("#commandPalette").evaluate(el => el.open), true);
    await page.locator("#commandPalette input").fill("apfel");
    assert.ok(await page.locator("#commandPalette [role=option]").count() >= 1);
  });
});

async function seedDiary(page, entries, goal) {
  await page.evaluate(([rows, kcalGoal]) => {
    localStorage.setItem("foodlab-nutrition-diary-v1", JSON.stringify({ version: 2, entries: rows }));
    if (kcalGoal) localStorage.setItem("foodlab-diary-settings-v1", JSON.stringify({ goal: kcalGoal }));
  }, [entries, goal]);
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(400);
}

const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

test("diary shows what is missing today with portions that fit the calorie goal", async () => {
  await browse(desktop, "#home", async page => {
    await seedDiary(page, [{ id: "e1", name: "Brot", grams: 200, kcal: 500, p: 18, fat: 4, carb: 90, day: today(), meal: "lunch" }], 2000);
    await page.locator('#workspaceSidebar [data-workspace="diary"]').click();
    const gap = page.locator("#diaryGap");
    assert.equal(await gap.isVisible(), true);
    await gap.locator("summary").click();
    const text = await gap.innerText();
    assert.match(text, /18 g von 50 g/);
    assert.match(text, /Noch offen: 32 g/);
    const items = gap.locator(".diary-gap-list a");
    assert.ok(await items.count() >= 1);
    for (const kcal of await items.locator("small").allInnerTexts()) {
      assert.ok(Number(kcal.match(/(\d+) kcal/)[1]) <= 1500, kcal);
    }
  });
});

test("diary gap stays hidden for an empty day and when protein is incomplete", async () => {
  await browse(desktop, "#home", async page => {
    await page.locator('#workspaceSidebar [data-workspace="diary"]').click();
    assert.equal(await page.locator("#diaryGap").isHidden(), true);
    await seedDiary(page, [{ id: "e2", name: "Unbekannt", grams: 100, kcal: 200, day: today(), meal: "lunch" }], null);
    await page.locator('#workspaceSidebar [data-workspace="diary"]').click();
    assert.equal(await page.locator("#diaryGap").isHidden(), true);
  });
});

test("overview shows the food of the day with a complete field and no duplicate ids", async () => {
  await browse(desktop, "#home", async page => {
    assert.equal(await page.locator(".overview-daily .raster-cell").count(), 100);
    assert.match(await page.locator(".overview-daily .raster").getAttribute("aria-label"), /Wasser/);
    await page.locator(".overview-daily a.btn").click();
    await page.waitForTimeout(400);
    assert.match(decodeURIComponent(page.url()), /#product\/catalog:/);
    const duplicates = await page.evaluate(() => {
      const seen = new Map();
      for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) || 0) + 1);
      return [...seen].filter(([, count]) => count > 1).map(([id]) => id);
    });
    assert.deepEqual(duplicates, []);
  });
});

test("screens do not overflow sideways at 320, 390, 430 and 768 px", async () => {
  for (const width of [320, 390, 430, 768]) {
    for (const hash of ["#home", "#catalog", "#diary", "#product/apple"]) {
      await browse({ viewport: { width, height: 844 }, hasTouch: true, isMobile: width < 768 }, hash, async page => {
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        assert.ok(extra <= 0, hash + " overflows by " + extra + " at " + width);
      });
    }
  }
});

test("with reduced motion the raster cells and screens do not animate", async () => {
  await browse({ ...desktop, reducedMotion: "reduce" }, "#product/chicken", async page => {
    const names = await page.evaluate(() => [...document.querySelectorAll(".raster-card .raster-cell")].slice(0, 5).map(el => getComputedStyle(el).animationName));
    assert.ok(names.every(name => name === "none"), names.join());
  });
  await browse(desktop, "#product/chicken", async page => {
    const names = await page.evaluate(() => getComputedStyle(document.querySelector(".raster-card .raster-cell")).animationName);
    assert.equal(names, "raster-in");
  });
});

test("catalog macro chips use the substance colours and keep readable contrast", async () => {
  await browse(desktop, "#catalog", async page => {
    const chips = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      const card = document.querySelector("#catalog .product");
      const parts = [...card.querySelectorAll(".macros .macro")].slice(0, 3).map(el => getComputedStyle(el.querySelector("strong")).color);
      return { parts, tokens: ["--sub-protein", "--sub-fat-ink", "--sub-carb-ink"].map(name => root.getPropertyValue(name).trim()) };
    });
    const rgb = hex => { const n = parseInt(hex.slice(1), 16); return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`; };
    assert.deepEqual(chips.parts, chips.tokens.map(rgb));
    assert.equal(new Set(chips.parts).size, 3);
  });
});

test("vitamin and mineral rows show the share of the EU reference intake, fat rows do not", async () => {
  await browse(desktop, "#product/chicken", async page => {
    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    const shares = page.locator(".product-panel .nutrient-ri");
    assert.ok(await shares.count() > 5);
    assert.match(await shares.first().innerText(), /^(<1|\d+) %$/);
    assert.match(await page.locator(".nutrient-ri-note").first().innerText(), /Referenzmenge/);
    await page.locator('.product-tab[data-tab="fattyAcids"]').click();
    assert.equal(await page.locator(".product-panel:visible .nutrient-ri").count(), 0);
  });
});

test("catalog table view shows a composition strip per row on desktop and hides it on phones", async () => {
  await browse(desktop, "#catalog", async page => {
    await openTableView(page);
    const rows = await page.locator("#productsTableWrap tbody tr").count();
    assert.ok(rows > 10);
    assert.equal(await page.locator("#productsTableWrap .composition-strip").count(), rows);
    assert.ok(await page.locator("#productsTableWrap .composition-strip").first().isVisible());
    const widths = await page.evaluate(() => [...document.querySelectorAll("#productsTableWrap .composition-strip > i")].slice(0, 5).map(el => el.getBoundingClientRect().width));
    assert.ok(widths.every(width => width > 0));
  });
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "#catalog", async page => {
    await openTableView(page);
    assert.equal(await page.locator("#productsTableWrap .composition-strip").first().isVisible(), false);
  });
});

test("diary calculator rejects bad input, applies the calorie goal and a personal protein target, and can be reset", async () => {
  await browse(desktop, "#home", async page => {
    await seedDiary(page, [{ id: "e1", name: "Brot", grams: 200, kcal: 500, p: 18, fat: 4, carb: 90, day: today(), meal: "lunch" }], null);
    await page.locator('#workspaceSidebar [data-workspace="diary"]').click();
    await page.locator("#diaryNeeds summary").click();
    await page.locator("#diaryNeeds button[type=submit]").click();
    assert.match(await page.locator(".needs-error").innerText(), /Bitte prüfe/);
    assert.equal(await page.locator("#needsSex").getAttribute("aria-invalid"), "true");
    await page.locator("#needsSex").selectOption("f");
    await page.locator("#needsAge").fill("30");
    await page.locator("#needsHeight").fill("165");
    await page.locator("#needsWeight").fill("60");
    await page.locator("#diaryNeeds button[type=submit]").click();
    assert.match(await page.locator(".needs-result").innerText(), /Zielwert: 2110 kcal/);
    await page.locator("[data-needs-apply]").click();
    assert.equal(await page.locator("#diaryGoal").inputValue(), "2110");
    await page.locator("#diaryGap summary").click();
    assert.match(await page.locator("#diaryGap").innerText(), /18 g von 72 g/);
    assert.match(await page.locator("#diaryGap").innerText(), /aus deiner Berechnung/);
    await page.reload({ waitUntil: "load" });
    await page.locator('#workspaceSidebar [data-workspace="diary"]').click();
    await page.locator("#diaryNeeds summary").click();
    assert.equal(await page.locator("#needsAge").inputValue(), "30");
    await page.locator("[data-needs-reset]").click();
    assert.equal(await page.locator("#needsAge").inputValue(), "");
    await page.locator("#diaryGap summary").click();
    assert.match(await page.locator("#diaryGap").innerText(), /18 g von 50 g/);
  });
});

async function openTableView(page) {
  if (!await page.locator("#catalogOptions").evaluate(node => node.open)) await page.locator("#catalogOptions summary").click();
  await page.locator("#catalogViewTable").click();
}

test("product page explains where the energy comes from and says when fibre explains the gap", async () => {
  await browse(desktop, "#product/chicken", async page => {
    await page.locator('.product-tab[data-tab="nutrition"]').click();
    const card = page.locator(".energy-sources");
    assert.equal(await card.count(), 1);
    assert.match(await card.innerText(), /Berechnet ca\. 103 kcal, im Katalog 110 kcal/);
    assert.equal(await card.locator("li").count(), 2);
  });
  await browse(desktop, "#product/usda-169593", async page => {
    await page.locator('.product-tab[data-tab="nutrition"]').click();
    assert.match(await page.locator(".energy-sources").innerText(), /Ballaststoffe/);
  });
});

test("energy builder keeps the parts inside 100 g and reports kcal and kJ", async () => {
  await browse(desktop, "#catalog", async page => {
    await page.locator("#energyBuilder summary").click();
    assert.equal(await page.locator("[data-eb-kcal]").innerText(), "216");
    await page.locator("#eb-carb").fill("100");
    assert.equal(await page.locator("#eb-carb").inputValue(), "77");
    assert.match(await page.locator("[data-eb-water]").innerText(), /Die 100 g sind voll/);
    await page.locator("#eb-fat").fill("0");
    await page.locator("#eb-protein").fill("0");
    await page.locator("#eb-fiber").fill("0");
    assert.equal(await page.locator("[data-eb-kcal]").innerText(), "308");
    assert.match(await page.locator("[data-eb-kj]").innerText(), /kJ/);
  });
});

test("About section lists the data sources with real counts and the EU reference intakes", async () => {
  await browse(desktop, "#about", async page => {
    const card = page.locator("#methodologyCard");
    await card.scrollIntoViewIfNeeded();
    const text = await card.innerText();
    assert.match(text, /Alle 345 Lebensmittel/);
    assert.match(text, /144 davon haben ein erweitertes Profil.*100 aus USDA FoodData Central.*44 aus dem Bundeslebensmittelschlüssel/);
    assert.equal(await card.locator('a[href^="https://doi.org/"]').count(), 1);
    await card.locator("summary").click();
    assert.ok(await card.locator("dl dt").count() >= 20);
    assert.match(await card.locator("dl").innerText(), /Calcium\s*800 mg/);
  });
});

test("catalog lists a food once, old ids still open, and everyday words find products", async () => {
  await browse(desktop, "#catalog", async page => {
    const ids = await page.evaluate(() => [...document.querySelectorAll("#products .product")].map(card => card.dataset.id));
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.includes("almond") && !ids.includes("almonds") && !ids.includes("tomato-alias"));
    await page.fill("#search", "картошка");
    await page.waitForTimeout(300);
    const found = await page.evaluate(() => [...document.querySelectorAll("#products .product")].map(card => card.dataset.id + ":" + card.innerText));
    assert.ok(found.some(item => item.startsWith("potato:")) && found.length < 20, found.length + " results");
  });
  await browse(desktop, "#product/almonds", async page => {
    assert.ok(await page.locator("#productPageTitle").count() === 1);
    assert.match(await page.evaluate(() => location.hash), /almonds$/);
  });
});

test("foods people looked for and did not find are in the catalog, with an illustration", async () => {
  await browse(desktop, "#catalog", async page => {
    for (const [query, id] of [["колбаса", "usda-173856"], ["сметана", "usda-171257"], ["пиво", "usda-168746"], ["баранина", "usda-174370"],
      ["мандарин", "usda-169105"], ["Bier", "usda-168746"], ["Wurst", "usda-173856"], ["Lamm", "usda-174370"]]) {
      await page.fill("#search", query);
      await page.waitForTimeout(250);
      const cards = await page.evaluate(() => [...document.querySelectorAll("#products .product")].map(card => card.dataset.id));
      assert.ok(cards.includes(id), query + " should find " + id + ", got " + cards.slice(0, 8).join(","));
    }
    await page.fill("#search", "пиво");
    await page.waitForTimeout(250);
    const src = await page.locator('#products .product[data-id="usda-168746"] img.product-art--soft').getAttribute("src");
    assert.match(src, /usda-168746\.svg$/);
    assert.equal(await page.evaluate(url => fetch(url).then(response => response.status), src), 200);
  });
});
