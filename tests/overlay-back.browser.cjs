"use strict";

// "Back" (browser button or phone gesture) closes only the top overlay: quick view, calculator, "More" menu or a
// dialog. The screen underneath and its scroll stay, and closing by hand leaves no dead step in the history.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1440, height: 900 } };
const nav = ".mobile-journal-nav";

async function browse(options, callback, start = "/#home") {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage({ locale: "ru-RU", ...options });
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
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
    await page.goto(origin + start, { waitUntil: "load" });
    await page.waitForFunction(() => window.MeloralabNavigation);
    await settle(page);
    await callback(page);
    assert.deepEqual(problems, []);
  } finally {
    await browser.close();
  }
}

const settle = page => page.waitForTimeout(350);
const back = async page => { await page.goBack(); await settle(page); };
const forward = async page => { await page.goForward(); await settle(page); };
const click = async (page, selector) => { await page.locator(selector).first().click(); await settle(page); };
const press = async (page, key) => { await page.keyboard.press(key); await settle(page); };

// What the person sees: the screen, the address and the overlays above it.
const state = page => page.evaluate(() => !document.getElementById("home") ? { screen: "left the site" } : ({
  screen: ["overviewPage", "home", "productDetailPage", "diaryPage", "recipesPage", "teaPage", "sciencePage"]
    .filter(id => !document.getElementById(id).hidden).join(),
  hash: location.hash,
  layers: [
    document.getElementById("modal").classList.contains("show") && "product",
    document.getElementById("nutritionDrawer").classList.contains("open") && "calculator",
    !document.getElementById("mobileMoreMenu").hidden && "more",
    ...[...document.querySelectorAll("dialog[open]")].map(dialog => dialog.id)
  ].filter(Boolean).join()
}));
async function assertState(page, screen, hash, layers = "") {
  assert.deepEqual(await state(page), { screen, hash, layers });
}
const scrollY = page => page.evaluate(() => Math.round(window.scrollY));
async function scrollTo(page, y) {
  await page.evaluate(top => window.scrollTo({ top, behavior: "instant" }), y);
  await settle(page);
}
// A card button that is on screen now, so that clicking it does not scroll the page.
async function openVisibleProduct(page) {
  const key = await page.locator("#products [data-open-product]").evaluateAll(buttons => buttons.find(button => {
    const box = button.getBoundingClientRect();
    return box.top > 120 && box.bottom < window.innerHeight - 120;
  })?.closest("[data-product-key]").dataset.productKey);
  assert.ok(key, "a product is on screen");
  await click(page, '#products [data-product-key="' + key + '"] [data-open-product]');
}
// Overview, then the catalog scrolled down: there is a previous screen to fall back to by mistake.
async function deepInCatalog(page, y = 2500) {
  await click(page, `${nav} #mobileCatalogNav`);
  await page.waitForSelector("#products .product");
  await scrollTo(page, y);
  await assertState(page, "home", "#catalog");
}

for (const [name, layer, open] of [
  ["product quick view", "product", openVisibleProduct],
  ["calculator", "calculator", page => click(page, `${nav} [data-open-nutrition]`)],
  ["More menu", "more", page => click(page, `${nav} #mobileMoreBtn`)]
]) {
  test("phone: back closes the " + name + " and nothing else", async () => {
    await browse(phone, async page => {
      await deepInCatalog(page);
      const y = await scrollY(page);
      await open(page);
      await assertState(page, "home", "#catalog", layer);
      await back(page);
      await assertState(page, "home", "#catalog");
      assert.ok(Math.abs(await scrollY(page) - y) <= 2, "the catalog did not move");
      await back(page);
      await assertState(page, "overviewPage", "#home");
    });
  });
}

