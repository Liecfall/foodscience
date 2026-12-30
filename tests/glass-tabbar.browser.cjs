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

async function open(contextOptions, callback, { blockGlass = false } = {}) {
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
    await page.goto(origin + "/#catalog", { waitUntil: "load" });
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

test("glass tab bar: a finger that drifts while it taps still gets its tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    // Real touch events: a finger that moves gets no click from the browser, and sideways scrolling would cancel it.
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    const drift = async (selector, dx, dy) => {
      const from = await middle(page, selector);
      await touch("touchStart", from);
      for (let step = 1; step <= 4; step++) await touch("touchMove", { x: from.x + dx * step / 4, y: from.y + dy * step / 4 });
      await touch("touchEnd");
      await page.waitForTimeout(500);
    };
    for (const [selector, label] of [["[data-open-diary]", "Дневник"], ['[data-nav="overview"]', "Обзор"], ["#mobileCatalogNav", "Каталог"]]) {
      await drift(selector, 6, -24);
      assert.deepEqual(await pair(page), { drop: label, current: label });
    }
    await drift('[data-nav="overview"]', 0, -150); // slid off the bar: nothing happens
    assert.deepEqual(await pair(page), { drop: "Каталог", current: "Каталог" });
    await drift("#mobileMoreBtn", 4, 22); // a panel opens once, it does not open and shut
    assert.equal(await page.locator("#mobileMoreMenu").isVisible(), true);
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

test("glass tab bar: the pill and the lens are one capsule on every tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    const radius = () => page.evaluate(selector => LiquidGlass.glass.get(document.querySelector(selector)).drop.radius, nav);
    const capsule = await page.locator(`${nav} [data-nav="overview"]`).evaluate(item => item.offsetHeight / 2);
    // The radius comes from a measured box: on Linux it can read 25.99999 for 26.
    const fits = async label => { const got = await radius(); assert.ok(Math.abs(got - capsule) < 0.1, label + ": radius " + got + ", capsule " + capsule); };
    for (const [selector] of pageTabs) {
      await page.locator(`${nav} ${selector}`).tap();
      await page.waitForTimeout(900);
      await fits(selector);
    }
    const a = await middle(page, "#mobileCatalogNav");
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.waitForTimeout(200);
    await fits("held");
    await page.mouse.up();
    await page.waitForTimeout(900);
    await fits("back at rest");
  });
});

test("glass tab bar: the drop is a lens that lifts under a finger, follows it and settles on the current tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    const lens = () => page.evaluate(selector => {
      const el = document.querySelector(selector), controller = LiquidGlass.glass.get(el), box = controller.drop.el.getBoundingClientRect();
      return { lifted: controller.drop.lifted, held: Boolean(controller.p), on: controller.on, x: box.x + box.width / 2 };
    }, nav);
    const a = await middle(page, '[data-nav="overview"]'), b = await middle(page, "#mobileCatalogNav");
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.waitForTimeout(400);
    assert.equal((await lens()).lifted, true, "lifted while held");
    const between = a.x + (b.x - a.x) * 0.5;
    await page.mouse.move(between, a.y, { steps: 6 });
    await page.waitForTimeout(400);
    assert.ok(Math.abs((await lens()).x - between) < 12, "the lens is under the finger, between two tabs");
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const after = await lens();
    assert.deepEqual([after.lifted, after.held], [false, false], "let go");
    const current = await page.evaluate(selector => [...document.querySelector(selector).children].findIndex(item => item.hasAttribute("aria-current")), nav);
    assert.equal(after.on, current, "rests on the current tab");
  });
});

test("glass tab bar: where the lens bends the real page, nothing on the bar fences the page off", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    const style = await page.evaluate(selector => {
      const node = document.querySelector(selector);
      return { lens: node.dataset.glassLens, blur: getComputedStyle(node).backdropFilter };
    }, nav);
    assert.deepEqual(style, { lens: "live", blur: "none" });
  });
});

test("glass tab bar: a tab that only opens a dialog gets the lens back to the current tab", async () => {
  await open({ hasTouch: true, isMobile: true }, async page => {
    await page.locator(`${nav} #mobileMoreBtn`).tap();
    await page.waitForTimeout(1200);
    assert.deepEqual(await pair(page), { drop: "Каталог", current: "Каталог" });
    assert.equal(await page.evaluate(selector => LiquidGlass.glass.get(document.querySelector(selector)).on, nav), 1);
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

const openMore = async page => {
  await page.locator(`${nav} #mobileMoreBtn`).tap();
  await page.waitForTimeout(300);
};

test("glass menu: the panel is see-through glass, its entries keep their boxes and there is no loupe", async () => {
  await open({ hasTouch: true, isMobile: true }, async (page, problems) => {
    await openMore(page);
    const look = await page.evaluate(() => {
      const menu = document.querySelector("#mobileMoreMenu"), entry = menu.querySelector(".mobile-more-entry");
      return {
        pane: !!menu.querySelector(":scope > .lg-pane"), menu: getComputedStyle(menu).backgroundColor, position: getComputedStyle(menu).position,
        entry: getComputedStyle(entry).backgroundColor, loupes: menu.querySelectorAll(".lg-drop, .lg-ink").length
      };
    });
    assert.deepEqual(look, { pane: true, menu: "rgba(0, 0, 0, 0)", position: "fixed", entry: "rgba(255, 255, 255, 0.42)", loupes: 0 });
    await page.locator('#mobileMoreMenu [data-workspace="lab"]').tap();
    await page.waitForFunction(() => location.hash.startsWith("#lab") && document.querySelector("#mobileMoreMenu").hidden);
    assert.deepEqual(problems, []);
  });
});

test("glass menu: it scrolls in a low window, and without the library it is the plain panel", async () => {
  for (const blockGlass of [false, true]) {
    // 300px high: at 375 the three-column menu of a sideways phone shows every entry without scrolling.
    await open({ hasTouch: true, isMobile: true, viewport: { width: 667, height: 300 } }, async page => {
      await openMore(page);
      const scroller = page.locator("#mobileMoreMenu .mobile-more-scroll");
      assert.ok(await scroller.evaluate(node => node.scrollHeight > node.clientHeight));
      await page.locator('#mobileMoreMenu [href="#about"]').scrollIntoViewIfNeeded();
      assert.ok(await scroller.evaluate(node => node.scrollTop > 0));
      assert.equal(await page.locator("#mobileMoreMenu > .lg-pane").count(), blockGlass ? 0 : 1);
    }, { blockGlass });
  }
});
