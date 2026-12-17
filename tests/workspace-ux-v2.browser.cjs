"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, callback) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function go(page, hash) {
  await page.goto(origin + hash, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
}

test("product routes accept plain, canonical and broken ids", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    assert.equal(await page.evaluate(() => location.hash), "#product/catalog%3Achicken");
    assert.equal(await page.locator(".product-tab").count(), 6);
    assert.match(await page.locator("#productPageTitle").innerText(), /Куриная грудка/);

    await go(page, "/#product/catalog%3Achicken");
    assert.equal(await page.locator(".product-tab").count(), 6);

    await go(page, "/#product/unknown-thing");
    assert.equal(await page.evaluate(() => location.hash), "#product/unknown-thing");
    assert.match(await page.locator("#productPageBody").innerText(), /Продукт не найден/);

    await go(page, "/#product/%E0%A4%A");
    assert.equal(await page.evaluate(() => location.hash), "#product/%E0%A4%A");
    assert.match(await page.locator("#productPageBody").innerText(), /Продукт не найден/);
  });
});

test("every one of the 345 product ids opens in quick and full detail views, aliases included", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    const failures = await page.evaluate(() => {
      const failures = [];
      for (const [id, , , ru] of window.MELORALAB_FOODS) {
        window.openProduct('catalog:' + id);
        if (document.querySelector('#modalTitle')?.textContent !== ru) failures.push('quick:' + id);
        window.closeProduct();
        window.MeloraProductPage.open(id, { keepHash: true });
        if (document.querySelector('#productPageTitle')?.textContent !== ru || !document.querySelector('.product-actions')) failures.push('full:' + id);
      }
      return failures;
    });
    assert.deepEqual(failures, []);
  });
});

test("routes show one screen on direct load, reload and browser history", async () => {
  await browse({ viewport: { width: 390, height: 844 } }, async page => {
    for (const [hash, selector] of [["#diary", "#diaryPage"], ["#recipes", "#recipesPage"], ["#tea", "#teaPage"], ["#label", "#home"], ["#about", "#home"], ["#home", "#overviewPage"], ["#product/minced_beef", "#productDetailPage"]]) {
      await go(page, "/" + hash);
      await page.reload({ waitUntil: "domcontentloaded" });
      assert.equal(await page.locator(selector).evaluate(node => node.hidden), false, hash);
      assert.equal(await page.locator("#home, #overviewPage, #productDetailPage, #diaryPage, #recipesPage, #teaPage").evaluateAll(nodes => nodes.filter(node => !node.hidden).length), 1, hash);
    }
    await page.locator("header .brand").click();
    assert.equal(await page.locator("#productDetailPage").evaluate(node => node.hidden), true);
    assert.equal(await page.locator("#overviewPage").evaluate(node => node.hidden), false);
    await page.goBack();
    assert.match(await page.locator("#productPageTitle").innerText(), /Фарш говяжий/);
    await page.goForward();
    assert.equal(await page.locator('#overviewPage').evaluate(node => node.hidden), false);
    await go(page, "/?auth=recovery#diary");
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await page.evaluate(() => location.search), '?auth=recovery');
    assert.equal(await page.locator('#diaryPage').evaluate(node => node.hidden), false);
  });
});

test("unknown product clears stale actions and opening a known product recovers", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    await page.evaluate(() => { location.hash = "#product/unknown-thing"; });
    await page.waitForTimeout(100);
    assert.equal(await page.locator(".product-actions button").count(), 0);
    await page.evaluate(() => { location.hash = "#product/cheese_gouda"; });
    await page.waitForTimeout(100);
    assert.match(await page.locator("#productPageTitle").innerText(), /Гауда/);
  });
});

test("product processing and storage remain text when data contains markup", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.route("**/food-data.js*", async route => {
      const source = await fs.readFile(path.join(root, "food-data.js"), "utf8");
      await route.fulfill({ contentType: "text/javascript", body: source.replace("window.MELORALAB_FOODS=foods;", 'foods[0][13]="<strong data-untrusted>storage</strong>";foods[0][15]="<strong data-untrusted>processing</strong>";window.MELORALAB_FOODS=foods;') });
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await go(page, "/#product/chicken");
    assert.equal(await page.locator('#ppanel-overview [data-untrusted]').count(), 0);
    assert.match(await page.locator('#ppanel-overview').innerText(), /<strong data-untrusted>/);
  });
});

