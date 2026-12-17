"use strict";

// Visitors' browsers must contact no host except the site itself (Datenschutz lists none).
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function open(hash, contextOptions, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage({ locale: "de-DE", viewport: { width: 1280, height: 800 }, ...contextOptions });
    const foreign = [];
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) { foreign.push(url.href); return route.abort(); }
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForTimeout(300);
    await callback(page, foreign);
  } finally {
    await browser.close();
  }
}

test("home, catalog and product pages request no outside host", async () => {
  for (const hash of ["", "#catalog", "#product/chicken"]) {
    await open(hash, {}, async (page, foreign) => assert.deepEqual(foreign, [], hash));
  }
});

test("no site script imports or loads code from another host", async () => {
  const files = [...(await fs.readdir(root)).filter(name => /\.(js|html)$/.test(name))];
  for (const name of files) {
    const text = await fs.readFile(path.join(root, name), "utf8");
    assert.ok(!/import\(\s*["'`]https?:/.test(text), name + " imports a remote module");
    assert.ok(!/<script[^>]+src=["']https?:/i.test(text), name + " loads a remote script");
  }
});
