"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

const TEMPLATE = {
  id: "fit:template-0001", kind: "template", name: "Всё тело",
  items: [{ exercise: "goblet-squat", sets: 2, target: 12 }, { exercise: "plank", sets: 1, target: 30 }]
};

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(callback, { url = "/?fit=on#fit/training", seed = null, ...options } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width: 1280, height: 900 }, ...options });
  try {
    if (seed) {
      await context.addInitScript(records => {
        if (!localStorage.getItem("melora-fit-data-v1")) localStorage.setItem("melora-fit-data-v1", JSON.stringify({ version: 1, records }));
      }, seed);
    }
    const page = await context.newPage();
    const errors = [];
    const asked = []; // Texts of the confirmation dialogs; `answer` decides the next one.
    const state = { answer: true };
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("dialog", dialog => { asked.push(dialog.message()); return state.answer ? dialog.accept() : dialog.dismiss(); });
    await page.route("**/*", async route => {
      const target = new URL(route.request().url());
      if (target.origin !== origin) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + url, { waitUntil: "load" });
    // Scripts and stylesheets that follow the page restyle it, and under reduced motion that is a short transition which
    // ends only with the next frame: a click in between misses.
    await page.waitForFunction(() => window.MeloralabLateReady && [...document.querySelectorAll("link[rel=stylesheet]")].every(link => link.sheet) && !document.getAnimations().length);
    await page.waitForSelector("#fitTitle");
    await callback(page, { asked, state });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const records = (page, kind) => page.evaluate(name =>
  (JSON.parse(localStorage.getItem("melora-fit-data-v1") || "null")?.records || []).filter(item => item.kind === name), kind);
const go = async (page, hash, ready) => {
  await page.evaluate(next => { location.hash = next; }, hash);
  await page.waitForSelector(ready);
};
const title = (page, text) => page.waitForFunction(expected => document.querySelector("#fitTitle")?.innerText === expected, text);
const exercise = (page, name) => page.locator("#fitSessionItems > li", { has: page.getByRole("heading", { name }) });
const addExercise = async (page, id) => {
  await page.locator('select[name="exercise"]').selectOption(id);
  await page.locator("#fitAddExercise").click();
};
const startFromTemplate = async page => {
  await page.getByRole("button", { name: "Начать: Всё тело" }).dblclick();
  await page.waitForSelector("#fitSessionItems");
};

test("a template is checked, saved once, changed and deleted only after a confirmation", async () => {
  await browse(async (page, { state }) => {
    await page.getByRole("link", { name: "Новый шаблон" }).click();
    await page.waitForSelector("#fitTemplateForm");
    const save = page.getByRole("button", { name: "Сохранить шаблон" });
    await save.click();
    assert.match(await page.locator("#fitTemplateError").innerText(), /Введите название/);
    await page.locator("#fitTemplateName").fill("Ноги дома");
    await save.click();
    assert.match(await page.locator("#fitTemplateError").innerText(), /хотя бы одно/);
    await addExercise(page, "squat-bodyweight");
    await addExercise(page, "plank");
    const sets = page.getByRole("textbox", { name: "Подходы: Приседания" });
    await sets.fill("0");
    await save.click();
    assert.match(await page.locator("#fitTemplateError").innerText(), /от 1 до 20/);
    assert.equal(await sets.getAttribute("aria-invalid"), "true");
    assert.equal((await records(page, "template")).length, 0);
    await sets.fill("2");
    await save.dblclick();
    await title(page, "Тренировки");
    let saved = await records(page, "template");
    assert.equal(saved.length, 1);
    assert.deepEqual(saved[0].items, [{ exercise: "squat-bodyweight", sets: 2, target: 10 }, { exercise: "plank", sets: 3, target: 30 }]);

    await page.getByRole("link", { name: "Изменить" }).click();
    await page.waitForSelector("#fitTemplateForm");
    await page.getByRole("button", { name: "Выше: Планка на предплечьях" }).click();
    await page.getByRole("button", { name: "Удалить: Приседания" }).click();
    await save.click();
    await title(page, "Тренировки");
    saved = await records(page, "template");
    assert.deepEqual(saved.map(item => item.items.map(row => row.exercise)), [["plank"]]);

    state.answer = false;
    await page.getByRole("button", { name: "Удалить: Ноги дома" }).click();
    assert.equal((await records(page, "template")).length, 1);
    state.answer = true;
    await page.getByRole("button", { name: "Удалить: Ноги дома" }).click();
    await page.waitForFunction(() => /Шаблонов пока нет/.test(document.querySelector("#fitPage").innerText));
    assert.equal((await records(page, "template")).length, 0);
  });
});

test("a workout survives a reload, keeps only ticked sets and can be repeated", async () => {
  await browse(async (page, { asked, state }) => {
    await startFromTemplate(page);
    assert.equal((await records(page, "session")).length, 1, "a double tap starts one workout");
    const squat = exercise(page, "Приседания с гантелью у груди");
    await squat.locator('input[data-field="count"]').first().fill("8");
    await squat.locator('input[data-field="weight"]').first().fill("22,5");
    await squat.locator(".fit-set-done input").first().check();
    await squat.locator('input[data-field="weight"]').nth(1).fill("много");
    assert.equal(await squat.locator('input[data-field="weight"]').nth(1).getAttribute("aria-invalid"), "true");
    await squat.getByRole("button", { name: /^\+ подход/ }).click();
    assert.equal(await squat.locator(".fit-set:not(.fit-set-head)").count(), 3);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.action), "add");
    const plank = exercise(page, "Планка на предплечьях");
    await plank.getByRole("button", { name: /^Пропустить/ }).click();
    assert.match(await plank.innerText(), /Пропущено/);
    await plank.getByRole("button", { name: /^Вернуть/ }).click();

    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#fitSessionItems");
    assert.equal(await squat.locator('input[data-field="count"]').first().inputValue(), "8");
    assert.equal(await squat.locator('input[data-field="weight"]').first().inputValue(), "22,5");
    assert.equal(await squat.locator('input[data-field="weight"]').nth(1).inputValue(), "");
    assert.equal(await squat.locator(".fit-set-done input").first().isChecked(), true);
    assert.equal(await squat.locator(".fit-set:not(.fit-set-head)").count(), 3);

    await page.locator("#fitPause").click();
    assert.equal(await page.locator("#fitPause").innerText(), "Продолжить");
    const clock = await page.locator(".fit-clock").innerText();
    await page.waitForTimeout(1300);
    assert.equal(await page.locator(".fit-clock").innerText(), clock);
    assert.ok((await records(page, "session"))[0].pausedAt);
    await page.locator("#fitPause").click();
    assert.equal((await records(page, "session"))[0].pausedAt, null);

    // While it runs, the dashboard and the list lead back to it and offer no second start.
    await go(page, "#fit", "#fitPage .fit-area");
    await page.getByRole("link", { name: "Продолжить тренировку" }).click();
    await page.waitForSelector("#fitSessionItems");
    await go(page, "#fit/training", ".fit-running");
    assert.equal(await page.locator("#fitStartEmpty").count(), 0);
    assert.equal(await page.getByRole("button", { name: "Начать: Всё тело" }).count(), 0);
    await page.locator(".fit-running").getByRole("link").click();
    await page.waitForSelector("#fitSessionItems");

    state.answer = false;
    await page.locator("#fitFinish").click();
    assert.match(asked.at(-1), /1 \/ 4/);
    assert.equal((await records(page, "session"))[0].endedAt, null);
    state.answer = true;
    await page.locator("#fitFinish").click();
    await page.waitForSelector("#fitSessionSummary");
    assert.match(await page.locator("#fitSessionSummary").innerText(), /8 повт\. × 22,5 кг/);
    const [done] = await records(page, "session");
    assert.ok(done.endedAt);
    assert.deepEqual(done.items.map(item => [item.exercise, item.sets.length]), [["goblet-squat", 1]]);

    await page.locator("#fitAgain").click();
    await page.waitForSelector("#fitSessionItems");
    assert.equal(await squat.locator('input[data-field="weight"]').first().inputValue(), "22,5");
    assert.equal(await squat.locator(".fit-set-done input").first().isChecked(), false);
    assert.equal((await records(page, "session")).length, 2);
    await page.locator("#fitSessionDelete").click();
    await title(page, "Тренировки");
    assert.match(await page.locator("#fitPage").innerText(), /История[\s\S]*Всё тело/);
    assert.deepEqual((await records(page, "session")).map(item => item.id), [done.id]);
  }, { seed: [TEMPLATE] });
});

