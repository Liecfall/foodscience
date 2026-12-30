"use strict";

// Automated accessibility scan (axe-core, WCAG 2.1 A and AA) of the main screens in German and Russian.
// Idea from the MELORA 100 g experiment. axe finds a part of the problems; it does not replace a screen reader check.
const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

const SCREENS = [
  ["home", "#home"],
  ["catalog", "#catalog"],
  ["product", "#product/chicken"],
  ["diary", "#diary"],
  ["recipes", "#recipes"],
  ["compare", "#compare"],
  ["interactive index", "#science/interactive"],
  ["emulsion diagram", "#science/interactive/emulsion"],
  ["maillard diagram", "#science/interactive/maillard"],
  ["denaturation diagram", "#science/interactive/denaturation"],
  ["fermentation diagram", "#science/interactive/fermentation"],
  // Fit is flag-gated: ?fit=on switches it on for the scanned browser.
  ["fit", "?fit=on#fit"],
  ["fit profile", "?fit=on#fit/profile"],
  ["fit scanner", "?fit=on#fit/scan"],
  ["fit products", "?fit=on#fit/products"],
  ["fit supplements", "?fit=on#fit/supplements"],
  ["fit supplement form", "?fit=on#fit/supplements/new"],
  ["fit training", "?fit=on#fit/training"],
  ["fit exercises", "?fit=on#fit/training/exercises"],
  ["fit progress", "?fit=on#fit/progress"]
];

// One browser for the whole file: seven separate launches next to the other browser suites made page loads time out.
let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function scan(locale, viewport, hash) {
  const context = await browser.newContext({ locale, viewport, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForTimeout(700);
    await page.addScriptTag({ path: axeSource });
    const result = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
    return result.violations.map(item => item.id + " (" + item.impact + "): " + item.nodes.slice(0, 3).map(node => node.target.join(" ")).join(" | "));
  } finally {
    await context.close();
  }
}

for (const [name, hash] of SCREENS) {
  test("axe finds no WCAG A/AA violations on " + name + " (de, desktop)", async () => {
    assert.deepEqual(await scan("de-DE", { width: 1440, height: 900 }, hash), []);
  });
}

test("axe finds no WCAG A/AA violations on Fit in Russian on a phone", async () => {
  assert.deepEqual(await scan("ru-RU", { width: 390, height: 844 }, "?fit=on#fit/profile"), []);
  assert.deepEqual(await scan("ru-RU", { width: 390, height: 844 }, "?fit=on#fit"), []);
});

test("axe finds no WCAG A/AA violations on the product page in Russian on a phone", async () => {
  assert.deepEqual(await scan("ru-RU", { width: 390, height: 844 }, "#product/chicken"), []);
});
