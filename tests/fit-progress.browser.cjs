"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const axeSource = require.resolve("axe-core/axe.min.js");

// Workouts a few days back from the real clock, so they always fall inside the charts.
const workout = (id, daysAgo, weight) => {
  const when = new Date(Date.now() - daysAgo * 86400000).toISOString();
  return {
    id: "fit:session-000" + id, kind: "session", name: "Всё тело", startedAt: when, endedAt: when, pausedAt: null, pausedMs: 0,
    items: [{ exercise: "goblet-squat", unit: "reps", skipped: false, sets: [{ count: 10, weight, done: true }] },
      { exercise: "plank", unit: "seconds", skipped: false, sets: [{ count: 30 + id, weight: null, done: true }] }]
  };
};
const HISTORY = [workout(1, 16, 12.5), workout(2, 8, 15), workout(3, 0, 17.5)];

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(callback, { url = "/?fit=on#fit/progress", seed = null, ...options } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width: 1280, height: 900 }, ...options });
  try {
    if (seed) {
      await context.addInitScript(records => {
        if (!localStorage.getItem("melora-fit-data-v1")) localStorage.setItem("melora-fit-data-v1", JSON.stringify({ version: 1, records }));
      }, seed);
    }
    const page = await context.newPage();
    const errors = [];
    const state = { answer: true };
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    page.on("dialog", dialog => state.answer ? dialog.accept() : dialog.dismiss());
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
    await callback(page, state);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const saved = page => page.evaluate(() => (JSON.parse(localStorage.getItem("melora-fit-data-v1") || "null")?.records || []).filter(item => item.kind === "progress"));
const chart = (page, name) => page.locator(".fit-chart", { has: page.locator("figcaption", { hasText: name }) });

test("without workouts there is an explanation, no empty chart, and measurements stay closed", async () => {
  await browse(async page => {
    assert.match(await page.locator("#fitPage").innerText(), /Пока нет завершённых тренировок/);
    assert.equal(await page.locator(".fit-chart").count(), 0);
    assert.equal(await page.locator("#fitMeasures").getAttribute("open"), null);
    assert.equal(await page.locator("#fitMeasureForm").isVisible(), false);
  });
});

test("charts show what was saved, by pointer, by keyboard and as a table", async () => {
  await browse(async page => {
    assert.deepEqual(await page.locator(".fit-stats dd").allInnerTexts().then(values => values.length), 2);
    const weekly = chart(page, "Тренировок по неделям");
    assert.equal(await weekly.locator(".fit-bar").count(), 8);
    assert.match(await weekly.locator(".fit-readout").innerText(), /Тренировок: \d/);
    await weekly.locator("summary").click();
    const counts = await weekly.locator("tbody td").allInnerTexts();
    assert.equal(counts.reduce((sum, text) => sum + Number(text.replace(/\D/g, "")), 0), 3);
    await page.getByRole("button", { name: "6 месяцев" }).click();
    assert.equal(await page.getByRole("button", { name: "6 месяцев" }).getAttribute("aria-pressed"), "true");
    assert.equal(await chart(page, "Тренировок по месяцам").locator(".fit-bar").count(), 6);

    const weight = chart(page, "Наибольший вес за тренировку");
    assert.equal(await weight.locator(".fit-dot").count(), 3);
    assert.match(await weight.locator(".fit-readout").innerText(), /17,5 кг/);
    await weight.locator(".fit-plot").focus();
    await page.keyboard.press("ArrowLeft");
    assert.match(await weight.locator(".fit-readout").innerText(), /— 15 кг/);
    await page.keyboard.press("Home");
    assert.match(await weight.locator(".fit-readout").innerText(), /12,5 кг/);
    const box = await weight.locator(".fit-plot").boundingBox();
    await page.mouse.move(box.x + box.width - 2, box.y + 5);
    assert.match(await weight.locator(".fit-readout").innerText(), /17,5 кг/);

    await page.locator("#fitProgressExercise").selectOption("plank");
    assert.match(await chart(page, "Лучший подход, секунды").locator(".fit-readout").innerText(), /33 с$/);
  }, { seed: HISTORY });
});

test("a measurement needs consent, keeps one entry per day and is deleted only after a confirmation", async () => {
  await browse(async (page, state) => {
    await page.locator("#fitMeasures > summary").click();
    const save = page.getByRole("button", { name: "Сохранить замер" });
    const error = page.locator("#fitMeasureError");
    await save.click();
    assert.match(await error.innerText(), /вес или обхват/);
    await page.locator('input[name="weight"]').fill("72,4");
    await save.click();
    assert.match(await error.innerText(), /согласие/);
    assert.equal((await saved(page)).length, 0);
    await page.locator('input[name="consent"]').check();
    await save.dblclick();
    assert.equal(await page.locator("#fitMessage").innerText() !== "", true);
    assert.deepEqual((await saved(page)).map(item => [item.weight, item.waist]), [[72.4, null]]);
    await page.locator('input[name="waist"]').fill("80");
    await save.click();
    assert.deepEqual((await saved(page)).map(item => [item.weight, item.waist]), [[72.4, 80]]);
    assert.equal(await chart(page, "Вес тела").locator(".fit-dot").count(), 1);
    assert.equal(await chart(page, "Обхват талии").locator(".fit-dot").count(), 1);
    assert.equal(await page.locator("#fitMeasures").getAttribute("open"), "");

    await page.reload({ waitUntil: "load" });
    await page.locator("#fitMeasures > summary").click();
    assert.equal(await page.locator('input[name="consent"]').isChecked(), true);
    await page.locator("#fitMeasureList > summary").click();
    const remove = page.getByRole("button", { name: /^Удалить: / });
    state.answer = false;
    await remove.click();
    assert.equal((await saved(page)).length, 1);
    state.answer = true;
    await remove.click();
    assert.equal((await saved(page)).length, 0);
    assert.equal(await page.locator(".fit-chart").count(), 0);
  });
});

test("the progress screen is fully German", async () => {
  await browse(async page => {
    await page.locator("#fitMeasures > summary").click();
    for (const summary of await page.locator(".fit-chart summary").all()) await summary.click();
    assert.match(await page.locator("#fitPage").innerText(), /Regelmäßigkeit/);
    assert.doesNotMatch(await page.locator("#fitPage").textContent(), /[А-Яа-яЁё]/);
    // Workout names are the person's own words.
  }, { seed: HISTORY, locale: "de-DE" });
});

for (const width of [320, 390]) {
  test("on a " + width + " px phone the progress screen fits, with large targets and no axe findings", async () => {
    const seed = [...HISTORY, { id: "fit:progress-0001", kind: "progress", date: "2026-12-01", weight: 72, waist: 80 },
      { id: "fit:progress-0002", kind: "progress", date: "2026-12-15", weight: 71.5, waist: 79 }];
    await browse(async page => {
      await page.locator("#fitMeasures > summary").click();
      await page.locator("#fitMeasureList > summary").click();
      await page.locator(".fit-chart summary").first().click();
      const report = await page.evaluate(() => {
        const small = [...document.querySelectorAll("#fitPage a, #fitPage button, #fitPage select, #fitPage summary, #fitPage input:not([type=checkbox]), #fitPage label.fit-choice, #fitPage .fit-plot")]
          .filter(node => node.offsetParent !== null)
          .map(node => ({ node, box: node.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 0 && (box.width < 43.5 || box.height < 43.5))
          .map(({ node, box }) => node.tagName + " " + (node.name || node.textContent || "").trim().slice(0, 24) + " " + Math.round(box.width) + "x" + Math.round(box.height));
        return { overflow: document.documentElement.scrollWidth - innerWidth, small };
      });
      assert.ok(report.overflow <= 0, "overflows by " + report.overflow + " px");
      assert.deepEqual(report.small, []);
      await page.addScriptTag({ path: axeSource });
      const found = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
      assert.deepEqual(found.violations.map(item => item.id + ": " + item.nodes.map(node => node.target.join(" ")).join(", ")), []);
    }, { viewport: { width, height: 844 }, isMobile: true, hasTouch: true, seed });
  });
}
