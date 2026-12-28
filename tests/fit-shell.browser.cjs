"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const screens = "#home, #overviewPage, #productDetailPage, #diaryPage, #recipesPage, #teaPage, #sciencePage, #fitPage";

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

// One fresh context per test: the Fit flag lives in localStorage, so tests must not share it.
async function browse(options, url, callback) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", ...options });
  try {
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    const blocked = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.origin !== origin) { blocked.push(target.href); return route.abort(); }
      requests.push(target.pathname);
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "load" });
    // Scripts and stylesheets that follow the page restyle it, and under reduced motion that is a short transition which
    // ends only with the next frame: a click in between misses.
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    await callback(page, { requests, blocked });
    assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
  } finally {
    await context.close();
  }
}

const desktop = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

async function visibleScreens(page) {
  return page.locator(screens).evaluateAll(nodes => nodes.filter(node => !node.hidden).map(node => "#" + node.id));
}

test("a Fit file that fails once does not block the next visit", async () => {
  const context = await browser.newContext({ locale: "ru-RU", ...desktop });
  try {
    const page = await context.newPage();
    let failures = 1;
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.origin !== origin) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      if (target.pathname === "/fit/gtin-logic.js" && failures-- > 0) return route.abort();
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      return route.fulfill(await fs.stat(file).then(value => value.isFile(), () => false) ? { path: file } : { status: 404 });
    });
    await page.goto(origin + "/?fit=on#fit", { waitUntil: "load" });
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    assert.equal(await page.locator("#fitTitle").count(), 0);
    await page.evaluate(() => { location.hash = "#home"; });
    await page.evaluate(() => { location.hash = "#fit"; });
    await page.waitForSelector("#fitTitle");
  } finally {
    await context.close();
  }
});

