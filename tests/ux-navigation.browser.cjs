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


const screens = "#home, #overviewPage, #productDetailPage, #diaryPage, #recipesPage, #teaPage, #sciencePage";
async function assertScreen(page, target) {
  await page.waitForFunction(id => !document.querySelector(id).hidden, target);
  assert.deepEqual(await page.locator(screens).evaluateAll(nodes => nodes.filter(node => !node.hidden).map(node => "#" + node.id)), [target]);
  assert.equal(await page.getByRole("main").count(), 1);
}
async function more(page, action) {
  await page.locator("#mobileMoreBtn").click();
  await page.locator("#mobileMoreMenu " + action).click();
  assert.equal(await page.locator("#mobileMoreMenu").isVisible(), false);
  assert.equal(await page.locator("#mobileMoreBtn").getAttribute("aria-expanded"), "false");
}
test("mobile navigation, direct knowledge URLs and history expose only one screen", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    await assertScreen(page, "#overviewPage");
    await page.locator("#mobileMoreBtn").click();
    assert.match(await page.locator("#mobileScienceLink").innerText(), /Наука о пище/);
    await page.locator("#mobileScienceLink").click();
    await assertScreen(page, "#sciencePage");
    assert.equal(await page.locator("#mobileMoreMenu").isVisible(), false);
    assert.equal(await page.locator(".science-destinations a").count(), 4);
    const category = await page.locator(".science-cat").first().getAttribute("data-science-category");
    await page.locator(".science-cat").first().click();
    await page.locator("[data-science-filter-cat]").waitFor();
    assert.equal(await page.locator("[data-science-filter-cat]").inputValue(), category);
    await page.goBack();
    await page.locator(".science-destinations").waitFor();
    assert.equal(await page.locator("#mobileMoreBtn").getAttribute("aria-current"), "page");
    assert.equal(await page.locator("#mobileScienceLink").getAttribute("aria-current"), "page");
    assert.equal(await page.evaluate(() => (document.querySelector("#sciencePage").compareDocumentPosition(document.querySelector("footer")) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0), true);
    await more(page, '[data-workspace="lab"]');
    await assertScreen(page, "#sciencePage");
    assert.equal(await page.evaluate(() => location.hash), "#lab");
    await page.locator("#mobileCatalogNav").click();
    await assertScreen(page, "#home");
    assert.equal(await page.locator("#mobileCatalogNav").getAttribute("aria-current"), "page");
    await page.goBack();
    await assertScreen(page, "#sciencePage");
    assert.equal(await page.evaluate(() => location.hash), "#lab");
    await page.goForward();
    await assertScreen(page, "#home");
    await page.locator('.mobile-journal-nav [data-nav="overview"]').click();
    await page.locator('#overviewQuick [data-nav="recipes"]').click();
    assert.equal(await page.locator('.mobile-journal-nav [data-nav="overview"]').getAttribute("aria-current"), "location");
    await assertScreen(page, "#recipesPage");
    await more(page, '[data-workspace="science"]');
    await assertScreen(page, "#sciencePage");
    await page.goto(origin + "/#science/allergens");
    await page.reload({ waitUntil: "domcontentloaded" });
    await assertScreen(page, "#sciencePage");
    await page.locator('#langBtn').click();
    assert.match(await page.locator("#sciencePage h1").innerText(), /Allergene/);
    await more(page, '[data-workspace="lab"]');
    await assertScreen(page, "#sciencePage");
    await page.locator('#langBtn').click();
    assert.equal(await page.evaluate(() => document.documentElement.lang), "ru");
    await page.locator(".mobile-journal-nav [data-open-diary]").click();
    await assertScreen(page, "#diaryPage");
    assert.equal(await page.locator(".mobile-journal-nav [data-open-diary]").getAttribute("aria-current"), "page");
  });
});
test("desktop switches freely between science, lab, catalog, recipes and diary", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    for (const [section, screen] of [["science", "#sciencePage"], ["lab", "#sciencePage"], ["recipes", "#recipesPage"], ["science", "#sciencePage"], ["diary", "#diaryPage"], ["lab", "#sciencePage"], ["products", "#home"], ["overview", "#overviewPage"]]) {
      await page.locator('#workspaceSidebar .workspace-link[data-workspace="' + section + '"]').click();
      await assertScreen(page, screen);
      assert.equal(await page.locator('#workspaceSidebar .workspace-link[data-workspace="' + section + '"]').getAttribute("aria-current"), "page");
      assert.equal(await page.locator("#workspaceSidebar [aria-current=page]").count(), 1);
    }
    await page.locator('#workspaceSidebar [data-workspace="compare"]').click();
    assert.equal(await page.locator("#compareStartHint").isVisible(), true);
    assert.equal(await page.evaluate(() => document.activeElement.id), "compareStartHint");
  });
});
test("catalog starts with compact explorer, real rows are reachable, bilingual search preserves checkbox focus", async () => {
  await browse({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
    assert.equal(await page.locator("#products .product").count(), 0, "hidden catalog is not rendered on startup");
    await page.locator("#mobileCatalogNav").click();
    await assertScreen(page, "#home");
    assert.equal(await page.locator("#products .product").count(), 36);
    assert.equal(await page.locator("#products .product").first().evaluate(node => node.getBoundingClientRect().top < document.querySelector(".mobile-journal-nav").getBoundingClientRect().top), true);
    assert.equal(await page.locator("#nutrientExplorer").evaluate(node => node.open), false);
    await page.locator("#nutrientExplorer summary").click();
    await page.locator("#neSearch").fill("Hähnchen");
    const toggle = page.locator(".ne-compare-toggle").first();
    await toggle.waitFor();
    assert.match(await page.locator(".ne-row").first().innerText(), /Курин/);
    await toggle.focus();
    await page.keyboard.press("Space");
    assert.equal(await page.locator(".ne-compare-toggle").first().evaluate(node => node === document.activeElement && node.checked), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
});
test("closing the nutrition calculator leaves an unsaved recipe draft intact", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await page.locator('#workspaceSidebar [data-workspace="recipes"]').click();
    await page.locator("#dishCreateInDiary").click();
    await page.locator("#dishTitleRu").fill("Несохранённое блюдо");
    await page.locator('#workspaceSidebar [data-workspace="calculator"]').click();
    await page.locator("#drawerClose").click();
    assert.equal(await page.locator("#dishBuilder").isVisible(), true);
    assert.equal(await page.locator("#dishTitleRu").inputValue(), "Несохранённое блюдо");
  });
});
test("lab row changes invalidate the calculated result and survive reload", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async page => {
    await page.goto(origin + "/#lab/scaling");
    await page.locator('[data-lab-action="example"]').click();
    await page.locator('button[form="labForm"]').click();
    assert.equal(await page.locator('[data-lab-action="copy"]').isEnabled(), true);
    const rows = page.locator("#labForm [data-row]");
    const count = await rows.count();
    await page.locator('[data-lab-action="add-row"]').click();
    assert.equal(await rows.count(), count + 1);
    assert.equal(await page.locator('[data-lab-action="copy"]').isDisabled(), true);
    assert.equal(await page.locator("#labResult").innerText(), "");
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await rows.count(), count + 1);
    await rows.last().locator('[data-lab-action="remove-row"]').click();
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await rows.count(), count);
  });
});