test("phone: closing by hand (cross, Escape, outside, tab) leaves no dead step", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page);
    const closers = [
      [openVisibleProduct, page => click(page, "#closeModal")],
      [openVisibleProduct, page => press(page, "Escape")],
      [page => click(page, `${nav} [data-open-nutrition]`), page => click(page, "#drawerClose")],
      [page => click(page, `${nav} [data-open-nutrition]`), page => press(page, "Escape")],
      [page => click(page, `${nav} [data-open-nutrition]`), page => click(page, `${nav} #mobileCatalogNav`)],
      [page => click(page, `${nav} #mobileMoreBtn`), page => click(page, "#mobileMoreClose")],
      [page => click(page, `${nav} #mobileMoreBtn`), page => press(page, "Escape")],
      [page => click(page, `${nav} #mobileMoreBtn`), page => click(page, `${nav} #mobileMoreBtn`)]
    ];
    for (const [open, close] of closers) {
      await open(page);
      await close(page);
      await assertState(page, "home", "#catalog");
      assert.equal(await page.evaluate(() => history.state), null, "the current entry is the screen itself");
    }
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

test("phone: leaving a layer for another screen puts that screen in the layer's place", async () => {
  await browse(phone, async page => {
    await click(page, `${nav} [data-open-diary]`);
    const length = () => page.evaluate(() => history.length);
    const before = await length();
    await click(page, `${nav} #mobileMoreBtn`);
    await click(page, "#mobileScienceLink");
    await assertState(page, "sciencePage", "#science");
    assert.equal(await length(), before + 1, "only the new screen was added, not the menu's entry too");
    await back(page);
    await assertState(page, "diaryPage", "#diary");

    await click(page, `${nav} #mobileCatalogNav`);
    await page.waitForSelector("#products .product");
    await scrollTo(page, 2500);
    await openVisibleProduct(page);
    await click(page, "[data-modal-details]");
    assert.equal((await state(page)).screen, "productDetailPage");
    await back(page);
    await assertState(page, "home", "#catalog");
    assert.ok(await scrollY(page) > 1500, "the catalog position came back");
    await back(page);
    await assertState(page, "diaryPage", "#diary");
    await forward(page);
    await assertState(page, "home", "#catalog");
    await forward(page);
    assert.equal((await state(page)).screen, "productDetailPage");
  });
});