test("a ticked set starts a rest countdown that can be extended, ended or switched off", async () => {
  await browse(async page => {
    await page.clock.install();
    await startFromTemplate(page);
    const bar = page.locator("#fitRest");
    const boxes = exercise(page, "Приседания с гантелью у груди").locator(".fit-set-done input");
    assert.equal(await bar.isVisible(), false);
    await boxes.first().check();
    assert.match(await bar.innerText(), /Отдых\s*01:(30|29)/);
    // A phone: the bar stays on the screen, above the tab bar, while the exercises are scrolled.
    await page.setViewportSize({ width: 320, height: 640 });
    await page.evaluate(() => document.querySelector("#fitSessionItems").scrollIntoView({ behavior: "instant" }));
    const box = await bar.boundingBox(), tabs = await page.locator(".mobile-journal-nav").boundingBox();
    assert.ok(box.y > 0 && box.y + box.height <= tabs.y + 1, JSON.stringify({ box, tabs }));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);

    // A set ticked at the very bottom of the screen is scrolled clear of the bar.
    await boxes.first().uncheck();
    await boxes.nth(1).evaluate(input => window.scrollBy({ top: input.getBoundingClientRect().bottom - innerHeight + 4, behavior: "instant" }));
    await boxes.nth(1).evaluate(input => input.click());
    const tick = await boxes.nth(1).boundingBox(), over = await bar.boundingBox();
    assert.ok(tick.y + tick.height <= over.y, JSON.stringify({ tick, over }));
    await boxes.nth(1).evaluate(input => input.click());
    await boxes.first().check();

    await page.getByRole("button", { name: "+30 с" }).click();
    assert.match(await bar.innerText(), /0(2:00|1:5\d)/);
    await page.clock.fastForward("02:05");
    await page.waitForFunction(() => /Отдых окончен/.test(document.querySelector("#fitRest").innerText));
    assert.equal(await page.locator("#fitMessage").innerText(), "Отдых окончен");
    await page.getByRole("button", { name: "Закрыть" }).click();
    assert.equal(await bar.isVisible(), false);

    // Taking a tick back ends the countdown it started.
    await boxes.nth(1).check();
    assert.equal(await bar.isVisible(), true);
    await boxes.nth(1).uncheck();
    assert.equal(await bar.isVisible(), false);

    await page.locator("#fitRestLength").selectOption("0");
    await boxes.nth(1).check();
    assert.equal(await bar.isVisible(), false);
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#fitSessionItems");
    assert.equal(await page.locator("#fitRestLength").inputValue(), "0", "the choice stays on the device");
  }, { seed: [TEMPLATE] });
});

