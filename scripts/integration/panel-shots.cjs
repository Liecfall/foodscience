"use strict";
/* Screenshots and probes of the product quick-view panel. Usage: node scripts/integration/panel-shots.cjs <before|after> [baseUrl]
   Needs a local server (python -m http.server 8777). Writes docs/integration/panel/<tag>-<width>.png and prints the probes. */
const path = require("node:path");
const { chromium } = require("playwright");

const tag = process.argv[2] || "after";
const base = process.argv[3] || "http://127.0.0.1:8777/";
const out = path.resolve(__dirname, "../../docs/integration/panel");
const sizes = [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 640]];

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) errors.push(message.text()); });
    await page.goto(base + "#catalog");
    await page.waitForSelector("#products .product");
    const first = page.locator("#products .product").nth(0), second = page.locator("#products .product").nth(1);
    await first.locator("[data-open-product]").click();
    await page.waitForSelector("#modal.show");
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(out, `${tag}-${width}.png`) });
    const probe = { width, role: await page.locator("#modal").getAttribute("role"), ariaModal: await page.locator("#modal").getAttribute("aria-modal") };
    probe.overflowX = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    probe.bodyInert = await page.evaluate(() => [...document.body.children].some(element => element.inert));
    probe.actionsTop = await page.evaluate(() => { const box = document.querySelector("#modalContent .modal-actions")?.getBoundingClientRect(); return box ? Math.round(box.top) : null; });
    probe.actionsBottom = await page.evaluate(() => { const box = document.querySelector("#modalContent .modal-actions")?.getBoundingClientRect(); return box ? Math.round(box.bottom) : null; });
    probe.panelScrollHeight = await page.evaluate(() => document.querySelector("#modal .modal-box").scrollHeight);
    probe.panelClientHeight = await page.evaluate(() => document.querySelector("#modal .modal-box").clientHeight);
    const titleBefore = await page.locator("#modalTitle").innerText();
    let switched = false;
    try {
      await second.locator("[data-open-product]").click({ timeout: 2000 });
      await page.waitForTimeout(300);
      switched = (await page.locator("#modalTitle").innerText()) !== titleBefore;
    } catch { switched = false; }
    probe.clickOtherCardSwitchesPanel = switched;
    probe.scrollYBefore = await page.evaluate(() => scrollY);
    await page.mouse.move(width * 0.3, height * 0.5);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(200);
    probe.pageScrolls = await page.evaluate(() => scrollY) !== probe.scrollYBefore;
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    probe.escCloses = !(await page.locator("#modal.show").count());
    probe.errors = errors;
    console.log(JSON.stringify(probe));
    await page.close();
  }
  await browser.close();
})();
