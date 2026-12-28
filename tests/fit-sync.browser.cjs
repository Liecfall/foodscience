"use strict";

// Fit data screens for a signed-in visitor, against an in-page stand-in for Supabase. No request leaves
// the browser; the real database and its access rules are checked on staging.
const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

const mockClient = `(() => {
  const db = window.__db = { rows: [], calls: 0, revision: 0, missing: location.search.includes("missing") };
  const session = { user: { id: "user-a", email: "test@example.test" }, access_token: "test-jwt" };
  const stamp = () => "r" + String(++db.revision).padStart(6, "0");
  const copy = value => JSON.parse(JSON.stringify(value));
  const absent = () => ({ data: null, error: { code: "PGRST205", message: "Could not find the table" } });
  window.supabase = { createClient: () => ({
    auth: { async getSession() { return { data: { session } }; }, onAuthStateChange() {}, stopAutoRefresh() {} },
    functions: { async invoke() { return {}; } },
    from(table) {
      let operation = "select", payload, start = 0, end = 999;
      const filters = [];
      const run = () => {
        if (table !== "fit_records") return { data: [], error: null };
        db.calls += 1;
        if (db.missing) return absent();
        const found = db.rows.filter(row => filters.every(([column, value]) => row[column] === value));
        if (operation === "insert") {
          const row = { ...copy(payload), updated_at: stamp() };
          db.rows.push(row);
          return { data: [copy(row)], error: null };
        }
        if (operation === "update") {
          for (const row of found) Object.assign(row, copy(payload), { updated_at: stamp() });
          return { data: copy(found), error: null };
        }
        return { data: copy(found.slice(start, end + 1)), error: null };
      };
      const query = {
        select() { return query; }, order() { return query; },
        eq(column, value) { filters.push([column, value]); return query; },
        range(from, to) { start = from; end = to; return query; },
        insert(value) { operation = "insert"; payload = value; return query; },
        update(value) { operation = "update"; payload = value; return query; },
        then(resolve, reject) { return Promise.resolve().then(run).then(resolve, reject); }
      };
      return query;
    },
    async rpc() {
      db.calls += 1;
      if (db.missing) return absent();
      db.rows = [{ user_id: "user-a", kind: "meta", record_id: "fit:meta-state", data: { id: "fit:meta-state", kind: "meta", epoch: 1 }, deleted_at: null, updated_at: stamp() }];
      return { data: 1, error: null };
    }
  }) };
})();`;
const mockConfig = `window.MELORALAB_SUPABASE_CONFIG = { url: "https://example.test", publishableKey: "fake" };`;

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(callback, { url = "/#fit/profile", sync = true, guest = null, width = 1280 } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width, height: 850 }, acceptDownloads: true });
  try {
    await context.addInitScript(({ sync, guest }) => {
      localStorage.setItem("melora-fit-v1", "on");
      if (!sync) localStorage.setItem("melora-fit-sync-v1", "0");
      if (guest) localStorage.setItem("melora-fit-data-v1", guest);
    }, { sync, guest });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.pathname.startsWith("/assets/vendor/supabase/")) return route.fulfill({ contentType: "text/javascript", body: mockClient });
      if (target.origin !== origin) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: mockConfig });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "load" });
    // Scripts and stylesheets that follow the page restyle it, and under reduced motion that is a short transition which
    // ends only with the next frame: a click in between misses.
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    await page.waitForSelector("#fitSync");
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const chip = page => page.locator("#fitPage [data-sync]");
const waitSync = (page, state) => page.waitForSelector('#fitPage [data-sync="' + state + '"]');
const rows = page => page.evaluate(() => window.__db.rows);
const save = async (page, days) => {
  await page.locator('select[name="days"]').selectOption(String(days));
  await page.getByRole("button", { name: "Сохранить" }).click();
};
// The same account edits the profile on another device, then this one saves too.
const collide = async page => {
  await save(page, 4);
  await waitSync(page, "synced");
  await page.evaluate(() => {
    const row = window.__db.rows[0];
    row.data = { ...row.data, days: 2 };
    row.updated_at = "r999999";
  });
  await save(page, 6);
  await page.waitForSelector("#fitPage .fit-conflict");
};

test("a saved profile reaches the account and the screen says so", async () => {
  await browse(async page => {
    await save(page, 5);
    await waitSync(page, "synced");
    assert.equal(await chip(page).innerText(), "Сохранено на устройстве и в аккаунте");
    assert.match(await page.locator("#fitProfileStatus").innerText(), /сохранён/);
    const [row] = await rows(page);
    assert.equal(row.user_id, "user-a");
    assert.equal(row.data.days, 5);
    assert.ok(await page.evaluate(() => localStorage.getItem("foodlab-user:user-a:melora-fit-data-v1")));
  });
});