test("an empty workout takes exercises and is not saved as history without a ticked set", async () => {
  await browse(async page => {
    await page.locator("#fitStartEmpty").click();
    await page.waitForSelector("#fitSessionItems", { state: "attached" });
    await page.locator("#fitFinish").click();
    assert.match(await page.locator("#fitMessage").innerText(), /хотя бы один подход/);
    await addExercise(page, "walking");
    const walking = exercise(page, "Быстрая ходьба");
    assert.equal(await walking.locator('input[data-field="count"]').count(), 3);
    assert.equal(await walking.locator('input[data-field="weight"]').count(), 0);
    await walking.getByRole("button", { name: /^− подход/ }).click();
    assert.equal(await walking.locator('input[data-field="count"]').count(), 2);
    const [session] = await records(page, "session");
    assert.equal(session.endedAt, null);
    assert.equal(session.name, "Тренировка");
  });
});

test("the catalogue can be searched and filtered, and is fully German", async () => {
  const profile = { id: "fit:profile-main", kind: "profile", equipment: ["none"] };
  await browse(async page => {
    await page.waitForSelector("#fitExerciseList li");
    assert.doesNotMatch(await page.locator("#fitPage").textContent(), /[А-Яа-яЁё]/);
    const names = () => page.locator("#fitExerciseList summary").allInnerTexts();
    assert.equal(await page.locator("#fitExerciseMine").isChecked(), true);
    await page.locator("#fitExerciseGroup").selectOption("chest");
    assert.deepEqual(await names(), ["Liegestütze", "Liegestütze an der Erhöhung"]);
    await page.locator("#fitExerciseMine").uncheck();
    assert.ok((await names()).includes("Bankdrücken"));
    await page.locator("#fitExerciseSearch").fill("liegestutze");
    assert.equal((await names()).length, 2);
    await page.locator("#fitExerciseSearch").fill("zzz");
    assert.match(await page.locator("#fitPage").innerText(), /Nichts gefunden/);
  }, { url: "/?fit=on#fit/training/exercises", locale: "de-DE", seed: [profile] });
});