test("a first visit offers Fit and loads none of it until it is opened", async () => {
  await browse(desktop, "/#home", async (page, { requests }) => {
    const link = page.locator('#workspaceSidebar [data-workspace="fit"]');
    assert.equal(await link.isVisible(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-v1")), null);
    assert.deepEqual(requests.filter(name => name.startsWith("/fit/") && name !== "/fit/fit-loader.js"), []);
    await link.click();
    await page.waitForFunction(() => !document.querySelector("#fitPage").hidden && document.querySelector("#fitTitle"));
    assert.deepEqual(await visibleScreens(page), ["#fitPage"]);
  });
});

test("switched off, Fit is invisible, unloaded and its address opens the overview", async () => {
  await browse(desktop, "/?fit=off#fit", async (page, { requests }) => {
    await page.waitForFunction(() => !document.querySelector("#overviewPage").hidden);
    assert.deepEqual(await visibleScreens(page), ["#overviewPage"]);
    assert.equal(await page.evaluate(() => window.MeloraFit.enabled()), false);
    assert.equal(await page.locator('#workspaceSidebar [data-workspace="fit"]').isVisible(), false);
    assert.equal(await page.locator("#mobileFitLink").isVisible(), false);
    assert.deepEqual(requests.filter(name => name.startsWith("/fit/") && name !== "/fit/fit-loader.js"), []);
    // Ctrl+K is wired on the catalog, not on the overview.
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="products"]').click();
    await page.locator("#search").focus();
    await page.keyboard.press("Control+k");
    await page.waitForFunction(() => document.querySelector("#commandPalette")?.open);
    assert.doesNotMatch(await page.locator("#commandPalette").evaluate(el => el.textContent), /\bFit\b/);
  });
});

test("?fit=on removes itself from the address and opens the dashboard", async () => {
  await browse(desktop, "/?fit=on#fit", async (page, { requests }) => {
    await page.waitForFunction(() => !document.querySelector("#fitPage").hidden && document.querySelector("#fitTitle"));
    assert.equal(new URL(page.url()).search, "");
    assert.equal(new URL(page.url()).hash, "#fit");
    assert.deepEqual(await visibleScreens(page), ["#fitPage"]);
    assert.equal(await page.getByRole("main").count(), 1);
    assert.equal(await page.locator("#fitTitle").innerText(), "Fit");
    const link = page.locator('#workspaceSidebar [data-workspace="fit"]');
    assert.equal(await link.isVisible(), true);
    assert.equal(await link.getAttribute("aria-current"), "page");
    assert.equal(await page.locator("#fitPage [data-sync]").innerText(), "Сохранение: только на этом устройстве");
    assert.match(await page.locator("#fitPage").innerText(), /Профиль не заполнен/);
    assert.equal(await page.locator("#fitPage .fit-area").count(), 5);
    assert.equal(await page.locator("#fitPage .fit-soon").count(), 0);
    assert.equal(await page.locator('#fitPage .fit-area a[href="#fit/coach"]').count(), 1);
    assert.equal(await page.locator('#fitPage .fit-area a[href="#fit/supplements"]').count(), 1);
    assert.equal(await page.locator('#fitPage .fit-area a[href="#fit/scan"]').count(), 1);
    assert.equal(await page.locator('#fitPage .fit-area a[href="#fit/training"]').count(), 1);
    assert.equal(await page.locator('#fitPage .fit-area a[href="#fit/progress"]').count(), 1);
    assert.ok(requests.includes("/fit/fit-core.js") && requests.includes("/fit/fit.css"));
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click();
    assert.deepEqual(await visibleScreens(page), ["#overviewPage"]);
    await link.click();
    await page.waitForFunction(() => !document.querySelector("#fitPage").hidden);
    assert.deepEqual(await visibleScreens(page), ["#fitPage"]);
    assert.equal(new URL(page.url()).hash, "#fit");
  });
});

test("with the flag on, quick search lists Fit and opens it", async () => {
  await browse(desktop, "/?fit=on#catalog", async page => {
    await page.locator("#search").focus();
    await page.keyboard.press("Control+k");
    await page.waitForFunction(() => document.querySelector("#commandPalette")?.open);
    await page.locator("#commandPalette input").fill("Fit");
    await page.locator("#commandPalette [role=option]", { hasText: "Fit" }).first().click();
    await page.waitForFunction(() => !document.querySelector("#fitPage").hidden && document.querySelector("#fitTitle"));
    assert.deepEqual(await visibleScreens(page), ["#fitPage"]);
  });
});

test("?fit=off hides Fit in this browser until ?fit=on", async () => {
  await browse(desktop, "/#home", async page => {
    const link = page.locator('#workspaceSidebar [data-workspace="fit"]');
    await page.goto(origin + "/?fit=off#home", { waitUntil: "load" });
    assert.equal(await link.isVisible(), false);
    await page.reload({ waitUntil: "load" });
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-v1")), "off");
    assert.equal(await link.isVisible(), false);
    await page.goto(origin + "/?fit=on#home", { waitUntil: "load" });
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-v1")), null);
    assert.equal(await link.isVisible(), true);
  });
});

test("the profile form saves, survives a reload and resets", async () => {
  await browse(desktop, "/?fit=on#fit/profile", async page => {
    await page.waitForSelector("#fitPage form");
    assert.equal(await page.locator("#fitTitle").innerText(), "Профиль Fit");
    assert.equal(await page.locator('input[name="adult"]').isChecked(), false);
    await page.getByLabel("Опытный").check();
    await page.getByLabel("Сила").check();
    await page.getByLabel("Штанга").check();
    await page.getByLabel("Мне исполнилось 18 лет").check();
    await page.locator('select[name="days"]').selectOption("5");
    await page.locator('select[name="minutes"]').selectOption("60");
    await page.getByRole("button", { name: "Сохранить" }).click();
    assert.match(await page.locator("#fitProfileStatus").innerText(), /сохранён на этом устройстве/);
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem("melora-fit-data-v1")));
    assert.deepEqual(stored.records[0], { id: "fit:profile-main", kind: "profile", version: 1, experience: "advanced", goal: "strength", equipment: ["none", "barbell"], days: 5, minutes: 60, adult: true });

    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#fitPage form");
    assert.equal(await page.getByLabel("Опытный").isChecked(), true);
    assert.equal(await page.locator('select[name="days"]').inputValue(), "5");
    await page.getByRole("link", { name: /К обзору Fit/ }).click();
    await page.waitForSelector("#fitPage .fit-summary");
    const text = await page.locator("#fitPage .fit-summary").innerText();
    assert.match(text, /Опытный/);
    assert.match(text, /Штанга/);
    assert.match(text, /5 дн\./);

    await page.getByRole("link", { name: "Изменить профиль" }).click();
    await page.waitForSelector("#fitPage form");
    page.once("dialog", dialog => dialog.accept());
    await page.locator("#fitProfileReset").click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("melora-fit-data-v1")).records.length === 0);
    assert.match(await page.locator("#fitProfileStatus").innerText(), /Профиль удалён/);
  });
});