test("with sync switched off on the device Fit sends nothing", async () => {
  await browse(async page => {
    await save(page, 5);
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => window.__db.calls), 0);
    assert.equal(await chip(page).innerText(), "Сохранение: только на этом устройстве");
  }, { sync: false });
});

test("before the table exists the screen says the cloud is unavailable and keeps the data", async () => {
  await browse(async page => {
    await save(page, 5);
    await waitSync(page, "unavailable");
    assert.match(await chip(page).innerText(), /пока недоступно/);
    assert.equal(await page.locator('select[name="days"]').inputValue(), "5");
  }, { url: "/?missing=1#fit/profile" });
});

test("two versions are shown side by side and the chosen one wins", async () => {
  await browse(async page => {
    await collide(page);
    assert.match(await page.locator("#fitPage .fit-conflict").innerText(), /6 дн\.[\s\S]*2 дн\./);
    await page.getByRole("button", { name: "Взять из аккаунта" }).click();
    await waitSync(page, "synced");
    assert.equal(await page.locator("#fitPage .fit-conflict").count(), 0);
    assert.equal(await page.locator('select[name="days"]').inputValue(), "2");
    assert.equal((await rows(page))[0].data.days, 2);
  });
});

test("the conflict screen has no axe violations, overflow or small targets on a narrow phone", async () => {
  await browse(async page => {
    await collide(page);
    const report = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      small: [...document.querySelectorAll("#fitPage button")].filter(node => {
        const box = node.getBoundingClientRect();
        return box.width < 44 || box.height < 44;
      }).map(node => node.textContent)
    }));
    assert.ok(report.overflow <= 0, "overflow " + report.overflow);
    assert.deepEqual(report.small, []);
    await page.addScriptTag({ path: axeSource });
    const result = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
    assert.deepEqual(result.violations.map(item => item.id), []);
  }, { width: 320 });
});

test("signed out data moves to the account only after the button", async () => {
  const guest = JSON.stringify({ version: 1, records: [{ id: "fit:profile-main", kind: "profile", version: 1, experience: "advanced", days: 7 }] });
  await browse(async page => {
    await waitSync(page, "synced");
    assert.equal((await rows(page)).length, 0);
    await page.getByRole("button", { name: "Перенести в аккаунт" }).click();
    await waitSync(page, "synced");
    assert.equal(await page.locator('select[name="days"]').inputValue(), "7");
    assert.equal((await rows(page))[0].data.days, 7);
    assert.equal(await page.getByRole("button", { name: "Перенести в аккаунт" }).count(), 0);
  }, { guest });
});

test("export downloads the records and delete all removes them here and in the account", async () => {
  await browse(async page => {
    await save(page, 5);
    await waitSync(page, "synced");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Экспорт Fit" }).click()]);
    assert.equal(download.suggestedFilename(), "melora-fit-export.json");
    const content = JSON.parse(await fs.readFile(await download.path(), "utf8"));
    assert.equal(content.records[0].days, 5);
    await page.getByRole("button", { name: "Удалить данные Fit" }).click();
    await page.waitForFunction(() => document.querySelector("#fitMessage")?.textContent === "Данные Fit удалены.");
    assert.deepEqual((await rows(page)).map(row => row.kind), ["meta"]);
    assert.equal(await page.locator('select[name="days"]').inputValue(), "3");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-user:user-a:melora-fit-data-v1")).records.length), 0);
    // The delayed sync has had its turn by now: nothing may save the profile again by itself.
    await page.waitForTimeout(1500);
    assert.deepEqual((await rows(page)).map(row => row.kind), ["meta"]);
  });
});

// A sync writes the record back with its keys sorted; that alone must not rebuild the screen.
test("a sync does not rebuild the workout someone is typing into", async () => {
  await browse(async page => {
    await page.locator("#fitStartEmpty").click();
    await page.waitForSelector("#fitAddExercise");
    await page.locator('select[name="exercise"]').selectOption("goblet-squat");
    await page.locator("#fitAddExercise").click();
    await waitSync(page, "synced");
    const count = page.locator('input[data-field="count"]').first();
    await count.evaluate(node => { node.dataset.same = "yes"; });
    await count.fill("9");
    await page.waitForFunction(() => window.__db.rows.some(row => row.data.items?.[0]?.sets[0].count === 9));
    await waitSync(page, "synced");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.same), "yes");
    assert.equal(await count.inputValue(), "9");

    await page.locator("#fitSessionDelete").click();
    await page.waitForFunction(() => window.__db.rows.find(row => row.kind === "session")?.deleted_at);
    const row = (await rows(page)).find(item => item.kind === "session");
    assert.deepEqual(Object.keys(row.data).sort(), ["id", "kind"]);
  }, { url: "/?fit=on#fit/training" });
});
