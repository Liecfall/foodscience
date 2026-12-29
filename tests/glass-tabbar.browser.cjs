"use strict";

// The bottom tab bar is the one Liquid Glass element (vendor/liquid-glass). It must stay a normal, usable nav bar
// with the effect on, off (script missing), in forced-colors mode and at widths where the bar is hidden.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const nav = ".mobile-journal-nav";

async function open(contextOptions, callback, { blockGlass = false, query = "" } = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const context = await browser.newContext({ locale: "ru-RU", viewport: { width: 390, height: 844 }, ...contextOptions });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      if (blockGlass && url.pathname.startsWith("/vendor/liquid-glass/")) return route.abort();
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + query + "#catalog", { waitUntil: "load" });
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(500);
    await callback(page, problems);
  } finally {
    await browser.close();
  }
}

const tabs = page => page.locator(`${nav} > :is(a, button)`);
const current = page => page.evaluate(selector => [...document.querySelectorAll(selector + " > [aria-current]")]
  .map(node => node.querySelector("small").textContent.trim() + "=" + node.getAttribute("aria-current")).join(","), nav);

test("glass tab bar: five tabs of at least 44 px, readable accent, no script errors", async () => {
  await open({}, async (page, problems) => {
    assert.equal(await page.locator(nav).getAttribute("data-glass"), "tabs");
    assert.ok(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), "the library took the bar over");
    assert.equal(await tabs(page).count(), 5);
    for (const box of await tabs(page).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()))) {
      assert.ok(box.width >= 44 && box.height >= 44, JSON.stringify(box));
    }
    const accent = await page.locator(nav).evaluate(node => getComputedStyle(node).getPropertyValue("--glass-accent").trim().toLowerCase());
    assert.equal(accent, "#244b3c");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "no horizontal overflow");
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: navigation and the current page mark behave as without the effect", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    assert.equal(await current(page), "Каталог=page");
    await page.locator(`${nav} [data-open-diary]`).tap();
    await page.waitForFunction(() => location.hash === "#diary");
    assert.equal(await current(page), "Дневник=page");
    // КБЖУ and Ещё open a panel; they never become the current page, so the drop must not stay on them.
    await page.locator(`${nav} [data-open-nutrition]`).tap();
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    assert.equal(await current(page), "Дневник=page");
    await page.locator(`${nav} #mobileMoreBtn`).tap();
    await page.waitForTimeout(300);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    assert.equal(await current(page), "Дневник=page");
    await page.locator(`${nav} #mobileCatalogNav`).tap();
    await page.waitForFunction(() => location.hash === "#catalog");
    assert.equal(await current(page), "Каталог=page");
    assert.deepEqual(problems, []);
  });
});

