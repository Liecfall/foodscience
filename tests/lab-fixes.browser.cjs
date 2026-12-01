"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(url, callback, options) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options || { viewport: { width: 1280, height: 1100 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && message.text().indexOf("Failed to load resource") === -1) errors.push("console: " + message.text()); });
    await page.route("**/*", async route => {
      const request = new URL(route.request().url());
      if (request.origin !== origin) return route.abort();
      if (request.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, request.pathname === "/" ? "index.html" : "." + request.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(900);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("mass fraction above 100% shows an error", async () => {
  await browse("/#lab/mass-fraction", async page => {
    await page.locator('[data-field="componentMass"]').fill("11");
    await page.locator('[data-field="totalMass"]').fill("10");
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.match(await page.locator("#labResult").innerText(), /не может превышать|darf die Gesamtmasse/);
  });
});

test("editing inputs clears stale results and disables copy", async () => {
  await browse("/#lab/scaling", async page => {
    await page.locator('[data-lab-action="example"]').click();
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.ok((await page.locator("#labResult").innerText()).length > 0);
    assert.equal(await page.locator('[data-lab-action="copy"]').isDisabled(), false);
    await page.locator('[data-field="baseMass"]').fill("12");
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#labResult").innerText(), "");
    assert.equal(await page.locator('[data-lab-action="copy"]').isDisabled(), true);
  });
});

test("language switch preserves entered values", async () => {
  await browse("/#lab/scaling", async page => {
    await page.locator('[data-field="baseMass"]').fill("12");
    await page.locator('[data-field="targetMass"]').fill("24");
    await page.evaluate(() => document.querySelector('#workspaceSidebar [data-workspace="language"]')?.click());
    await page.waitForTimeout(700);
    assert.equal(await page.locator('[data-field="baseMass"]').inputValue(), "12");
    assert.equal(await page.locator('[data-field="targetMass"]').inputValue(), "24");
  });
});

test("unit count must be an integer", async () => {
  await browse("/#lab/cost", async page => {
    await page.locator('[data-lab-action="example"]').click();
    await page.locator('[data-field="unitCount"]').fill("2.5");
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.match(await page.locator("#labResult").innerText(), /целым|ganze Zahl/);
  });
});

test("reset differs from example, and two solutions can be mixed", async () => {
  await browse("/#lab/dilution", async page => {
    await page.locator('[data-lab-action="example"]').click();
    await page.locator('[data-field="solution2Mass"]').fill("10");
    await page.locator('[data-field="secondPercent"]').fill("0");
    await page.locator('[data-lab-action="reset"]').click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('[data-field="solutionMass"]').inputValue(), "");
    await page.locator('[data-lab-action="example"]').click();
    await page.locator('[data-field="solution2Mass"]').fill("10");
    await page.locator('[data-field="secondPercent"]').fill("0");
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.match(await page.locator("#labResult").innerText(), /10[.,]0*\s*%/);
  });
});

test("yield above input shows an explicit balance warning", async () => {
  await browse("/#lab/yield", async page => {
    await page.locator('[data-field="inputMass"]').fill("100");
    await page.locator('[data-field="outputMass"]').fill("120");
    await page.locator('button[form="labForm"]').click();
    await page.waitForTimeout(400);
    assert.match(await page.locator("#labResult").innerText(), /нарушение|Verletzung/);
  });
});
