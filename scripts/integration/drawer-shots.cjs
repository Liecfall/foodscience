"use strict";
/* Screenshots and probes of the portion calculator drawer (#nutritionDrawer), salmon at 100 g.
   Usage: node scripts/integration/drawer-shots.cjs <before|after> [baseUrl]. Needs a local server (python -m http.server 8777). */
const path = require("node:path");
const { chromium } = require("playwright");

const tag = process.argv[2] || "after";
const base = process.argv[3] || "http://127.0.0.1:8777/";
const out = path.resolve(__dirname, "../../docs/integration/panel");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => { const url = new URL(route.request().url()); if (url.origin !== new URL(base).origin) return route.abort(); if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" }); return route.continue(); });
    await page.goto(base + "#catalog");
    await page.waitForSelector("#products .product");
    await page.waitForFunction(() => window.MeloralabNavigation?.openCalculator);
    await page.evaluate(() => window.MeloralabNavigation.openCalculator({ productId: "salmon", grams: 100 }));
    await page.waitForSelector("#nutritionDrawer.open");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, `drawer-${tag}-${width}.png`) });
    const probe = await page.evaluate(() => {
      const drawer = document.getElementById("nutritionDrawer"), rect = drawer.getBoundingClientRect(), box = id => { const r = document.querySelector(id)?.getBoundingClientRect(); return r ? Math.round(r.height) : null; };
      return { width: Math.round(rect.width), role: drawer.getAttribute("role"), ariaModal: drawer.getAttribute("aria-modal"),
        backdrop: document.getElementById("drawerBackdrop").classList.contains("show"), locked: document.body.classList.contains("drawer-open"),
        presetHeight: box("#calculatorPresets button"), addHeight: box("#addDiary"), energySize: getComputedStyle(document.querySelector("#drawerResult .energy")).fontSize,
        overflowX: document.documentElement.scrollWidth > innerWidth, scroll: [drawer.scrollHeight, drawer.clientHeight] };
    });
    await page.keyboard.press("Escape");
    probe.escCloses = !(await page.locator("#nutritionDrawer.open").count());
    console.log(JSON.stringify({ width, ...probe, errors }));
    await page.close();
  }
  await browser.close();
})();