const pair = page => page.evaluate(selector => {
  const text = node => node && node.querySelector("small").textContent.trim();
  return { drop: text(document.querySelector(selector + " > [data-lg-on]")), current: text(document.querySelector(selector + " > [aria-current]")) };
}, nav);
const middle = async (page, selector) => { const box = await page.locator(`${nav} ${selector}`).boundingBox(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; };
const pageTabs = [["[data-nav=\"overview\"]", "Обзор"], ["#mobileCatalogNav", "Каталог"], ["[data-open-diary]", "Дневник"]];

test("glass tab bar: every tap and swipe leaves the drop, the current page and the target on the same tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    for (const [selector, label] of [...pageTabs, ...pageTabs.slice().reverse()]) {
      await page.locator(`${nav} ${selector}`).tap();
      await page.waitForTimeout(900);
      assert.deepEqual(await pair(page), { drop: label, current: label }, "tap " + label);
    }
    // swipe: press on one tab, let go over another
    for (const [from, to] of [[pageTabs[0], pageTabs[2]], [pageTabs[2], pageTabs[1]], [pageTabs[1], pageTabs[0]]]) {
      await page.locator(`${nav} ${from[0]}`).tap();
      await page.waitForTimeout(700);
      const a = await middle(page, from[0]), b = await middle(page, to[0]);
      await page.mouse.move(a.x, a.y); await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up();
      await page.waitForTimeout(900);
      assert.deepEqual(await pair(page), { drop: to[1], current: to[1] }, `swipe ${from[1]} -> ${to[1]}`);
    }
    // the calculator and "more" tabs open panels: tap or swipe, the page stays where it was
    for (const selector of ["[data-open-nutrition]", "#mobileMoreBtn"]) {
      const before = await pair(page);
      await page.locator(`${nav} ${selector}`).tap();
      await page.waitForTimeout(500);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(700);
      assert.deepEqual(await pair(page), before, selector);
    }
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: rapid taps and action panels return to the current page promptly", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    for (const [selector] of [pageTabs[0], pageTabs[2], pageTabs[1], pageTabs[0]]) {
      await page.locator(`${nav} ${selector}`).tap();
    }
    await page.waitForTimeout(380);
    assert.deepEqual(await pair(page), { drop: "Обзор", current: "Обзор" });
    for (const action of ["[data-open-nutrition]", "#mobileMoreBtn"]) {
      await page.locator(`${nav} ${action}`).tap();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(380);
      assert.deepEqual(await pair(page), { drop: "Обзор", current: "Обзор" });
    }
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: a slightly moving finger still taps the intended tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    const target = await middle(page, "[data-open-diary]");
    await page.mouse.move(target.x, target.y);
    await page.mouse.down();
    await page.mouse.move(target.x + 8, target.y + 2, { steps: 3 });
    await page.mouse.up();
    await page.waitForFunction(() => location.hash === "#diary");
    await page.waitForTimeout(500);
    assert.deepEqual(await pair(page), { drop: "Дневник", current: "Дневник" });
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: the lens follows the visible page after rapid changes", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    for (const [selector, label, hash] of [
      ['[data-nav="overview"]', "Обзор", "#home"],
      ['#mobileCatalogNav', "Каталог", "#catalog"],
      ['[data-open-diary]', "Дневник", "#diary"],
      ['[data-nav="overview"]', "Обзор", "#home"]
    ]) {
      await page.locator(`${nav} ${selector}`).tap();
      await page.waitForFunction(expected => location.hash === expected, hash);
      await page.waitForTimeout(480);
      assert.deepEqual(await pair(page), { drop: label, current: label });
    }
    await page.locator(`${nav} #mobileMoreBtn`).tap();
    await page.waitForTimeout(480);
    assert.equal(await page.locator("#mobileMoreMenu").isVisible(), true);
    assert.deepEqual(await pair(page), { drop: "Обзор", current: "Обзор" });
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: action windows open on every first tap", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      await page.locator(`${nav} [data-open-nutrition]`).tap();
      await page.waitForFunction(() => document.querySelector("#nutritionDrawer")?.classList.contains("open"));
      await page.keyboard.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#nutritionDrawer")?.classList.contains("open"));
      await page.locator(`${nav} #mobileMoreBtn`).tap();
      await page.waitForFunction(() => document.querySelector("#mobileMoreMenu")?.getAttribute("aria-hidden") !== "true"
        && getComputedStyle(document.querySelector("#mobileMoreMenu")).display !== "none");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(100);
    }
    const action = await middle(page, "[data-open-nutrition]");
    await page.mouse.move(action.x - 18, action.y);
    await page.mouse.down();
    await page.mouse.move(action.x + 18, action.y, { steps: 5 });
    await page.mouse.up();
    await page.waitForFunction(() => document.querySelector("#nutritionDrawer")?.classList.contains("open"));
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: the drop comes back to the current page when the end of a gesture is lost", async () => {
  await open({}, async page => {
    const a = await middle(page, "#mobileCatalogNav"), b = await middle(page, "[data-open-diary]");
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 8 });
    // the finger is "still down" (pointerup never arrives) while the page moves on
    await page.evaluate(() => { location.hash = "#home"; });
    await page.waitForTimeout(2200);
    assert.deepEqual(await pair(page), { drop: "Обзор", current: "Обзор" });
    await page.mouse.up();
  });
});