test("knowledge and catalog layouts fit narrow mobile, tablet and desktop in both languages", async () => {
  for (const [width, height] of [[320, 740], [390, 844], [820, 1180], [1440, 900]]) {
    await browse({ viewport: { width, height }, hasTouch: width < 900 }, async page => {
      for (const language of ["ru", "de"]) {
        await page.evaluate(lang => localStorage.setItem("foodlab-lang", lang), language);
        await page.reload({ waitUntil: "domcontentloaded" });
        for (const hash of ["#science", "#science/allergens", "#science/technology", "#science/technology/compare", "#science/glossary", "#lab", "#lab/scaling", "#catalog"]) {
          await page.goto(origin + "/" + hash, { waitUntil: "domcontentloaded" });
          await assertScreen(page, hash === "#catalog" ? "#home" : "#sciencePage");
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, width + " " + language + " " + hash);
        }
      }
      if (width >= 900) {
        const collapse = await page.locator("#workspaceCollapse").boundingBox();
        assert.ok(collapse.y + collapse.height <= height, "collapse must be reachable without scrolling sidebar");
      }
    });
  }
});

test("compact catalog filters remain accessible and preserve the current view at narrow and desktop sizes", async () => {
  for (const width of [320, 390, 820, 1440]) {
    await browse({ viewport: { width, height: 900 } }, async page => {
      await page.goto(origin + "/#catalog");
      const details = page.locator("#catalogOptions");
      const summary = details.locator("summary");
      assert.equal(await details.evaluate(node => node.open), false);
      assert.equal(await page.locator("#search").isVisible(), true);
      assert.equal(await page.locator("#favoritesToggle").isVisible(), true);
      assert.equal(await page.locator("#catalogSort").isVisible(), false);
      assert.ok((await summary.boundingBox()).height >= 44);
      await summary.focus();
      await page.keyboard.press("Space");
      assert.equal(await details.evaluate(node => node.open), true);
      assert.equal(await page.locator("#categoryGrid").evaluate(node => node.scrollWidth <= node.clientWidth + 1), true);
      await page.locator('#categoryGrid [data-jump="meat"]').click();
      await page.locator("#catalogSort").selectOption("name");
      await page.locator("#catalogViewTable").click();
      await summary.click();
      assert.equal(await page.locator("#productsTableWrap").isVisible(), true);
      assert.equal(await page.locator("#catalogCategoryToken").isVisible(), true);
      assert.match(await page.locator("#catalogOptionsStatus").innerText(), /По названию.*Таблица/);
      await page.locator("#catalogCategoryToken").click();
      assert.equal(await summary.evaluate(node => document.activeElement === node), true);
      assert.equal(await page.locator("#catalogCategoryToken").isVisible(), false);
      await summary.click();
      assert.equal(await page.locator("#catalogSort").inputValue(), "name");
      assert.equal(await page.locator("#catalogViewTable").getAttribute("aria-pressed"), "true");
      await page.locator(width < 900 ? "#langBtn" : '#workspaceSidebar [data-workspace="language"]').click();
      assert.match(await summary.innerText(), /Filter & Ansicht/);
      assert.equal(await details.evaluate(node => node.open), true);
      assert.match(await page.locator("#catalogOptionsStatus").innerText(), /Nach Name.*Tabelle/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    });
  }
});
test("dashboard search submits with a button and starts a fresh global search", async () => {
  await browse({ viewport: { width: 390, height: 844 } }, async page => {
    await page.goto(origin + "/#catalog");
    await page.locator("#catalogOptions summary").click();
    await page.locator('#categoryGrid [data-jump="meat"]').click();
    await page.locator("#favoritesToggle").click();
    await page.locator('.mobile-journal-nav [data-nav="overview"]').click();
    assert.equal(await page.locator("#overviewHistory").isVisible(), false);
    await page.locator("#overviewSearch").fill("Lachs");
    await page.locator("#overviewSearchForm button[type=submit]").click();
    await assertScreen(page, "#home");
    assert.equal(await page.locator("#search").inputValue(), "Lachs");
    assert.equal(await page.locator("#favoritesToggle").getAttribute("aria-pressed"), "false");
    assert.equal(await page.locator("#catalogAllCategories").getAttribute("aria-pressed"), "true");
    assert.equal(await page.locator("#catalogOptions").evaluate(node => node.open), false);
    assert.ok(await page.locator('#products [data-id="salmon"]').count() > 0);
    await page.locator('#products [data-id="salmon"] [data-open-product]').click();
    await page.locator("[data-modal-details]").click();
    await assertScreen(page, "#productDetailPage");
    await page.locator('.mobile-journal-nav [data-nav="overview"]').click();
    assert.equal(await page.locator("#overviewHistory").isVisible(), true);
    await page.locator("#overviewClearRecent").click();
    assert.equal(await page.locator("#overviewHistory").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "overviewSearch");
  });
});
test("recipe import and export are secondary actions, with create always available", async () => {
  await browse({ viewport: { width: 320, height: 780 } }, async page => {
    await page.goto(origin + "/#recipes");
    const files = page.locator("#dishFiles");
    assert.equal(await files.evaluate(node => node.open), false);
    assert.equal(await page.locator("#dishCreateInDiary").isVisible(), true);
    assert.equal(await page.locator("#dishImport").isVisible(), false);
    await files.locator("summary").click();
    assert.equal(await page.locator("#dishImport").isVisible(), true);
    assert.equal(await page.locator("#dishExport").isDisabled(), true);
    await page.locator("#langBtn").click();
    assert.match(await files.locator("summary").innerText(), /Import \/ Export/);
    const chooser = page.waitForEvent("filechooser");
    await page.locator("#dishImport").click();
    await (await chooser).setFiles([]);
    await files.locator("summary").click();
    await page.locator("#dishCreateInDiary").click();
    assert.equal(await page.locator("#dishBuilder").isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  });
});

test("mobile More has seven grouped destinations, no dashboard duplicates, safe bounds and keyboard dismissal", async () => {
  for (const [width, height] of [[320,568],[390,844],[820,1180],[667,375]]) {
    await browse({ viewport: { width, height }, reducedMotion: "reduce" }, async page => {
      const trigger = page.locator("#mobileMoreBtn"), menu = page.locator("#mobileMoreMenu");
      for (const language of ["ru","de"]) {
        if (language === "de") await page.locator("#langBtn").click();
        await trigger.click();
        assert.equal(await menu.getAttribute("role"), "dialog");
        assert.equal(await menu.locator(".mobile-more-entry").count(), 7);
        assert.equal(await menu.locator(".mobile-more-group").count(), 2);
        assert.equal(await menu.locator('[data-nav="favorites"],[data-nav="recipes"],[data-nav="language"],#mobileAccountBtn').count(), 0);
        assert.equal(await menu.locator("h2").innerText(), language === "ru" ? "Ещё разделы" : "Weitere Bereiche");
        const bounds = await menu.boundingBox(), nav = await page.locator(".mobile-journal-nav").boundingBox();
        assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= width + 1);
        assert.ok(bounds.y + bounds.height <= nav.y + 1, "menu must not overlap bottom navigation");
        for (const entry of await menu.locator(".mobile-more-entry").all()) assert.ok((await entry.boundingBox()).height >= 44);
        assert.equal(await page.evaluate(() => document.activeElement.id), "mobileScienceLink");
        for (let i=0;i<9;i++) {
          await page.keyboard.press("Tab");
          assert.equal(await menu.evaluate(node => node.contains(document.activeElement)), true);
        }
        await page.locator("#mobileMoreClose").click();
        assert.equal(await menu.isVisible(), false);
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await page.evaluate(() => document.activeElement.id), "mobileMoreBtn");
        await trigger.click();
        await page.keyboard.press("Escape");
        assert.equal(await menu.isVisible(), false);
        assert.equal(await page.evaluate(() => document.activeElement.id), "mobileMoreBtn");
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      }
      await trigger.click();
      await page.setViewportSize({width: 1024, height: 768});
      await page.waitForFunction(() => document.getElementById("mobileMoreMenu").hidden);
      assert.equal(await page.locator("#overviewPage").evaluate(node => node.inert), false);
    });
  }
});
test("all compact-menu destinations and removed duplicate routes remain reachable", async () => {
  await browse({ viewport: {width:390,height:844}, reducedMotion:"reduce" }, async page => {
    await page.locator("#overviewAllFavorites").click();
    await assertScreen(page, "#home");
    assert.equal(await page.locator("#favoritesToggle").getAttribute("aria-pressed"), "true");
    await page.locator('.mobile-journal-nav [data-nav="overview"]').click();
    await page.locator('#overviewQuick [data-nav="recipes"]').click();
    await assertScreen(page, "#recipesPage");
    await more(page, '[data-nav="compare"]');
    await assertScreen(page, "#home");
    assert.equal(await page.locator("#compareStartHint").isVisible(), true);
    await more(page, "[data-open-notebook]");
    await assertScreen(page, "#diaryPage");
    await page.waitForFunction(() => document.activeElement.id === "diaryNotebookTitle");
    await more(page, "[data-open-tea]");
    await assertScreen(page, "#teaPage");
    await more(page, '[href="#label"]');
    await assertScreen(page, "#home");
    assert.equal(await page.evaluate(() => location.hash), "#label");
    assert.equal(await page.evaluate(() => document.activeElement.closest("section")?.id), "label");
    await more(page, '[href="#about"]');
    await assertScreen(page, "#home");
    assert.equal(await page.evaluate(() => location.hash), "#about");
    assert.equal(await page.evaluate(() => document.activeElement.closest("section")?.id), "about");
    // Selecting the same anchor again still closes the menu and focuses the heading.
    await more(page, '[href="#about"]');
    assert.equal(await page.evaluate(() => document.activeElement.closest("section")?.id), "about");
    await page.locator("#langBtn").click();
    assert.equal(await page.evaluate(() => document.documentElement.lang), "de");
  });
});