test("unknown product stays missing after language switch and is never pushed by the API", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/unknown-thing");
    await page.locator('#workspaceSidebar [data-workspace="language"]').click();
    assert.match(await page.locator('#productPageTitle').innerText(), /nicht gefunden/i);
    assert.equal(await page.locator('.product-actions').count(), 0);
    const before = await page.evaluate(() => history.length);
    await page.evaluate(() => window.MeloraProductPage.open('missing-product'));
    assert.equal(await page.evaluate(() => history.length), before);
    assert.equal(await page.evaluate(() => location.hash), '#product/unknown-thing');
  });
});

test("small-screen table and header controls have 44px targets without page overflow", async () => {
  await browse({ viewport: { width: 320, height: 700 } }, async page => {
    await go(page, "/#catalog");
    if (!await page.locator('#catalogOptions').evaluate(node => node.open)) await page.locator('#catalogOptions summary').click();
    await page.locator('#catalogViewTable').click();
    const sizes = await page.locator('header .calculator-nav, header .account-btn, #productsTableWrap .favorite-btn, #productsTableWrap .compare-mini').evaluateAll(nodes => nodes.slice(0, 4).map(node => ({ width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height })));
    assert.equal(sizes.length, 4);
    for (const size of sizes) { assert.ok(size.width >= 44, JSON.stringify(size)); assert.ok(size.height >= 44, JSON.stringify(size)); }
    const scrollX = await page.evaluate(() => { scrollTo(9999, scrollY); return window.scrollX; });
    assert.equal(scrollX, 0);
  });
});

test("workspace routes and overlays remain usable at 320, 390, 768 and 1440px", async () => {
  for (const width of [320, 390, 768, 1440]) {
    await browse({ viewport: { width, height: 800 } }, async page => {
      await go(page, "/#product/cheese_gouda");
      assert.equal(await page.locator('#productDetailPage').evaluate(node => node.hidden), false);
      await page.locator('#productPageTitle').evaluate(node => node.focus());
      assert.notEqual(await page.locator('#productPageTitle').evaluate(node => getComputedStyle(node).outlineStyle), 'none');
      await go(page, "/#diary");
      assert.equal(await page.locator('#diaryPage').evaluate(node => node.hidden), false);
      await go(page, "/#recipes");
      assert.equal(await page.locator('#recipesPage').evaluate(node => node.hidden), false);
      await go(page, "/#tea");
      assert.equal(await page.locator('#teaPage').evaluate(node => node.hidden), false);
      await page.locator(width < 900 ? 'header .calculator-nav' : '#workspaceSidebar [data-workspace="calculator"]').click();
      assert.equal(await page.locator('#nutritionDrawer').evaluate(node => node.classList.contains('open')), true);
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#nutritionDrawer').evaluate(node => node.classList.contains('open')), false);
      if (width < 900) {
        await page.locator('#mobileMoreBtn').click();
        assert.equal(await page.locator('#mobileMoreBtn').getAttribute('aria-expanded'), 'true');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#mobileMoreBtn').getAttribute('aria-expanded'), 'false');
      }
      assert.equal(await page.evaluate(() => { scrollTo(9999, scrollY); return scrollX; }), 0);
    });
  }
});

test("quick panel to full page and back keeps the catalogue context", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    await page.locator("#search").fill("Lachs");
    await page.waitForTimeout(400);
    const cards = await page.locator("#products .product").count();
    assert.ok(cards >= 1);
    await page.locator("#products .product").first().click();
    await page.locator("[data-modal-details]").click();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => location.hash.startsWith("#product/")), true);
    await page.locator("#productBack").click();
    await page.waitForTimeout(600);
    assert.equal(await page.locator("#search").inputValue(), "Lachs");
    assert.equal(await page.locator("#products .product").count(), cards);
  });
});

