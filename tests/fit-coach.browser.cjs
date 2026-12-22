"use strict";

// The chat with the assistant, with the endpoint replaced by prepared replies: what is shown, and that
// nothing is written before the person presses the button. No request leaves the browser.
const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

const mockClient = `(() => {
  const asked = window.__asked = [];
  window.__replies = [];
  const session = { user: { id: "user-a", email: "test@example.test" }, access_token: "test-jwt" };
  const rows = [];
  window.supabase = { createClient: () => ({
    auth: { async getSession() { return { data: { session } }; }, onAuthStateChange() {}, stopAutoRefresh() {} },
    functions: { async invoke(name, options) {
      asked.push({ name, body: options.body });
      const next = window.__replies.shift();
      if (!next) throw new Error("offline");
      // Like the real client, a cancelled call resolves with an error instead of throwing.
      if (next.hang) return new Promise(resolve => options.signal.addEventListener("abort",
        () => resolve({ data: null, error: new Error("aborted") })));
      if (next.http) return { data: null, error: { context: new Response(JSON.stringify(next.body), { status: next.http }) } };
      return { data: next, error: null };
    } },
    from(table) {
      let operation = "select", payload;
      const filters = [];
      const query = {
        select() { return query; }, order() { return query; }, range() { return query; }, limit() { return query; },
        in() { return query; }, delete() { return query; }, upsert() { return query; }, maybeSingle() { return query; },
        eq(column, value) { filters.push([column, value]); return query; },
        insert(value) { operation = "insert"; payload = value; return query; },
        update(value) { operation = "update"; payload = value; return query; },
        then(resolve, reject) {
          return Promise.resolve().then(() => {
            if (table !== "fit_records") return { data: [], error: null };
            const found = rows.filter(row => filters.every(([column, value]) => row[column] === value));
            if (operation === "insert") { rows.push({ ...payload, updated_at: "r" + rows.length }); return { data: [rows.at(-1)], error: null }; }
            if (operation === "update") { for (const row of found) Object.assign(row, payload); return { data: found, error: null }; }
            return { data: found, error: null };
          }).then(resolve, reject);
        }
      };
      return query;
    },
    async rpc() { return { data: 1, error: null }; }
  }) };
})();`;
const mockConfig = `window.MELORALAB_SUPABASE_CONFIG = { url: "https://example.test", publishableKey: "fake" };`;

const PROFILE = { id: "fit:profile-main", kind: "profile", version: 1, experience: "beginner", goal: "general", equipment: ["none"], days: 3, minutes: 45, adult: true };
const ok = extra => ({ status: "ok", answer: "Проверьте и подтвердите.", source_ids: [], limitations: [], suggested_actions: [], draft: null, actions: [], ...extra });

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(callback, { signedIn = true, adult = true, consent = true, locale = "ru-RU", width = 1280 } = {}) {
  const context = await browser.newContext({ locale, reducedMotion: "reduce", viewport: { width, height: 850 } });
  try {
    await context.addInitScript(({ signedIn, adult, consent, profile }) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("melora-fit-v1", "on");
      localStorage.setItem("melora-fit-sync-v1", "1");
      const prefix = signedIn ? "foodlab-user:user-a:" : "";
      localStorage.setItem(prefix + "melora-fit-data-v1", JSON.stringify({ version: 1, records: [{ ...profile, adult }] }));
      if (consent) localStorage.setItem(prefix + "melora-fit-ai-consent-v1", "yes");
    }, { signedIn, adult, consent, profile: PROFILE });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.pathname.startsWith("/assets/vendor/supabase/")) return route.fulfill({ contentType: "text/javascript", body: signedIn ? mockClient : "" });
      if (target.origin !== origin) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: signedIn ? mockConfig : "" });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/#fit/coach", { waitUntil: "load" });
    // Scripts and stylesheets that follow the page restyle it, and under reduced motion that is a short transition which
    // ends only with the next frame: a click in between misses.
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    await page.waitForSelector("#fitTitle");
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function send(page, message, reply) {
  const turns = await page.locator("#fitPage .fit-turn").count();
  await page.evaluate(next => { if (next) window.__replies.push(next); }, reply || null);
  await page.locator("#fitCoachInput").fill(message);
  await page.locator('#fitPage form button[type="submit"]').click();
  await page.waitForFunction(count => document.querySelectorAll("#fitPage .fit-turn").length >= count + 2, turns);
}

const diary = page => page.evaluate(() => JSON.parse(window.MeloralabStore.getItem("foodlab-nutrition-diary-v1") || '{"entries":[]}').entries);
const records = (page, kind) => page.evaluate(wanted => JSON.parse(localStorage.getItem("foodlab-user:user-a:melora-fit-data-v1")).records.filter(record => record.kind === wanted), kind);
const last = page => page.locator("#fitPage .fit-turn").last();