test("damaged Fit data in storage falls back to the empty state", async () => {
  await browse(desktop, "/?fit=on#home", async page => {
    await page.evaluate(() => localStorage.setItem("melora-fit-data-v1", "{broken"));
    await page.goto(origin + "/#fit", { waitUntil: "load" });
    await page.waitForSelector("#fitTitle");
    assert.match(await page.locator("#fitPage").innerText(), /Профиль не заполнен/);
  });
});

test("Fit follows the language switch", async () => {
  await browse(desktop, "/?fit=on#fit", async page => {
    await page.waitForSelector("#fitTitle");
    await page.locator('#workspaceSidebar [data-workspace="language"]').click();
    await page.waitForFunction(() => document.documentElement.lang === "de");
    await page.waitForFunction(() => /Training und Ernährung/.test(document.querySelector("#fitPage").innerText));
    assert.match(await page.locator("#fitPage").innerText(), /Profil noch leer/);
    assert.doesNotMatch(await page.locator("#fitPage").innerText(), /[А-Яа-яЁё]/);
  });
});

test("an unfinished Fit area shows a clear notice with a way back, and history works", async () => {
  await browse(desktop, "/?fit=on#fit/later", async page => {
    await page.waitForSelector("#fitTitle");
    assert.equal(await page.locator("#fitTitle").innerText(), "Раздел в разработке");
    await page.getByRole("link", { name: /К обзору Fit/ }).click();
    await page.waitForFunction(() => document.querySelector("#fitTitle")?.innerText === "Fit");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("#fitTitle")?.innerText === "Раздел в разработке");
    assert.deepEqual(await visibleScreens(page), ["#fitPage"]);
  });
});

for (const width of [320, 390]) {
  test("on a " + width + " px phone Fit opens from the More menu without overflow or small targets", async () => {
    await browse({ ...phone, viewport: { width, height: 844 } }, "/?fit=on#home", async page => {
      await page.locator("#mobileMoreBtn").click();
      assert.equal(await page.locator("#mobileFitLink").isVisible(), true);
      await page.locator("#mobileFitLink").click();
      await page.waitForFunction(() => !document.querySelector("#fitPage").hidden && document.querySelector("#fitTitle"));
      assert.equal(await page.locator("#mobileMoreMenu").isVisible(), false);
      assert.equal(await page.locator("#mobileMoreBtn").getAttribute("aria-current"), "page");
      for (const hash of ["#fit", "#fit/profile"]) {
        await page.evaluate(next => { location.hash = next; }, hash);
        await page.waitForSelector(hash === "#fit" ? "#fitPage .fit-area" : "#fitPage form");
        const report = await page.evaluate(() => {
          const small = [...document.querySelectorAll("#fitPage a, #fitPage button, #fitPage select, #fitPage label.fit-choice")]
            .filter(node => node.offsetParent !== null)
            .map(node => ({ node, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.width < 44 || box.height < 44)
            .map(({ node, box }) => node.tagName + " " + (node.textContent || "").trim().slice(0, 24) + " " + Math.round(box.width) + "x" + Math.round(box.height));
          const nav = document.querySelector(".mobile-journal-nav").getBoundingClientRect();
          const padding = parseFloat(getComputedStyle(document.querySelector("#fitPage")).paddingBottom);
          return { overflow: document.documentElement.scrollWidth - innerWidth, small, navHeight: nav.height, padding };
        });
        assert.ok(report.overflow <= 0, hash + " overflows by " + report.overflow + " px");
        assert.deepEqual(report.small, [], hash);
        assert.ok(report.padding >= report.navHeight + 16, hash + " bottom padding " + report.padding + " vs nav " + report.navHeight);
      }
    });
  });
}

test("the page title tracks the Fit screen and returns to the site title elsewhere", async () => {
  await browse(desktop, "/?fit=on#fit", async page => {
    await page.waitForSelector("#fitTitle");
    assert.equal(await page.title(), "Fit · MELORA");
    await page.locator('#workspaceSidebar .workspace-link[data-workspace="overview"]').click();
    await page.waitForFunction(() => !document.title.startsWith("Fit"));
  });
});