test("an address of a deleted workout or template says so", async () => {
  await browse(async page => {
    assert.match(await page.locator("#fitPage").innerText(), /Такой тренировки нет/);
    await go(page, "#fit/training/template/fit:no-such-record", "#fitTitle");
    await page.waitForFunction(() => /Такого шаблона нет/.test(document.querySelector("#fitPage").innerText));
  }, { url: "/?fit=on#fit/training/session/fit:no-such-record" });
});

test("unreadable data is reported and left as it is", async () => {
  await browse(async page => {
    await page.evaluate(() => localStorage.setItem("melora-fit-data-v1", "{broken"));
    await go(page, "#fit/training/session/fit:0123456789abcdef", "#fitTitle");
    await page.waitForFunction(() => /Не удалось прочитать данные тренировок/.test(document.querySelector("#fitPage").innerText));
    assert.equal(await page.evaluate(() => localStorage.getItem("melora-fit-data-v1")), "{broken");
  }, { url: "/?fit=on#fit" });
});

test("a workout is planned in the calendar, done, repeated weekly and taken off again", async () => {
  await browse(async page => {
    const day = key => page.locator('.fit-day[data-day="' + key + '"]');
    const [today, first] = await page.evaluate(() => {
      const now = new Date(), key = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, "0")).join("-");
      return [key(now), key(new Date(now.getFullYear(), now.getMonth() + 1, 1))];
    });
    const plan = async () => (await records(page, "template"))[0];

    assert.equal(await page.locator("#fitToday").count(), 0);
    await page.getByRole("link", { name: "Календарь тренировок" }).click();
    await page.waitForSelector("#fitDayHead");
    assert.equal(await day(today).getAttribute("aria-current"), "date");
    await page.locator("#fitPlanAdd").click();
    assert.deepEqual((await plan()).dates, [today]);
    assert.match(await day(today).getAttribute("aria-label"), /Запланировано: Всё тело/);
    assert.equal(await page.evaluate(() => document.activeElement.id), "fitDayHead");
    await page.locator("#fitPlanAdd").click();
    assert.deepEqual((await plan()).dates, [today], "planning a planned day changes nothing");

    // The editor does not show the plan and must not lose it.
    await go(page, "#fit/training/template/" + TEMPLATE.id, "#fitTemplateForm");
    await page.getByRole("button", { name: "Сохранить шаблон" }).click();
    await title(page, "Тренировки");
    assert.deepEqual((await plan()).dates, [today]);

    await page.locator("#fitToday").getByRole("button", { name: "Начать: Всё тело" }).click();
    await page.waitForSelector("#fitSessionItems");
    await exercise(page, "Приседания с гантелью у груди").locator(".fit-set-done input").first().check();
    await page.locator("#fitFinish").click();
    await page.waitForSelector("#fitSessionSummary");
    await go(page, "#fit/training/calendar", "#fitDayHead");
    assert.match(await day(today).getAttribute("aria-label"), /Выполнено: Всё тело/);
    assert.doesNotMatch(await day(today).getAttribute("aria-label"), /Запланировано/);
    assert.match(await page.locator("#fitDay").innerText(), /Выполнено · Упражнений: 1/);

    await page.locator("#fitNextMonth").click();
    assert.equal(await day(first).getAttribute("aria-pressed"), "true");
    assert.match(await page.locator("#fitDay").innerText(), /нет/);
    await page.locator("#fitPlanWeekly").check();
    await page.locator("#fitPlanAdd").click();
    assert.equal((await plan()).weekdays.length, 1);
    assert.ok(await page.locator(".fit-day .fit-mark-plan").count() >= 4, "every week of the month is marked");
    assert.equal(await page.locator("#fitDay").getByRole("button", { name: "Начать: Всё тело" }).count(), 0, "a later day cannot be started");
    await page.getByRole("button", { name: "Убрать повтор: Всё тело" }).click();
    assert.equal((await plan()).weekdays, undefined);
    assert.equal(await page.locator(".fit-day .fit-mark-plan").count(), 0);

    // A past day takes no plans.
    await page.locator("#fitPrevMonth").click();
    await page.locator("#fitPrevMonth").click();
    assert.equal(await page.locator("#fitPlanAdd").count(), 0);
  }, { seed: [TEMPLATE] });
});