test("a guest and an unconfirmed adult see what is missing instead of the chat", async () => {
  await browse(async page => {
    assert.match(await page.locator("#fitPage").innerText(), /Нужен вход/);
    assert.equal(await page.locator("#fitCoachInput").count(), 0);
  }, { signedIn: false });
  await browse(async page => {
    assert.match(await page.locator("#fitPage").innerText(), /Подтвердите возраст/);
    assert.equal(await page.locator("#fitCoachInput").count(), 0);
  }, { adult: false });
});

test("the chat opens only after the person agrees to the external provider", async () => {
  await browse(async page => {
    assert.match(await page.locator("#fitPage").innerText(), /DeepSeek/);
    assert.equal(await page.locator("#fitCoachInput").count(), 0);
    await page.getByRole("button", { name: "Открыть чат" }).click();
    assert.match(await page.locator("#fitPage [role=alert]").innerText(), /Отметьте согласие/);
    await page.locator("#fitCoachConsent").check();
    await page.getByRole("button", { name: "Открыть чат" }).click();
    await page.waitForSelector("#fitCoachInput");
    assert.equal(await page.evaluate(() => localStorage.getItem("foodlab-user:user-a:melora-fit-ai-consent-v1")), "yes");
  }, { consent: false });
});

test("the agreement can be withdrawn in the profile, and the chat asks again", async () => {
  await browse(async page => {
    await send(page, "Привет", ok({ answer: "Привет!" }));
    await page.evaluate(() => { location.hash = "#fit/profile"; });
    await page.locator("#fitAiRevoke").click();
    assert.equal(await page.evaluate(() => localStorage.getItem("foodlab-user:user-a:melora-fit-ai-consent-v1")), null);
    assert.equal(await page.locator("#fitAiRevoke").count(), 0);
    assert.match(await page.locator("#fitMessage").innerText(), /Согласие отозвано/);
    await page.evaluate(() => { location.hash = "#fit/coach"; });
    await page.waitForSelector("#fitCoachConsent");
    assert.equal(await page.locator("#fitPage .fit-turn").count(), 0);
  });
});

test("the German withdraw button fits a 320px screen", async () => {
  await browse(async page => {
    await page.evaluate(() => { location.hash = "#fit/profile"; });
    await page.locator("#fitAiRevoke").waitFor();
    assert.equal(await page.locator("#fitAiRevoke").innerText(), "Einwilligung für den KI-Coach widerrufen");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const box = await page.locator("#fitAiRevoke").boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.height >= 44);
  }, { locale: "de-DE", width: 320 });
});

test("a diary proposal writes nothing until confirmed, then exactly one catalog entry", async () => {
  await browse(async page => {
    await send(page, "Запиши 150 г творога на обед", ok({ actions: [{ type: "diary_add", day: "today", meal: "lunch", items: [{ food: "творог", grams: 150 }] }] }));
    const asked = await page.evaluate(() => window.__asked[0]);
    assert.equal(asked.name, "fit-coach");
    assert.deepEqual(Object.keys(asked.body).sort(), ["history", "locale", "message", "request_id", "task", "today"]);
    assert.equal(asked.body.task, "assistant");
    assert.doesNotMatch(JSON.stringify(asked.body), /user-a|example\.test/);
    assert.deepEqual(await diary(page), []);
    assert.equal(await last(page).locator('input[name="amount"]').inputValue(), "150");
    assert.equal(await last(page).locator('select[name="meal"]').inputValue(), "lunch");
    await last(page).getByRole("button", { name: "Добавить в дневник" }).click();
    const [entry, ...rest] = await diary(page);
    assert.equal(rest.length, 0);
    assert.equal(entry.name, "Творог");
    assert.equal(entry.grams, 150);
    assert.equal(entry.meal, "lunch");
    assert.equal(entry.source.source, "catalog");
    assert.ok(entry.kcal > 0);
    assert.match(await last(page).innerText(), /Записано в дневник/);
    assert.equal(await last(page).locator('input[name="amount"]').isDisabled(), true);

    // Leaving and returning keeps the conversation, and the confirmed proposal stays confirmed.
    await page.evaluate(() => { location.hash = "#fit"; });
    await page.waitForSelector("#fitPage .fit-areas");
    await page.evaluate(() => { location.hash = "#fit/coach"; });
    await page.waitForSelector("#fitCoachInput");
    assert.equal(await page.locator("#fitPage .fit-turn").count(), 2);
    assert.equal(await last(page).getByRole("button", { name: "Добавить в дневник" }).count(), 0);
    await last(page).getByRole("button", { name: "Открыть дневник" }).click();
    await page.waitForFunction(() => !document.querySelector("#diaryPage").hidden);
  });
});

