"use strict";
// Stage 6 of the design plan: the four interactive science diagrams.
const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium, devices } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const phone = { ...devices["iPhone 13"], reducedMotion: "reduce" };
const DEMOS = ["emulsion", "maillard", "denaturation", "fermentation"];

let browser;
before(async () => { browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" }); });
after(async () => { await browser?.close(); });

async function browse(hash, options, callback, lang = "ru") {
  const context = await browser.newContext({ serviceWorkers: "block", ...options });
  try {
    await context.addInitScript(language => {
      if (localStorage.getItem("seeded")) return;
      localStorage.setItem("seeded", "1");
      localStorage.setItem("foodlab-lang", language);
    }, lang);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && !message.text().includes("Failed to load resource")) errors.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin + "/" + hash, { waitUntil: "load" });
    await page.waitForFunction(() => window.MeloralabNavigation && window.MeloraDemos);
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const set = (page, control, value) => page.locator(`input[data-demo-control="${control}"][value="${value}"]`).check();
const caption = page => page.locator(".demo-now").innerText();
const shown = (page, selector) => page.locator(".demo-stage " + selector).evaluateAll(nodes => nodes.filter(node => Number(node.getAttribute("opacity")) > 0.5).length);
const checkedStep = page => page.locator('input[data-demo-control="step"]:checked').inputValue();
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

for (const lang of ["ru", "de"]) {
  test(`every state of every diagram draws valid shapes and a caption (${lang}, phone 320)`, async () => {
    await browse("#science/interactive/emulsion", { ...phone, viewport: { width: 320, height: 700 } }, async page => {
      for (const id of DEMOS) {
        await page.evaluate(demo => { location.hash = "#science/interactive/" + demo; }, id);
        await page.locator(`[data-demo="${id}"]`).waitFor();
        const result = await page.evaluate(demoId => {
          const demo = window.MeloraDemoData.demos.find(item => item.id === demoId);
          const lists = demo.controls.map(control => control.options.map(option => [control.id, option[0]]));
          lists.push(demo.step.options.map((option, index) => ["step", index]));
          const combos = lists.reduce((all, list) => all.flatMap(combo => list.map(item => combo.concat([item]))), [[]]);
          const bad = [], counts = new Set(), texts = new Set();
          for (const combo of combos) {
            for (const [control, value] of combo) {
              const input = document.querySelector(`input[data-demo-control="${control}"][value="${value}"]`);
              input.checked = true;
              input.dispatchEvent(new Event("change", { bubbles: true }));
            }
            const svg = document.querySelector(".demo-stage svg");
            counts.add(svg.childElementCount);
            texts.add(document.querySelector(".demo-now").textContent);
            if (/NaN|undefined|Infinity/.test(svg.innerHTML + document.querySelector(".demo-page").textContent)) bad.push(JSON.stringify(combo));
          }
          return { bad, combos: combos.length, counts: [...counts], texts: [...texts] };
        }, id);
        assert.deepEqual(result.bad, [], id);
        assert.equal(result.counts.length, 1, id + " keeps the same shapes in every state");
        assert.ok(result.texts.length >= 3 && result.texts.every(text => text.length > 20), id);
        assert.ok(await page.locator(".demo-field").count() <= 3, id);
        assert.ok(await page.locator(".demo-legend li").count() >= 3, id);
        assert.match(await page.locator(".demo-badge").innerText(), lang === "de" ? /keine quantitative Vorhersage/ : /не количественный прогноз/);
        const links = await page.locator(".science-sources a").evaluateAll(nodes => nodes.map(node => node.href));
        assert.ok(links.length >= 1 && links.every(href => href.startsWith("https://")), id);
        if (lang === "de") assert.doesNotMatch(await page.locator(".demo-page").innerText(), /[А-Яа-яЁё]/, id);
        const small = await page.locator(".demo-options span, .demo-actions button, .demo-article").evaluateAll(nodes => nodes.filter(node => node.getBoundingClientRect().height < 44).length);
        assert.equal(small, 0, id + " tap targets");
        assert.equal(await overflow(page), 0, id);
      }
    }, lang);
  });
}

test("the diagrams show the qualitative differences they explain", async () => {
  await browse("#science/interactive/emulsion", phone, async page => {
    assert.equal(await shown(page, "circle.demo-oil"), 0, "no mixing, no drops");
    await set(page, "mix", "weak");
    const large = await shown(page, "circle.demo-oil");
    await set(page, "mix", "strong");
    assert.ok(await shown(page, "circle.demo-oil") > large, "stronger mixing, more drops");
    await set(page, "step", 2);
    assert.equal(await shown(page, "circle.demo-oil"), 0, "without emulsifier the drops merge into a layer");
    assert.equal(await shown(page, "rect.demo-oil"), 1);
    await set(page, "emulsifier", "yes");
    assert.equal(await shown(page, "circle.demo-oil"), 24, "with emulsifier the drops stay apart");
    assert.equal(await shown(page, "circle.demo-ring"), 24);
    await page.locator("[data-demo-reset]").click();
    assert.equal(await checkedStep(page), "0");
    assert.equal(await page.locator('input[data-demo-control="mix"]:checked').inputValue(), "none");

    await page.evaluate(() => { location.hash = "#science/interactive/maillard"; });
    await page.locator('[data-demo="maillard"]').waitFor();
    await set(page, "step", 2);
    await set(page, "heat", "high");
    assert.equal(await shown(page, "rect.demo-meter"), 4);
    await set(page, "surface", "wet");
    assert.equal(await shown(page, "rect.demo-meter"), 3, "a wet surface browns less");
    assert.equal(await shown(page, "circle.demo-drop"), 6);

    await page.evaluate(() => { location.hash = "#science/interactive/denaturation"; });
    await page.locator('[data-demo="denaturation"]').waitFor();
    const beads = () => page.locator(".demo-stage circle.demo-residue").count();
    assert.equal(await beads(), 30);
    assert.equal(await shown(page, "line.demo-bond"), 6);
    await set(page, "protein", "robust");
    await set(page, "step", 1);
    assert.match(await caption(page), /устойчивее/);
    assert.equal(await shown(page, "line.demo-bond"), 6);
    await set(page, "protein", "sensitive");
    assert.equal(await shown(page, "line.demo-bond"), 2, "partly unfolded");
    await set(page, "step", 2);
    assert.equal(await shown(page, "line.demo-bond"), 0);
    assert.equal(await beads(), 30, "the chain keeps every amino acid");

    await page.evaluate(() => { location.hash = "#science/interactive/fermentation"; });
    await page.locator('[data-demo="fermentation"]').waitFor();
    await set(page, "step", 2);
    assert.ok(await shown(page, "circle.demo-gas") > 0);
    assert.equal(await shown(page, "ellipse.demo-bacteria"), 0);
    await set(page, "culture", "lactic");
    assert.equal(await shown(page, "circle.demo-gas"), 0);
    assert.ok(await shown(page, "line.demo-gel") > 0, "casein forms a network");
    assert.match(await page.locator(".demo-legend").innerText(), /молочная кислота/);
    assert.doesNotMatch(await page.locator(".demo-legend").innerText(), /этанол/);
  });
});

test("play steps through, pauses, resumes and stops off screen", async () => {
  await browse("#science/interactive/emulsion", phone, async page => {
    const play = page.locator("[data-demo-play]");
    await set(page, "mix", "strong");
    await play.click();
    assert.match(await play.innerText(), /Пауза/);
    await page.waitForFunction(() => document.querySelector('input[data-demo-control="step"]:checked').value === "1", null, { timeout: 5000 });
    await play.click();
    assert.match(await play.innerText(), /Продолжить/);
    await page.waitForTimeout(2200);
    assert.equal(await checkedStep(page), "1", "paused");
    await play.click();
    await page.waitForFunction(() => document.querySelector('input[data-demo-control="step"]:checked').value === "2", null, { timeout: 5000 });
    assert.match(await play.innerText(), /Показать по шагам/);
    await play.click();
    assert.equal(await checkedStep(page), "0", "starts again from the beginning");
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => /Продолжить|Показать/.test(document.querySelector("[data-demo-play]").textContent), null, { timeout: 5000 });
    await page.waitForTimeout(2200);
    assert.equal(await checkedStep(page), "0", "nothing runs off screen");
  });
});

test("keyboard changes a setting, and the language switch keeps it", async () => {
  await browse("#science/interactive/denaturation", { viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" }, async page => {
    await page.locator('input[data-demo-control="step"][value="0"]').focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await checkedStep(page), "1");
    assert.match(await caption(page), /Часть взаимодействий/);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.demoControl), "step");
    await page.evaluate(() => document.querySelector("#langBtn").click());
    await page.waitForFunction(() => /Wechselwirkungen/.test(document.querySelector(".demo-now").textContent));
    assert.equal(await checkedStep(page), "1", "the setting survives the language change");
  });
});

