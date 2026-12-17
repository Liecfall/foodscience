"use strict";
// Screenshots for the before/after comparison. Usage: node scripts/integration/shots.cjs <outDir> [route-filter]
// Serves the working tree through a fake origin (no network), so the result is the same for both trees.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..", "..");
const out = path.resolve(process.argv[2] || "docs/integration/shots");
const only = process.argv[3] || "";
const origin = "http://melora.test";
fs.mkdirSync(out, { recursive: true });

const widths = [320, 390, 430, 768, 1440];
const routes = [
  ["home", "#home", ["de", "ru"]],
  ["catalog", "#catalog", ["de", "ru"]],
  ["product-chicken", "#product/chicken", ["de", "ru"]],
  ["product-apple", "#product/apple", ["de"]],
  ["diary", "#diary", ["de"]],
  ["recipes", "#recipes", ["de"]],
  ["science", "#science", ["de"]],
  ["lab", "#lab", ["de"]],
  ["calculator", "calc", ["de"]],
  ["compare", "compare", ["de"]]
];

async function open(browser, width, lang) {
  const context = await browser.newContext({
    viewport: { width, height: width >= 1000 ? 900 : 844 },
    locale: lang === "ru" ? "ru-RU" : "de-DE",
    reducedMotion: "reduce",
    deviceScaleFactor: 1
  });
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
    const file = path.join(root, decodeURIComponent(url.pathname === "/" ? "index.html" : url.pathname));
    return fs.existsSync(file) && fs.statSync(file).isFile() ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  return { context, page, errors };
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const report = [];
  for (const width of widths) {
    for (const lang of ["de", "ru"]) {
      const { context, page, errors } = await open(browser, width, lang);
      await page.goto(origin + "/", { waitUntil: "load" });
      await page.waitForTimeout(400);
      for (const [name, hash, langs] of routes) {
        if (!langs.includes(lang) || (only && !name.includes(only))) continue;
        try {
          if (hash === "calc") {
            await page.evaluate(() => { location.hash = "#home"; });
            await page.evaluate(() => document.querySelector('[data-workspace="calculator"]')?.click());
          } else if (hash === "compare") {
            await page.evaluate(() => { location.hash = "#catalog"; });
            await page.waitForTimeout(300);
            await page.evaluate(() => document.querySelectorAll("[data-compare-id], .compare-toggle, [data-compare]").forEach((el, i) => i < 3 && el.click()));
            await page.evaluate(() => (document.querySelector("#navCompare, [data-open-compare], [data-workspace=\"compare\"]") || {click() {}}).click());
          } else {
            await page.evaluate(value => { location.hash = value; }, hash);
          }
          await page.waitForTimeout(600);
          await page.screenshot({ path: path.join(out, `${lang}-${width}-${name}.png`), fullPage: name.startsWith("product") || name === "home" });
        } catch (error) {
          report.push(`${lang}-${width}-${name}: ${error.message.split("\n")[0]}`);
        }
      }
      if (errors.length) report.push(`${lang}-${width}: console ${[...new Set(errors)].slice(0, 3).join(" | ")}`);
      await context.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(out, "report.txt"), report.join("\n") + "\n");
  console.log(report.length ? report.join("\n") : "ok, no errors");
})();