test("a missing amount and an unknown food are asked for, not guessed", async () => {
  await browse(async page => {
    await send(page, "Запиши банан и квазипродукт", ok({ actions: [{ type: "diary_add", day: "tomorrow", meal: null, items: [{ food: "банан", grams: null }, { food: "квазипродукт", grams: null }] }] }));
    assert.equal(await last(page).locator('input[name="amount"]').inputValue(), "");
    assert.match(await last(page).innerText(), /«квазипродукт» нет ни в каталоге/);
    await last(page).getByRole("button", { name: "Добавить в дневник" }).click();
    assert.match(await last(page).locator("[role=alert]").innerText(), /./);
    assert.deepEqual(await diary(page), []);
    await last(page).locator('input[name="amount"]').fill("120");
    await last(page).getByRole("button", { name: "Добавить в дневник" }).click();
    const [entry] = await diary(page);
    const tomorrow = await page.evaluate(() => window.MeloraFitCoachLogic.resolveDay("tomorrow", new Date()));
    assert.equal(entry.day, tomorrow);
    assert.equal(entry.grams, 120);
  });
});

test("a plan is saved as a template and a finished workout as a session, each on its button", async () => {
  await browse(async page => {
    await send(page, "Составь план и запиши приседания 2 по 10", ok({
      draft: { title: "Ноги", exercises: [{ exercise_id: "squat-bodyweight", sets: 3, target: 10, rest_s: 90 }] },
      suggested_actions: ["save_draft"],
      actions: [{ type: "workout_log", day: "today", items: [{ exercise_id: "squat-bodyweight", sets: [{ count: 10, weight: null }, { count: null, weight: null }] }] }]
    }));
    assert.deepEqual(await records(page, "template"), []);
    assert.deepEqual(await records(page, "session"), []);
    await last(page).getByRole("button", { name: "Сохранить в шаблоны" }).click();
    assert.equal((await records(page, "template"))[0].name, "Ноги");

    await last(page).getByRole("button", { name: "Записать тренировку" }).click();
    assert.match(await last(page).innerText(), /целое число в каждом подходе/);
    assert.deepEqual(await records(page, "session"), []);
    await last(page).locator('input[aria-label^="Подход 2"]').fill("8");
    await last(page).getByRole("button", { name: "Записать тренировку" }).click();
    const [session] = await records(page, "session");
    assert.ok(session.endedAt);
    assert.deepEqual(session.items[0].sets.map(set => [set.count, set.done]), [[10, true], [8, true]]);
    await last(page).getByRole("link", { name: "Открыть тренировку" }).click();
    await page.waitForFunction(() => /#fit\/training\/session\//.test(location.hash));
  });
});

test("a new product opens on the review screen with only the stated values, unsaved", async () => {
  await browse(async page => {
    await send(page, "Заведи батончик, 350 ккал", ok({ actions: [{ type: "product_add", name: "Батончик", brand: "", basis: "100g", kcal: 350, protein: null, fat: null, carb: null }] }));
    await last(page).getByRole("button", { name: "Открыть карточку" }).click();
    await page.waitForFunction(() => location.hash === "#fit/scan/review" && document.querySelector("#fitPage form"));
    assert.equal(await page.locator('#fitPage input[name="name"]').inputValue(), "Батончик");
    assert.equal(await page.locator('#fitPage input[name="kcal"]').inputValue(), "350");
    assert.equal(await page.locator('#fitPage input[name="protein"]').inputValue(), "");
    assert.deepEqual(await records(page, "personal_product"), []);
  });
});

test("a question about daily calories opens the diary's calculator with what was said", async () => {
  await browse(async page => {
    await send(page, "Рост 180, вес 75: какая норма калорий?", ok({ actions: [{ type: "needs", height: 180, weight: 75, age: null }] }));
    assert.match(await last(page).innerText(), /рост 180 см · вес 75 кг/);
    await last(page).getByRole("button", { name: "Открыть калькулятор" }).click();
    await page.waitForFunction(() => !document.querySelector("#diaryPage").hidden && document.querySelector("#diaryNeeds").open);
    assert.equal(await page.locator("#needsHeight").inputValue(), "180");
    assert.equal(await page.locator("#needsWeight").inputValue(), "75");
    assert.equal(await page.locator("#needsAge").inputValue(), "");
    assert.equal(await page.evaluate(() => document.activeElement.id), "needsSex");
    assert.equal(await page.evaluate(() => window.MeloralabStore.getItem("melora-needs-profile-v1")), null);
    await page.locator("#needsSex").selectOption("m");
    await page.locator("#needsAge").fill("30");
    await page.getByRole("button", { name: "Рассчитать", exact: true }).click();
    assert.match(await page.locator(".needs-result").innerText(), /2770 ккал в день/);
  });
});

test("refusals and failures are shown as such, and the model's text stays text", async () => {
  await browse(async page => {
    await send(page, "Сколько креатина пить?", { status: "refused", reason: "dose", answer: "Дозы я не назначаю.", actions: [] });
    assert.match(await last(page).innerText(), /Дозы я не назначаю/);
    await send(page, "Ещё раз", { http: 429, body: { status: "unavailable", reason: "rate_limited" } });
    assert.match(await last(page).innerText(), /Слишком много запросов/);
    await send(page, "И ещё", null);
    assert.match(await last(page).innerText(), /Не удалось связаться/);
    await send(page, "Старый сервер", { http: 400, body: { error: "Bad request." } });
    assert.match(await last(page).innerText(), /С вашей сетью всё в порядке/);
    await send(page, "Покажи", ok({ answer: '<img src=x onerror="window.__xss=1">' }));
    assert.equal(await page.locator("#fitPage .fit-turn img").count(), 0);
    assert.equal(await page.evaluate(() => window.__xss), undefined);
    // Failed turns are not sent back to the model.
    const history = await page.evaluate(() => window.__asked.at(-1).body.history);
    assert.deepEqual(history.map(turn => turn.text), ["Сколько креатина пить?", "Дозы я не назначаю.", "Ещё раз", "И ещё", "Старый сервер"]);
  });
});

test("waiting for a reply can be cancelled, and the next question works", async () => {
  await browse(async page => {
    const cancel = page.getByRole("button", { name: "Отменить" });
    assert.equal(await cancel.isVisible(), false);
    await page.evaluate(() => window.__replies.push({ hang: true }));
    await page.locator("#fitCoachInput").fill("Долгий вопрос");
    await page.locator('#fitPage form button[type="submit"]').click();
    await cancel.click();
    await page.waitForFunction(() => /Отменено/.test(document.querySelector("#fitPage .fit-chat").textContent));
    assert.equal(await cancel.isVisible(), false);
    assert.equal(await page.locator('#fitPage form button[type="submit"]').isDisabled(), false);
    await send(page, "Что такое креатин?", ok({ answer: "Креатин.", source_ids: ["sub:creatine", "sub:unknown"] }));
    assert.match(await last(page).innerText(), /Источник \(Креатин\):/);
    assert.equal(await last(page).getByRole("link").getAttribute("href"), await page.evaluate(() => window.MeloraFitSupplementData.SOURCE.url));
    const history = await page.evaluate(() => window.__asked.at(-1).body.history);
    assert.deepEqual(history.map(turn => turn.text), ["Долгий вопрос"]);
  });
});

test("on a 320 px phone the chat has no overflow, small targets or accessibility errors", async () => {
  await browse(async page => {
    await send(page, "Запиши 150 г творога", ok({ source_ids: ["sub:protein"], actions: [{ type: "diary_add", day: "today", meal: "lunch", items: [{ food: "творог", grams: 150 }] }, { type: "workout_log", day: "today", items: [{ exercise_id: "squat-bodyweight", sets: [{ count: 10, weight: 20 }] }] }] }));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const small = await page.locator("#fitPage .fit-btn, #fitPage .fit-input").evaluateAll(nodes =>
      nodes.map(node => node.getBoundingClientRect()).filter(box => box.width && (box.width < 44 || box.height < 44)).length);
    assert.equal(small, 0);
    await page.addScriptTag({ path: axeSource });
    const violations = await page.evaluate(async () => (await window.axe.run("#fitPage")).violations.map(item => item.id));
    assert.deepEqual(violations, []);
  }, { width: 320 });
});

test("the German chat shows no Cyrillic", async () => {
  await browse(async page => {
    await send(page, "Trag 150 g Quark ein", ok({ answer: "Bitte prüfen und bestätigen.", actions: [{ type: "diary_add", day: "today", meal: "lunch", items: [{ food: "Quark", grams: 150 }, { food: "Knödel", grams: null }] }, { type: "open", screen: "diary" }] }));
    assert.doesNotMatch(await page.locator("#fitPage").innerText(), /[А-Яа-яЁё]/);
    const options = await last(page).locator("select option").allInnerTexts();
    assert.doesNotMatch(options.join(" "), /[А-Яа-яЁё]/);
  }, { locale: "de-DE" });
});
