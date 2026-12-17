"use strict";
/* Probe: does a single touch tap open the product panel? Usage: node scripts/integration/tap-probe.cjs [baseUrl] */
const { chromium, devices } = require("playwright");
const base = process.argv[2] || "http://127.0.0.1:8777/";
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const [name, spot] of [["image", ".prod-top"], ["title", ".product-open-text"], ["macros", ".macro"], ["card-edge", null]]) {
    const ctx = await browser.newContext({ ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    await page.goto(base + "#catalog");
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(800);
    const card = page.locator("#products .product").first();
    await card.scrollIntoViewIfNeeded();
    const target = spot ? card.locator(spot).first() : card;
    const box = await target.boundingBox();
    const x = spot ? box.x + box.width / 2 : box.x + 6, y = spot ? box.y + box.height / 2 : box.y + box.height - 6;
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(700);
    const first = await page.locator("#modal.show").count();
    let second = null;
    if (!first) { await page.touchscreen.tap(x, y); await page.waitForTimeout(700); second = await page.locator("#modal.show").count(); }
    console.log(JSON.stringify({ spot: name, openedOnFirstTap: first === 1, openedOnSecond: second }));
    await ctx.close();
  }
  await browser.close();
})();