test("glass tab bar: all tabs give the drop the same radius; it is rounder only while held", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    const radius = () => page.evaluate(selector => LiquidGlass.glass.get(document.querySelector(selector)).drop.radius, nav);
    for (const [selector] of pageTabs) {
      await page.locator(`${nav} ${selector}`).tap();
      await page.waitForTimeout(900);
      assert.equal(await radius(), 14, selector);
    }
    const a = await middle(page, "#mobileCatalogNav");
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.waitForTimeout(200);
    assert.equal(await radius(), 14, "held (no extra lens generation)");
    await page.mouse.up();
    await page.waitForTimeout(900);
    assert.equal(await radius(), 14, "back at rest");
  });
});

test("glass tab bar: keyboard reaches all five tabs with a visible focus ring", async () => {
  await open({}, async page => {
    await page.locator(`${nav} [data-nav="overview"]`).focus();
    await page.keyboard.press("Shift+Tab");
    const seen = [];
    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press("Tab");
      seen.push(await page.evaluate(selector => {
        const node = document.activeElement, style = getComputedStyle(node);
        return { inside: !!node.closest(selector), width: parseFloat(style.outlineWidth), style: style.outlineStyle };
      }, nav));
    }
    assert.equal(seen.filter(item => item.inside).length, 5, JSON.stringify(seen));
    assert.ok(seen.every(item => item.style !== "none" && item.width >= 2), JSON.stringify(seen));
  });
});

test("glass tab bar: without the script the bar keeps its plain look and still works", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    assert.equal(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), false);
    assert.equal(await tabs(page).count(), 5);
    const bar = await page.locator(nav).evaluate(node => { const style = getComputedStyle(node); return { background: style.backgroundColor, blur: style.backdropFilter }; });
    assert.notEqual(bar.background, "rgba(0, 0, 0, 0)");
    assert.match(bar.blur, /blur/);
    await page.locator(`${nav} [data-nav="overview"]`).tap();
    await page.waitForFunction(() => location.hash === "#home");
    assert.equal(await current(page), "Обзор=page");
  }, { blockGlass: true });
});

// A finger, not the mouse: the browser may take a moving finger for a scroll of its own and cancel the pointer.
async function finger(page, from, to) {
  const session = await page.context().newCDPSession(page);
  const send = (type, ...touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  await send("touchStart", from);
  for (let step = 1; step <= 8; step++) {
    await page.waitForTimeout(12);
    await send("touchMove", { x: from.x + (to.x - from.x) * step / 8, y: from.y + (to.y - from.y) * step / 8 });
  }
  await send("touchEnd");
  await session.detach();
  await page.waitForTimeout(500);
}

test("glass tab bar: a finger swipes and taps sloppily with every material, and still scrolls the page", async () => {
  const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  for (const [name, context, options, reduced] of [
    ["full", {}, {}], ["frost", {}, { query: "?glass=frost" }], ["off", {}, { query: "?glass=off" }],
    ["iPhone user agent", { userAgent: iphone }, {}], ["reduced transparency", {}, {}, true],
    ["forced colors", { forcedColors: "active" }, {}], ["script blocked", {}, { blockGlass: true }]
  ]) {
    await open({ hasTouch: true, isMobile: true, ...context }, async (page, problems) => {
      if (reduced) {
        const session = await page.context().newCDPSession(page);
        await session.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] });
        await page.waitForFunction(selector => document.querySelector(selector).dataset.glassStatus === "off", nav);
      }
      const overview = '[data-nav="overview"]', catalog = "#mobileCatalogNav", diary = "[data-open-diary]";
      const at = async () => [await page.evaluate(() => location.hash), await current(page)];
      for (const [from, to, expected] of [[catalog, diary, ["#diary", "Дневник=page"]], [diary, overview, ["#home", "Обзор=page"]], [overview, catalog, ["#catalog", "Каталог=page"]]]) {
        await finger(page, await middle(page, from), await middle(page, to));
        assert.deepEqual(await at(), expected, `${name}: swipe ${from} -> ${to}`);
      }
      const tap = await middle(page, diary);
      await finger(page, tap, { x: tap.x + 24, y: tap.y + 2 });
      assert.deepEqual(await at(), ["#diary", "Дневник=page"], `${name}: tap that drifts 24 px`);
      await finger(page, await middle(page, catalog), await middle(page, catalog));
      const start = await middle(page, diary), before = await page.evaluate(() => scrollY);
      await finger(page, start, { x: start.x + 6, y: start.y - 260 });
      assert.ok(await page.evaluate(() => scrollY) > before + 50, `${name}: a vertical swipe from the bar scrolls`);
      assert.deepEqual(await at(), ["#catalog", "Каталог=page"], `${name}: and does not navigate`);
      // the blocked script itself is reported by the browser
      assert.deepEqual(options.blockGlass ? problems.filter(text => !text.includes("ERR_FAILED")) : problems, [], name);
    }, options);
  }
});