test("browser Back restores catalog query, category, favorites, sort, view and focus", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#catalog");
    await page.locator('#products .product[data-id="chicken"] .favorite-btn').click();
    await page.locator('#catalogOptions summary').click();
    await page.locator('#categoryGrid [data-jump="meat"]').click();
    await page.locator('#favoritesToggle').click();
    await page.locator('#catalogSort').selectOption('protein');
    await page.locator('#search').fill('куриная');
    if (!await page.locator('#catalogOptions').evaluate(node => node.open)) await page.locator('#catalogOptions summary').click();
    await page.locator('#catalogViewTable').click();
    await page.locator('#productsTableWrap tr[data-product-key="catalog:chicken"] .table-open').click();
    await page.locator('[data-modal-details]').click();
    await page.goBack();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#search').inputValue(), 'куриная');
    assert.equal(await page.locator('#catalogSort').inputValue(), 'protein');
    assert.equal(await page.locator('#favoritesToggle').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#categoryGrid [data-jump="meat"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#catalogViewTable').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#productsTableWrap tr[data-product-key="catalog:chicken"]').count(), 1);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('[data-product-key]')?.dataset.productKey), 'catalog:chicken');
  });
});

test("favourite and compare keep the open tab and move focus", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    await page.locator(".product-actions [data-favorite-key]").click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "micronutrients");
    assert.equal(await page.locator(".product-actions [data-favorite-key]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-favorite-key")), true);

    await page.locator(".product-actions [data-compare-id]").click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "micronutrients");
    assert.equal(await page.locator(".product-actions [data-compare-id]").getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-compare-id")), true);
  });
});

test("language switch keeps the product and its tab", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    await page.locator('.product-tab[data-tab="micronutrients"]').click();
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    await page.waitForTimeout(500);
    assert.match(await page.locator("#productPageTitle").innerText(), /Hähnchenbrust/);
    assert.equal(await page.locator('.product-tab[aria-selected="true"]').getAttribute("data-tab"), "micronutrients");
    assert.match(await page.locator('.product-tab[aria-selected="true"]').innerText(), /Vitamine und Mineralstoffe/);
  });
});

test("table view favourite, sidebar compare and history work", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    if (!await page.locator("#catalogOptions").evaluate(node => node.open)) await page.locator("#catalogOptions summary").click();
    await page.locator("#catalogViewTable").click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#productsTableWrap tbody tr").count(), 335);
    await page.locator("#productsTableWrap .favorite-btn").first().click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#productsTableWrap .favorite-btn").first().getAttribute("aria-pressed"), "true");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-favorite-key")), true);

    await page.locator('#workspaceSidebar .workspace-link[data-workspace="compare"]').click();
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => location.hash), "#catalog");
    assert.equal(await page.locator('#workspaceSidebar [data-workspace="products"]').getAttribute('aria-current'), 'page');

    await page.evaluate(() => window.MeloraProductPage.open("chicken"));
    await page.waitForTimeout(400);
    await page.evaluate(() => window.MeloralabNavigation.openDiary());
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => location.hash), "#diary");
    await page.goBack();
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => location.hash), "#product/catalog%3Achicken");
    assert.equal(await page.locator("#productDetailPage").evaluate(node => node.hidden), false);
  });
});

test("dashboard history is deduplicated and capped", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => sessionStorage.removeItem("melora-recent-views-v1"));
    for (const id of ["chicken", "egg", "chicken", "salmon"]) {
      await page.evaluate(key => window.MeloraProductPage.open(key), id);
      await page.waitForTimeout(200);
    }
    await page.evaluate(() => window.MeloralabNavigation.showOverview());
    await page.waitForTimeout(500);
    const names = await page.locator("#overviewRecent .overview-tile-name").allInnerTexts();
    assert.equal(names.length, 3);
    assert.equal(new Set(names).size, 3);
  });
});