for (const width of [320, 390]) {
  test("on a " + width + " px phone the training screens fit, with large targets and no axe findings", async () => {
    const past = {
      id: "fit:past-00000001", kind: "session", name: "Всё тело", startedAt: "2026-12-20T10:00:00.000Z", endedAt: "2026-12-20T10:40:00.000Z", pausedAt: null, pausedMs: 0,
      items: [{ exercise: "goblet-squat", unit: "reps", skipped: false, sets: [{ count: 12, weight: 22.5, done: true }] }]
    };
    await browse(async page => {
      const check = async where => {
        const report = await page.evaluate(() => {
          const small = [...document.querySelectorAll("#fitPage a, #fitPage button, #fitPage select, #fitPage summary, #fitPage input:not([type=checkbox]), #fitPage label.fit-choice, #fitPage label.fit-set-done")]
            .filter(node => node.offsetParent !== null)
            .map(node => ({ node, box: node.getBoundingClientRect() }))
            .filter(({ box }) => box.width > 0 && (box.width < 43.5 || box.height < 43.5))
            .map(({ node, box }) => node.tagName + " " + (node.name || node.textContent || "").trim().slice(0, 24) + " " + Math.round(box.width) + "x" + Math.round(box.height));
          return { overflow: document.documentElement.scrollWidth - innerWidth, small };
        });
        assert.ok(report.overflow <= 0, where + " overflows by " + report.overflow + " px");
        assert.deepEqual(report.small, [], where);
        await page.addScriptTag({ path: axeSource });
        const found = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
        assert.deepEqual(found.violations.map(item => item.id + ": " + item.nodes.map(node => node.target.join(" ")).join(", ")), [], where);
      };
      await check("overview");
      await go(page, "#fit/training/exercises", "#fitExerciseList li");
      await page.locator("#fitExerciseList summary").first().click();
      await check("catalogue");
      await go(page, "#fit/training/session/" + past.id, "#fitSessionSummary");
      await check("summary");
      await go(page, "#fit/training/template/" + TEMPLATE.id, "#fitTemplateForm");
      await check("editor");
      await go(page, "#fit/training", "#fitStartEmpty");
      await startFromTemplate(page);
      await page.locator("#fitSessionItems summary").first().click();
      await check("session");
      await page.locator("#fitSessionItems .fit-set-done input").first().check();
      await check("session with the rest countdown");
      await go(page, "#fit/training", ".fit-running");
      await check("overview with a running workout");
      await go(page, "#fit/training/calendar", "#fitDayHead");
      await page.locator("#fitPlanWeekly").check();
      await page.locator("#fitPlanAdd").click();
      await check("calendar");
      await go(page, "#fit", "#fitPage .fit-area");
      await check("dashboard");
    }, { viewport: { width, height: 844 }, isMobile: true, hasTouch: true, seed: [TEMPLATE, past] });
  });
}