test("phone: with the palette over the More menu, back closes one layer at a time", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page);
    await click(page, `${nav} #mobileMoreBtn`);
    await click(page, "#mobileMoreMenu [data-palette-open]");
    await assertState(page, "home", "#catalog", "more,commandPalette");
    await back(page);
    await assertState(page, "home", "#catalog", "more");
    await back(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

test("direct product link: back closes the calculator and keeps the product", async () => {
  await browse(phone, async page => {
    await click(page, "[data-product-portion]");
    await assertState(page, "productDetailPage", "#product/catalog%3Achicken", "calculator");
    await back(page);
    await assertState(page, "productDetailPage", "#product/catalog%3Achicken");
  }, "/#product/chicken");
});

test("desktop: back closes the compare dialog first, then the side panel", async () => {
  await browse(desktop, async page => {
    await click(page, '#workspaceSidebar [data-workspace="products"]');
    await page.waitForSelector("#products .product");
    await click(page, "#products [data-compare-id] >> nth=0");
    await click(page, "#products [data-compare-id] >> nth=1");
    await click(page, "#products [data-open-product]");
    await click(page, "#comparePanel [data-compare-open]");
    await assertState(page, "home", "#catalog", "product,compareDialog");
    await back(page);
    await assertState(page, "home", "#catalog", "product");
    await back(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

test("desktop: closing the side panel does not pull the scrolled catalog back", async () => {
  await browse(desktop, async page => {
    await click(page, '#workspaceSidebar [data-workspace="products"]');
    await page.waitForSelector("#products .product");
    // Closing the panel widens the grid again, so the browser nudges the offset a little with either control.
    // The first round only warms up the row heights (Firefox lands a few pixels off on it).
    const cross = page => click(page, "#closeModal");
    const ends = [];
    for (const close of [cross, cross, back]) {
      await scrollTo(page, 600);
      await openVisibleProduct(page);
      await scrollTo(page, 3000);
      await close(page);
      await assertState(page, "home", "#catalog");
      ends.push(await scrollY(page));
    }
    assert.ok(Math.abs(ends[1] - 3000) < 300, "cross: still where the person scrolled to, not at 600: " + ends);
    assert.ok(Math.abs(ends[2] - ends[1]) <= 2, "back ends where the cross ends: " + ends);
  });
});

test("palette jump to a product: one back returns, forward goes there again", async () => {
  await browse(desktop, async page => {
    await click(page, '#workspaceSidebar [data-workspace="products"]');
    // Once from a plain screen, once from a product page: the router rewrites the product address there.
    for (const query of ["куриная", "лосось"]) {
      const from = await state(page);
      await press(page, "Control+k");
      await assertState(page, from.screen, from.hash, "commandPalette");
      await page.locator("#commandPalette input").fill(query);
      await press(page, "Enter");
      const to = await state(page);
      assert.equal(to.screen, "productDetailPage");
      assert.notEqual(to.hash, from.hash);
      await back(page);
      assert.deepEqual(await state(page), from);
      await forward(page);
      assert.deepEqual(await state(page), to);
    }
    await back(page);
    assert.equal((await state(page)).screen, "productDetailPage");
    await back(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

// A real traversal takes a few milliseconds; here it is slowed down so that the tap always falls into that gap.
test("phone: a screen chosen while a closed layer is still being given back stays", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page);
    await click(page, `${nav} [data-open-nutrition]`);
    await page.evaluate(async () => {
      const go = history.go.bind(history);
      history.go = delta => { history.go = go; setTimeout(() => go(delta), 100); };
      document.getElementById("drawerClose").click();
      await new Promise(resolve => setTimeout(resolve, 30));
      document.querySelector(".mobile-journal-nav [data-open-diary]").click();
    });
    await settle(page);
    await assertState(page, "diaryPage", "#diary");
    await back(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

test("palette jump from above two layers: one back returns, forward goes there again", async () => {
  await browse(desktop, async page => {
    await click(page, '#workspaceSidebar [data-workspace="products"]');
    await page.waitForSelector("#products .product");
    await click(page, "#products [data-open-product]");
    await press(page, "Control+k");
    await assertState(page, "home", "#catalog", "product,commandPalette");
    await page.locator("#commandPalette input").fill("лосось");
    await press(page, "Enter");
    const to = await state(page);
    assert.equal(to.screen, "productDetailPage");
    await back(page);
    await assertState(page, "home", "#catalog");
    await forward(page);
    assert.deepEqual(await state(page), to);
    await back(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

test("reload with an overlay open keeps the scroll position", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page, 900);
    await click(page, `${nav} #mobileMoreBtn`);
    await page.reload({ waitUntil: "load" });
    await page.waitForTimeout(1000);
    await assertState(page, "home", "#catalog");
    assert.ok(Math.abs(await scrollY(page) - 900) < 100, "scroll after reload: " + await scrollY(page));
  });
});

test("reload with an overlay open does not leave a dead step", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page);
    await click(page, `${nav} [data-open-nutrition]`);
    await page.reload({ waitUntil: "load" });
    await settle(page);
    await assertState(page, "home", "#catalog");
    await back(page);
    await assertState(page, "overviewPage", "#home");
  });
});

// Safari and Firefox differ from Chrome when a layer gives its history entry back. Both differences are imitated
// here, so that the Chrome run keeps guarding them.
test("the focus survives a history step that drops it, as in Safari and Firefox", async () => {
  await browse(desktop, async page => {
    await click(page, '#workspaceSidebar [data-workspace="products"]');
    await page.waitForSelector("#products .product");
    await openVisibleProduct(page);
    await page.evaluate(() => {
      const go = history.go.bind(history);
      history.go = steps => { go(steps); document.activeElement.blur(); };
    });
    await press(page, "Escape");
    assert.equal(await page.evaluate(() => document.activeElement.matches("#products [data-open-product]")), true);
  });
});

test("a page chosen while the closed layer's entry is still being given back stays", async () => {
  await browse(phone, async page => {
    await deepInCatalog(page);
    await click(page, `${nav} #mobileMoreBtn`);
    await page.evaluate(() => {
      const go = history.go.bind(history);
      // The scanner sets the hash as soon as its answer is there, which can be before the traversal lands.
      history.go = steps => { history.go = go; go(steps); location.hash = "#about"; };
    });
    await press(page, "Escape");
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => location.hash), "#about");
    await back(page);
    await assertState(page, "home", "#catalog");
  });
});