test("recent products remain isolated when mock account scope changes away from dashboard", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => {
      window.MeloralabAccountSync.getState = () => ({ scope: "account-A" });
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
      window.MeloraProductPage.open("chicken");
      window.MeloralabAccountSync.getState = () => ({ scope: "account-B" });
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
      window.MeloraProductPage.open("salmon");
      window.MeloraOverview.show();
    });
    assert.deepEqual(await page.locator("#overviewRecent .overview-tile-name").allInnerTexts(), ["Лосось"]);
    await page.evaluate(() => {
      window.MeloralabAccountSync.getState = () => ({ scope: null });
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
      window.MeloraProductPage.open("egg");
      window.MeloraOverview.show();
    });
    assert.deepEqual(await page.locator("#overviewRecent .overview-tile-name").allInnerTexts(), ["Яйцо куриное"]);
  });
});

test("dashboard favorites update after removal and create dish opens the editor", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => window.MeloraProductPage.open("chicken"));
    await page.locator(".product-actions [data-favorite-key]").click();
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click();
    assert.equal(await page.locator("#overviewFavorites [data-recent-key]").count(), 1);
    await page.locator("#overviewFavorites [data-recent-key]").click();
    await page.locator("#modalContent [data-favorite-key]").click();
    await page.locator("#closeModal").click();
    assert.equal(await page.locator("#overviewFavorites [data-recent-key]").count(), 0);
    await page.locator("#overviewDishes [data-create-dish]").click();
    assert.equal(await page.locator("#recipesPage").evaluate(node => node.hidden), false);
    assert.equal(await page.locator("#dishBuilder").evaluate(node => node.hidden), false);
  });
});

test("history keeps 12 entries and shows 6 tiles", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => sessionStorage.removeItem("melora-recent-views-v1"));
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    const keys = await page.evaluate(() => [...document.querySelectorAll("#products [data-product-key]")].slice(0, 13).map(node => node.dataset.productKey));
    assert.equal(keys.length, 13);
    for (const key of keys) {
      await page.evaluate(value => window.MeloraProductPage.open(value), key);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => window.MeloralabNavigation.showOverview());
    await page.waitForTimeout(400);
    const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem("melora-recent-views-v1") || "[]"));
    assert.equal(stored.length, 12);
    assert.equal(await page.locator("#overviewRecent .overview-tile").count(), 6);
  });
});

test("history survives reload and resets when the account scope changes", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.evaluate(() => sessionStorage.removeItem("melora-recent-views-v1"));
    for (const id of ["chicken", "egg", "salmon"]) {
      await page.evaluate(key => window.MeloraProductPage.open(key), id);
      await page.waitForTimeout(120);
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(600);
    await page.evaluate(() => window.MeloralabNavigation.showOverview());
    await page.waitForTimeout(300);
    assert.equal(await page.locator("#overviewRecent .overview-tile").count(), 3);

    await page.evaluate(() => { window.MeloralabAccountSync = { getState: () => ({ scope: "profile-a" }) }; });
    await page.evaluate(() => window.MeloralabNavigation.showOverview());
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.MeloralabAccountSync = { getState: () => ({ scope: "profile-b" }) };
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
    });
    await page.waitForTimeout(400);
    const stored = await page.evaluate(() => sessionStorage.getItem("melora-recent-views-v1"));
    assert.ok(!stored || JSON.parse(stored).length === 0);
    assert.equal(await page.locator("#overviewRecent .overview-tile").count(), 0);
  });
});

test("auth callback hash is ignored by the router", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#product/chicken");
    assert.equal(await page.locator("#productDetailPage").evaluate(node => node.hidden), false);
    await page.evaluate(() => { location.hash = "#access_token=test-token&type=recovery"; });
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => location.hash), "#access_token=test-token&type=recovery");
    assert.equal(await page.locator("#productDetailPage").evaluate(node => node.hidden), false);
  });
});

test("closing tea returns to the catalogue with the matching url and navigation", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await go(page, "/#tea");
    await page.waitForTimeout(400);
    await page.locator("#teaBack").click();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => location.hash), "#catalog");
    assert.equal(await page.locator("#home").evaluate(node => node.hidden), false);
    const active = await page.locator('#workspaceSidebar [data-workspace="products"]').evaluate(node => node.getAttribute("aria-current") === "page" || node.classList.contains("active"));
    assert.equal(active, true);
  });
});