test("with motion allowed a change is tweened and settles", async () => {
  await browse("#science/interactive/denaturation", { viewport: { width: 1280, height: 900 } }, async page => {
    const last = () => page.locator(".demo-stage circle.demo-residue").last().getAttribute("cx").then(Number);
    const folded = await last();
    await set(page, "step", 2);
    await page.waitForTimeout(900);
    const open = await last();
    assert.ok(Math.abs(open - folded) > 40, "the chain moved");
    await page.waitForTimeout(300);
    assert.equal(await last(), open, "nothing keeps moving");
  });
});

test("diagrams are reachable from Science and from the technology articles", async () => {
  await browse("#science", phone, async page => {
    await page.locator('#sciencePage .science-feature a[href="#science/interactive"]').click();
    await page.locator(".demo-cards").waitFor();
    assert.equal(await page.locator(".demo-cards .science-card").count(), 4);
    for (const [article, demo] of [["emulsification", "emulsion"], ["maillard", "maillard"], ["fermentation", "fermentation"]]) {
      await page.evaluate(id => { location.hash = "#science/technology/" + id; }, article);
      await page.locator(`#sciencePage a.demo-open[href="#science/interactive/${demo}"]`).waitFor();
    }
    await page.locator("#sciencePage a.demo-open").click();
    await page.locator('[data-demo="fermentation"]').waitFor();
    await page.evaluate(() => { location.hash = "#science/interactive/nothing"; });
    await page.waitForFunction(() => /не найдена/.test(document.querySelector("#scienceTitle")?.textContent || ""));
  });
});
