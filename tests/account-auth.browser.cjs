"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const mockClient = signedIn => `
  const session = ${signedIn ? '{ user: { id: "test", email: "test@example.test" }, access_token: "test-jwt" }' : "null"};
  window.supabase = { createClient() { return { auth: {
    async getSession() { return { data: { session } }; },
    onAuthStateChange() {},
    async signInWithPassword() { return { error: new Error("Invalid login credentials") }; },
  },
    from() {
      const query = { select() { return this; }, eq() { return this; }, order() { return this; },
        range() { return Promise.resolve({ data: [] }); } };
      return query;
    },
    functions: {
      async invoke() { return window.testDeleteFails ? { error: new Error("test failure") } : { data: { data: { deleted: true } } }; },
    },
  }; } };
`;
const mockConfig = `window.MELORALAB_SUPABASE_CONFIG = { url: "https://example.test", publishableKey: "fake" };`;

async function browse(browseTest, { width = 1280, height = 850, signedIn = false } = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: "chrome" });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.hostname === "cdn.jsdelivr.net" && url.pathname.includes("@supabase/supabase-js")) {
        return route.fulfill({ contentType: "text/javascript", body: mockClient(signedIn) });
      }
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: mockConfig });
      }
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(stat => stat.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin);
    await page.evaluate(() => window.MeloralabAccountReady.promise.then(() => undefined));
    await browseTest(page);
  } finally {
    await browser.close();
  }
}

const accountEntry = page => page.locator('#workspaceSidebar [data-workspace="account"]');

async function openAccount(page) {
  const entry = accountEntry(page);
  if (await entry.isVisible()) return entry.click();
  return page.locator("#accountBtn").click();
}

test("account preserves email across all modes and a failed submission", async () => {
  await browse(async page => {
    const fromSidebar = await accountEntry(page).isVisible();
    await openAccount(page);
    const email = page.locator("#authEmail");
    const password = page.locator("#authPassword");
    await email.fill("reader@example.test");
    await password.fill("old-password");
    await page.locator('[data-auth-mode="register"]').click();
    assert.equal(await email.inputValue(), "reader@example.test");
    assert.equal(await password.inputValue(), "");
    assert.equal(await password.getAttribute("autocomplete"), "new-password");
    await page.locator('[data-auth-mode="reset"]').click();
    assert.equal(await email.inputValue(), "reader@example.test");
    assert.equal(await password.count(), 0);
    await page.locator('[data-auth-mode="login"]').click();
    assert.equal(await email.inputValue(), "reader@example.test");
    assert.equal(await password.getAttribute("autocomplete"), "current-password");
    await password.fill("invalid-password");
    await page.locator("[data-auth-submit]").click();
    await page.locator("#authMessage").filter({ hasText: "Неверный email" }).waitFor();
    assert.equal(await email.inputValue(), "reader@example.test");
    assert.equal(await password.inputValue(), "");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#accountDialog").evaluate(dialog => dialog.open), false);
    if (fromSidebar) assert.equal(await page.locator(":focus").getAttribute("data-workspace"), "account");
    else assert.equal(await page.locator(":focus").getAttribute("id"), "accountBtn");
  });
});

test("mobile account dialog returns focus to the More menu button", async () => {
  await browse(async page => {
    await page.locator("#mobileMoreBtn").click();
    await page.locator("#mobileAccountBtn").click();
    await page.locator("#authEmail").waitFor();
    assert.equal(await page.locator(":focus").getAttribute("id"), "authEmail");
    for (let index = 0; index < 8; index++) {
      await page.keyboard.press("Tab");
      assert.equal(await page.locator("#accountDialog").evaluate(dialog => dialog.contains(document.activeElement)), true);
    }
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#accountDialog").evaluate(dialog => dialog.open), false);
    assert.equal(await page.locator(":focus").getAttribute("id"), "mobileMoreBtn");
  }, { width: 360, height: 720 });
});

test("account deletion uses explicit confirmation and preserves the local copy by default", async () => {
  await browse(async page => {
    await page.evaluate(() => {
      window.MeloralabStore.setItem("foodlab-dishes-v1", '{"version":1,"items":[]}');
      localStorage.setItem("foodlab-free-notes-v1", "guest copy");
    });
    await openAccount(page);
    await page.locator("#accountDelete").click();
    const confirm = page.locator("#accountDeleteConfirm");
    const submit = page.locator("#accountDeleteSubmit");
    assert.equal(await page.locator("#accountDeleteCopy").isChecked(), false);
    assert.equal(await submit.isDisabled(), true);
    await confirm.fill("wrong");
    assert.equal(await submit.isDisabled(), true);
    await confirm.fill("TEST@example.test");
    assert.equal(await submit.isEnabled(), true);
    await page.evaluate(() => { window.testDeleteFails = true; });
    await submit.click();
    await page.locator("#accountDeleteMessage").filter({ hasText: "Подтверждение удаления не получено" }).waitFor();
    assert.equal(await page.evaluate(() => window.MeloralabAccountSync.getState().scope), "test");
    await page.evaluate(() => { window.testDeleteFails = false; });
    await submit.click();
    await page.locator("#accountNotice").filter({ hasText: "Аккаунт удалён." }).waitFor();
    assert.equal(await page.locator("#accountDialog").evaluate(dialog => dialog.open), false);
    const local = await page.evaluate(() => ({
      signedIn: window.MeloralabAccountSync.getState().signedIn,
      guest: localStorage.getItem("foodlab-free-notes-v1"),
      dishes: localStorage.getItem("foodlab-user:test:foodlab-dishes-v1"),
    }));
    assert.deepEqual(local, { signedIn: false, guest: "guest copy", dishes: '{"version":1,"items":[]}' });
  }, { signedIn: true });
});