test("recipe sync status is hidden by default and follows sync events", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="recipes"]').click();
    await page.waitForTimeout(300);
    const before = await page.locator("#dishSyncStatus").evaluate(node => ({ hidden: node.hidden, text: node.textContent }));
    assert.equal(before.hidden, true);
    await page.evaluate(() => {
      localStorage.setItem("melora-dishes-sync-v1", "1");
      window.dispatchEvent(new CustomEvent("meloralab:sync-state", { detail: { datasets: { dishes: "synced" }, conflicts: [] } }));
    });
    await page.waitForTimeout(200);
    assert.equal(await page.locator("#dishSyncStatus").evaluate(node => node.hidden), false);
    assert.match(await page.locator("#dishSyncStatus").innerText(), /Сохранено в аккаунте/);
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("meloralab:sync-state", { detail: { datasets: { dishes: "conflict" }, conflicts: [] } })));
    await page.waitForTimeout(200);
    assert.match(await page.locator("#dishSyncStatus").innerText(), /Требуется разрешить конфликт/);
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("meloralab:sync-state", { detail: { datasets: { dishes: "conflict" }, conflicts: [] } })));
    await page.waitForTimeout(300);
    assert.match(await page.locator("#dishSyncStatus").innerText(), /Konflikt/);
  });
});


test("homepage title and brand introduction survive localization and science navigation", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    await page.locator("#overviewPage").waitFor({ state: "visible" });
    assert.equal(await page.title(), "MELORA (MeloraLab) — энциклопедия продуктов и пищевой науки");
    assert.equal(await page.locator('#overviewPage [data-t="overviewIntro"]').innerText(), "MELORA — энциклопедия продуктов и пищевой науки на русском и немецком.");
    await go(page, "/#science");
    await page.locator("#sciencePage").waitFor({ state: "visible" });
    assert.notEqual(await page.title(), "MELORA (MeloraLab) — энциклопедия продуктов и пищевой науки");
    await go(page, "/#home");
    assert.equal(await page.title(), "MELORA (MeloraLab) — энциклопедия продуктов и пищевой науки");
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="language"]').click();
    assert.equal(await page.title(), "MELORA (MeloraLab) — Lebensmittellexikon");
    assert.equal(await page.locator('#overviewPage [data-t="overviewIntro"]').innerText(), "MELORA — Lexikon für Lebensmittel und Lebensmittelwissenschaft auf Deutsch und Russisch.");
  });
});

test("localized metadata follows the saved language without creating another canonical URL", async () => {
  await browse({ viewport: { width: 1280, height: 900 } }, async page => {
    const description = page.locator('meta[name="description"]');
    const ru = await description.getAttribute("content");
    const toggle = page.locator('#workspaceSidebar [data-workspace="language"]');
    await toggle.click();
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("lang"), "de");
    assert.match(await description.getAttribute("content"), /Nährwerte/);
    assert.equal(await page.locator('meta[property="og:locale"]').getAttribute("content"), "de_DE");
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute("content"), await page.title());
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), "https://meloralab.de/");
    await toggle.click();
    assert.equal(await description.getAttribute("content"), ru);
  });
});