test("progressive catalog searches the entire dataset and restores later batches", async () => {
  await browse({viewport:{width:390,height:844},isMobile:true,hasTouch:true}, async page => {
    await page.goto(origin+"/#catalog",{waitUntil:"domcontentloaded"});
    await page.locator("#products .product").first().waitFor();
    assert.equal(await page.locator("#products .product").count(),36);
    assert.equal(await page.locator("#neRanking .ne-row").count(),0);
    assert.match(await page.locator("#catalogPageStatus").innerText(),/36.*352/);
    await page.locator("#catalogLoadMore").click();
    assert.equal(await page.locator("#products .product").count(),72);
    const later=page.locator("#products .product").nth(36);
    const key=await later.getAttribute("data-product-key");
    assert.equal(await page.evaluate(()=>document.activeElement.closest("[data-product-key]")?.dataset.productKey),key);
    await later.locator("[data-open-product]").click();
    await page.locator("[data-modal-details]").click();
    await page.locator("#productBack").click();
    await page.locator("#products .product").first().waitFor();
    assert.equal(await page.locator("#products .product").count(),72);
    await page.locator("#search").fill("Томатный сок без добавленной соли");
    await page.locator('#products [data-id="usda-170545"]').waitFor();
    assert.equal(await page.locator("#products .product").count(),1);
    assert.equal(await page.locator("#catalogLoadMore").isVisible(),false);
    await page.locator("#search").fill("");
    assert.equal(await page.locator("#products .product").count(),36);
    await page.locator("#nutrientExplorer summary").click();
    await page.locator("#neRanking .ne-row").first().waitFor();
  });
});

