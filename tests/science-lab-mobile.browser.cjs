"use strict";

// Phone layout of the Science detail pages and the Lab calculators. The page clips horizontal overflow
// (html { overflow-x: clip }), so scrollWidth cannot show it: every element is measured against the 16 px gutter.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const langs = ["ru", "de"];

async function withBrowser(callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    await callback(browser);
  } finally {
    await browser.close();
  }
}

async function open(browser, width, lang, hash) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  await page.addInitScript(value => localStorage.setItem("foodlab-lang", value), lang);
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
  await page.waitForSelector("#sciencePage h1");
  // lab.css is switched from media="print" after it has loaded.
  await page.waitForFunction(() => [...document.styleSheets].every(sheet => sheet.media.mediaText !== "print"));
  assert.equal(await page.evaluate(() => document.documentElement.lang), lang);
  return { context, page, problems };
}

// Elements of the current page that reach into the side gutter or past the screen edge.
const outside = page => page.evaluate(() => {
  const screen = document.documentElement.clientWidth;
  return [...document.querySelectorAll("#sciencePage .science-wrap *")]
    .filter(node => !node.ownerSVGElement)
    .map(node => ({ node, box: node.getBoundingClientRect() }))
    .filter(({ box }) => box.width && (box.left < 15.5 || box.right > screen - 15.5))
    .map(({ node, box }) => `${node.tagName.toLowerCase()}.${node.getAttribute("class") || ""} ${Math.round(box.left)}..${Math.round(box.right)} of ${screen}`)
    .slice(0, 8);
});

test("Science detail pages keep a side margin on phones", async () => {
  await withBrowser(async browser => {
    for (const hash of ["#science/additives/E330", "#science/allergens/gluten", "#science/technology/emulsification"]) {
      for (const width of [320, 390]) {
        for (const lang of langs) {
          const { context, page, problems } = await open(browser, width, lang, hash);
          await page.waitForSelector("#sciencePage .science-detail h1");
          assert.deepEqual(await outside(page), [], `${hash} ${width} ${lang}`);
          assert.deepEqual(problems, []);
          await context.close();
        }
      }
    }
  });
});

const calculators = ["scaling", "mass-fraction", "dilution", "dry-matter", "material-balance", "yield", "raw-material", "cost"];

for (const width of [320, 360]) {
  test(`all 8 Lab calculators fit a ${width} px screen, empty and with a result`, async () => {
    await withBrowser(async browser => {
      for (const lang of langs) {
        const { context, page, problems } = await open(browser, width, lang, "#lab/scaling");
        for (const id of calculators) {
          const where = `${id} ${width} ${lang}`;
          await page.evaluate(hash => { location.hash = hash; }, "#lab/" + id);
          await page.waitForSelector(`#labForm[data-calc="${id}"]`);
          assert.deepEqual(await outside(page), [], where + " empty");
          await page.locator('[data-lab-action="example"]').click();
          const add = page.locator('[data-lab-action="add-row"]');
          if (await add.count()) await add.click();
          assert.deepEqual(await outside(page), [], where + " filled");
          if (await add.count()) await page.locator('[data-lab-action="remove-row"]').last().click();
          await page.locator('button[form="labForm"]').click();
          await page.waitForSelector("#labResult.lab-success");
          assert.deepEqual(await outside(page), [], where + " result");
          const narrowest = await page.locator("#labForm input").evaluateAll(nodes => Math.min(...nodes.map(node => node.getBoundingClientRect().width)));
          assert.ok(narrowest >= 120, `${where}: input only ${narrowest} px wide`);
        }
        assert.deepEqual(problems, []);
        await context.close();
      }
    });
  });
}