test("deep catalog navigation restores a visible product after offscreen cards are laid out", async () => {
  await browse({ viewport: { width: 390, height: 844 } }, async page => {
    await go(page, "/#catalog");
    await page.evaluate(async () => {
      for (let i = 0; i < 42; i++) {
        window.scrollBy({ top: 680, behavior: "instant" });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
    });
    const key = await page.locator("#products .product-open").evaluateAll(buttons =>
      buttons.find(button => {
        const top = button.getBoundingClientRect().top;
        return top > 150 && top < 690;
      })?.closest("[data-product-key]").dataset.productKey
    );
    assert.ok(key);
    const button = page.locator('#products [data-product-key="' + key + '"] .product-open');
    await button.click();
    await page.locator("[data-modal-details]").click();
    await page.waitForSelector("#productDetailPage:visible");
    await page.goBack();
    await page.waitForSelector("#products .product-open:focus");
    const box = await button.boundingBox();
    assert.ok(box.y > 60 && box.y + box.height < 775, "returned product must be in view");
    assert.ok(await button.evaluate(node => node === document.activeElement));
  });
});

test("catalog prioritizes the first grid image without preloading stale results", async () => {
  await browse({ viewport: { width: 390, height: 844 } }, async page => {
    const hints = page.locator('link[rel="preload"][as="image"]');
    const requests = [];
    page.on("request", request => {
      if (/\/(chicken|egg)\.svg$/.test(request.url())) requests.push(request.url());
    });
    await page.reload();
    assert.equal(await hints.count(), 0);
    assert.deepEqual(requests, []);
    await page.goto(origin + "/#catalog");
    await page.reload({ waitUntil: "domcontentloaded" });
    const images = page.locator("#products .product-art");
    const first = images.first();
    assert.equal(await images.count(), 335);
    assert.equal(await first.getAttribute("loading"), "eager");
    assert.equal(await first.getAttribute("fetchpriority"), "high");
    assert.equal(await hints.first().getAttribute("href"), await first.getAttribute("src"));
    assert.equal(await images.last().getAttribute("loading"), "lazy");
    await page.locator("#search").fill("Apfel");
    requests.length = 0;
    await page.reload();
    assert.equal(await hints.count(), 0);
    assert.deepEqual(requests, []);
    assert.equal(await page.locator("#search").inputValue(), "Apfel");
    assert.equal(await first.getAttribute("fetchpriority"), "high");
    await page.locator("#search").fill("");
    await page.locator("#catalogOptions summary").click();
    await page.locator("#catalogViewTable").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await hints.count(), 0);
    assert.ok(await page.locator("#productsTableWrap").isVisible());
    await page.evaluate(() => {
      localStorage.removeItem("melora-catalog-view-v1");
      localStorage.setItem("foodlab-user:test:foodlab-favorites-v1", "{}");
    });
    await page.reload();
    assert.equal(await hints.count(), 0);
    assert.equal(await images.count(), 335);
  });
});

test("the localized catalog row survives startup and matches the live renderer", async () => {
  await browse({ viewport: { width: 390, height: 844 } }, async page => {
    await page.goto(origin + "/#catalog");
    for (const lang of ["ru", "de"]) {
      await page.evaluate(lang => localStorage.setItem("foodlab-lang", lang), lang);
      let resume;
      const gate = new Promise(resolve => { resume = resolve; });
      await page.route("**/script.js*", async route => {
        await gate;
        await route.fallback();
      }, { times: 1 });
      await page.reload({ waitUntil: "commit" });
      try {
        await page.waitForSelector("#firstExplorer");
        await page.waitForSelector("#mobileCatalogNav");
        assert.equal(await page.locator("#products .product:visible").count(), 4);
        assert.equal(await page.locator("#products .product:visible").first().getAttribute("lang"), lang);
        await page.evaluate(() => {
          window.starter = [...document.querySelectorAll("#products .product")].filter(card => card.lang === document.documentElement.lang);
          window.labels = () => ["#catalogTitle", "#count", "#favoritesToggle", ".mobile-journal-nav", "#langBtn"]
            .map(selector => document.querySelector(selector).innerText).concat(document.querySelector("#search").placeholder);
          window.before = window.labels();
        });
      } finally {
        resume();
      }
      await page.waitForLoadState("domcontentloaded");
      assert.equal(await page.locator("#products .product").count(), 335);
      assert.equal(await page.locator("#firstExplorer, #catalog[inert]").count(), 0);
      assert.ok(await page.evaluate(() => window.starter.every((card, i) => card === document.querySelector("#products").children[i])));
      assert.deepEqual(await page.evaluate(() => window.labels()), await page.evaluate(() => window.before));
      await page.locator("#products .product-open").first().click();
      await page.waitForSelector("[data-modal-details]:visible");
    }
  });
});