test("glass tab bar: forced-colors mode skips the effect without errors", async () => {
  await open({ forcedColors: "active" }, async (page, problems) => {
    assert.equal(await page.locator(nav).getAttribute("data-glass"), null);
    assert.equal(await page.locator(nav).evaluate(node => node.classList.contains("lg-host")), false);
    assert.deepEqual(problems, []);
  });
});

test("glass tab bar: hidden on wide screens, shown on tablets narrower than 900 px", async () => {
  for (const [width, display] of [[1024, "none"], [768, "grid"]]) {
    await open({ viewport: { width, height: 900 } }, async (page, problems) => {
      assert.equal(await page.locator(nav).evaluate(node => getComputedStyle(node).display), display, String(width));
      assert.deepEqual(problems, []);
    });
  }
});

// Frost has no engine (Safari, Firefox, ?glass=frost): the current tab is a plate that slides to its place.
const plate = page => page.evaluate(selector => {
  const bar = document.querySelector(selector), style = getComputedStyle(bar, "::before");
  const item = bar.querySelector(":scope > [aria-current]");
  const at = new DOMMatrix(style.transform);
  return {
    shown: style.content !== "none" && Number(style.opacity) === 1,
    off: item ? Math.abs(at.m41 - item.offsetLeft) + Math.abs(at.m42 - item.offsetTop) : null,
    width: item ? Math.abs(parseFloat(style.width) - item.offsetWidth) : null,
    // The site's reduced-motion rule sets every transition to .01ms.
    slides: parseFloat(style.transitionDuration) > .001,
    own: item && getComputedStyle(item).backgroundColor,
    x: at.m41
  };
}, nav);

test("glass tab bar, frost: the plate slides under the current tab and follows a drag", async () => {
  await open({}, async (page, problems) => {
    let state = await plate(page);
    assert.ok(state.shown && state.off < 1 && state.width < 1, JSON.stringify(state));
    assert.equal(state.slides, true);
    assert.equal(state.own, "rgba(0, 0, 0, 0)", "one highlight, not two");
    const start = state.x;
    await tabs(page).nth(2).click();
    await page.waitForTimeout(600);
    state = await plate(page);
    assert.ok(state.off < 1 && state.x > start, JSON.stringify(state));
    const [from, to] = await Promise.all([2, 0].map(index => tabs(page).nth(index).boundingBox()));
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
    await page.waitForTimeout(600);
    const dragged = await plate(page);
    assert.ok(dragged.x < state.x, "the plate is under the pointer before the release: " + JSON.stringify(dragged));
    await page.mouse.up();
    await page.waitForTimeout(600);
    assert.ok((await plate(page)).off < 1);
    assert.deepEqual(problems, []);
  }, { query: "?glass=frost" });
});

test("glass tab bar, frost: reduced motion moves the plate without sliding", async () => {
  await open({ reducedMotion: "reduce" }, async page => {
    await tabs(page).nth(2).click();
    await page.waitForTimeout(100);
    const state = await plate(page);
    assert.ok(state.shown && state.off < 1, JSON.stringify(state));
    assert.equal(state.slides, false);
  }, { query: "?glass=frost" });
});

test("glass tab bar, full: no extra plate under the engine's own", async () => {
  await open({}, async page => {
    assert.equal(await page.locator(nav).evaluate(node => getComputedStyle(node, "::before").content), "none");
  });
});