test("mobile catalog touch sizing and reflow at phone, landscape and tablet widths", async () => {
  for (const [width,height] of [[320,720],[390,844],[430,932],[768,1024],[844,390],[899,1024]]) {
    await browse({viewport:{width,height},hasTouch:true},async page=>{
      await page.goto(origin+"/#catalog",{waitUntil:"domcontentloaded"});
      await page.locator("#products .product").first().waitFor();
      assert.equal(await page.locator(".mobile-journal-nav").isVisible(),true,"bottom navigation at "+width);
      assert.equal(await page.locator(".primary-links").isVisible(),false,"compact header at "+width);
      if(process.env.MELORA_SCREENSHOTS){
        await fs.mkdir(process.env.MELORA_SCREENSHOTS,{recursive:true});
        await page.screenshot({path:path.join(process.env.MELORA_SCREENSHOTS,"catalog-closed-"+width+"x"+height+".png"),fullPage:false});
      }
      await page.locator("#nutrientExplorer summary").click();
      await page.locator("#neRanking .ne-row").first().waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,"viewport "+width);
      for(const selector of ["#search","#neNutrient","#neSearch","#neSort","#catalogLoadMore"]){
        const metrics=await page.locator(selector).evaluate(node=>({height:node.getBoundingClientRect().height,font:parseFloat(getComputedStyle(node).fontSize)}));
        assert.ok(metrics.height>=43.5,selector+" height at "+width+": "+metrics.height);
        if(selector!=="#catalogLoadMore")assert.ok(metrics.font>=16,selector+" mobile font at "+width+": "+metrics.font);
      }
      if(process.env.MELORA_SCREENSHOTS){
        await fs.mkdir(process.env.MELORA_SCREENSHOTS,{recursive:true});
        await page.screenshot({path:path.join(process.env.MELORA_SCREENSHOTS,"catalog-"+width+"x"+height+".png"),fullPage:false});
      }
    });
  }
});

test("new product source links and descriptions wrap on a narrow phone", async () => {
  await browse({viewport:{width:320,height:740},hasTouch:true},async page=>{
    await page.goto(origin+"/#product/usda-171061",{waitUntil:"domcontentloaded"});
    await page.locator('.product-tab[data-tab="sources"]').click();
    const source=page.locator(".product-source-panel");
    await source.waitFor();
    assert.match(await source.innerText(),/FDC 171061/);
    assert.match(await source.innerText(),/Производная копия USDA/);
    assert.equal(await source.evaluate(node=>[...node.querySelectorAll("dt,dd")].every(el=>el.scrollWidth<=el.clientWidth+1)),true);
    if(process.env.MELORA_SCREENSHOTS){
      await fs.mkdir(process.env.MELORA_SCREENSHOTS,{recursive:true});
      await page.screenshot({path:path.join(process.env.MELORA_SCREENSHOTS,"source-320x740.png"),fullPage:false});
    }
  });
});
