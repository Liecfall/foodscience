"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(callback, options) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options || { viewport: { width: 1280, height: 1200 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error" && message.text().indexOf("Failed to load resource") === -1) errors.push("console: " + message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await callback(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function clickTab(page, tab) {
  await page.locator(`[data-ri-tab="${tab}"]`).waitFor({ state: "attached" });
  await page.evaluate(id => document.querySelector(`[data-ri-tab="${id}"]`).click(), tab);
  await page.waitForTimeout(300);
}
async function addChicken(page, grams) {
  const row = page.locator("#dishIngredients .dish-ingredient").first();
  await row.locator('[data-dish-field="name"]').fill("Курин");
  await page.locator("#dishIngredients .dish-ingredient ul li").first().waitFor();
  await page.evaluate(() => document.querySelector("#dishIngredients .dish-ingredient ul li").click());
  await page.waitForTimeout(300);
  await row.locator('[data-dish-field="grams"]').fill(grams);
  await page.locator("#dishIntelligence").waitFor();
  await page.waitForTimeout(400);
}
async function createDraft(page, title) {
  await page.locator("#dishCreateInDiary").click();
  await page.locator("#dishBuilder").waitFor();
  await page.locator("#dishTitleRu").fill(title);
  await addChicken(page, "100");
}
async function save(page) {
  await page.locator('#dishForm button[type="submit"]').first().click();
  await page.locator("#dishListView").waitFor();
}
async function edit(page, index) {
  await page.locator('#dishList [data-dish-action="edit"]').nth(index).click();
  await page.locator("#dishBuilder").waitFor();
  await page.locator("#dishIntelligence").waitFor();
  await page.waitForTimeout(300);
}
async function openRecipes(page) {
  await page.locator('#workspaceSidebar [data-workspace="recipes"]').click();
  await page.locator("#recipesPage").waitFor();
}

test("allergen marks survive save/reopen, do not leak into drafts, legacy draft is ignored", async () => {
  await browse(async page => {
    await openRecipes(page);
    await createDraft(page, "Первое");
    await clickTab(page, "allergens");
    await page.locator('[data-allergen="milk"]').selectOption("contains");
    await save(page);
    await edit(page, 0);
    await clickTab(page, "allergens");
    assert.equal(await page.locator('[data-allergen="milk"]').inputValue(), "contains");

    await page.locator("#dishBack").click();
    await page.waitForTimeout(300);
    await createDraft(page, "Второе");
    await clickTab(page, "allergens");
    assert.equal(await page.locator('[data-allergen="milk"]').inputValue(), "unknown");

    const storage = await page.evaluate(() => {
      const ui = window.MeloraRecipeIntelligenceUI;
      const legacy = { draft: { milk: "contains" } };
      localStorage.setItem("melora-recipe-allergens-v1", JSON.stringify(legacy));
      localStorage.setItem("melora-recipe-allergens-v2", JSON.stringify({ "user-a|draft:temp-a": { milk: "contains" } }));
      ui.onSaved("user-a", "draft:temp-a", "dish:recipe-a");
      ui.onCancel("user-a", "draft:temp-b");
      return JSON.parse(localStorage.getItem("melora-recipe-allergens-v2") || "{}");
    });
    assert.ok(storage["user-a|dish:recipe-a"], "marks migrated to stable recipe id");
    assert.equal(storage["user-a|draft:temp-a"], undefined, "draft key removed after save");
    assert.equal(storage["user-a|draft:temp-b"], undefined, "cancelled draft removed");
    assert.equal(storage["draft"], undefined, "legacy shared draft key is not used");
  });
});

test("scaling modes, focus retention, limits and copy preview", async () => {
  await browse(async page => {
    await openRecipes(page);
    await createDraft(page, "Масштаб");
    await save(page);
    await edit(page, 0);
    await clickTab(page, "scaling");

    await page.locator("[data-scale-value]").fill("");
    await page.waitForTimeout(300);
    const field = page.locator("[data-scale-value]");
    await field.focus();
    await field.pressSequentially("42", { delay: 80 });
    assert.equal(await page.locator("[data-scale-value]").inputValue(), "42");
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-scale-value")), true);

    await page.locator("[data-scale-mode]").selectOption("mass");
    await page.waitForTimeout(300);
    await page.locator("[data-scale-basis]").selectOption("input");
    await page.waitForTimeout(300);
    await page.locator("[data-scale-value]").fill("200");
    await page.waitForTimeout(400);
    assert.match(await page.locator("#dishIntelligence .ri-panel").innerText(), /Исходная масса копии:\s*200/);

    await page.locator("[data-scale-mode]").selectOption("portions");
    await page.waitForTimeout(300);
    await page.locator("[data-scale-value]").fill("4");
    await page.waitForTimeout(400);
    assert.match(await page.locator("#dishIntelligence .ri-panel").innerText(), /Порции копии:\s*4/);

    await page.locator("[data-scale-mode]").selectOption("mass");
    await page.locator("[data-scale-basis]").selectOption("output");
    await page.locator("[data-scale-value]").fill("999999999");
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-dishes-v1") || "{}").items?.length);
    await page.evaluate(() => { const ui = window.MeloraRecipeIntelligenceUI; const original = ui.context.onScaleCopy; ui.context.onScaleCopy = scaled => { const result = original(scaled); window.__scaleResult = result; window.__scaleScaled = scaled; return result; }; });
    await page.evaluate(() => document.querySelector("[data-scale-copy]").click());
    await page.waitForTimeout(500);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-dishes-v1") || "{}").items?.length);
    assert.equal(after, before, "invalid oversized copy is not saved");
    assert.equal(await page.evaluate(() => window.__scaleResult?.error), "limits", "scaled recipe rejected by buildRecipe");

    assert.match(await page.locator("#dishIntelligence .ri-error").innerText(), /ограничения|Grenzen/);
    assert.equal(await page.locator("[data-scale-copy]").isDisabled(), true);
    await page.locator("[data-scale-value]").fill("200");
    await page.waitForTimeout(500);
    assert.equal(await page.locator("#dishIntelligence .ri-error").count(), 0, "error is cleared after correction");
    assert.equal(await page.locator("[data-scale-copy]").isDisabled(), false);
    await page.locator("[data-scale-copy]").click();
    await page.waitForTimeout(500);
    const corrected = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-dishes-v1") || "{}").items?.length);
    assert.equal(corrected, before + 1, "corrected value saves the copy");
  });
});

test("comparison excludes current recipe from options and selection", async () => {
  await browse(async page => {
    await openRecipes(page);
    await createDraft(page, "Первая");
    await save(page);
    await createDraft(page, "Вторая");
    await save(page);
    await edit(page, 0);
    await clickTab(page, "compare");
    const values = [];
    for (const option of await page.locator("#dishIntelligence [data-compare-id] option").all()) values.push(await option.getAttribute("value"));
    const currentId = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-dishes-v1")).items[0].id);
    assert.equal(values.includes(currentId), false);
    await page.locator("#dishIntelligence [data-compare-id]").selectOption({ index: 1 });
    await page.waitForTimeout(400);
    assert.equal(await page.locator("#dishIntelligence .ri-table").count(), 1);
    await page.locator("#dishBack").click();
    await page.waitForTimeout(300);
    await edit(page, 1);
    await clickTab(page, "compare");
    const secondValues = [];
    const secondId = await page.evaluate(() => JSON.parse(localStorage.getItem("foodlab-dishes-v1")).items[1].id);
    for (const option of await page.locator("#dishIntelligence [data-compare-id] option").all()) secondValues.push(await option.getAttribute("value"));
    assert.equal(secondValues.includes(secondId), false);
  });
});


test("account switching cancels the previous scope's unsaved allergen draft only", async () => {
  await browse(async page => {
    await page.evaluate(() => {
      window.MeloralabAccountSync = { getState: () => ({ scope: "user-a" }) };
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
    });
    await openRecipes(page);
    await createDraft(page, "Черновик для A");
    await clickTab(page, "allergens");
    await page.locator('[data-allergen="milk"]').selectOption("contains");
    const draft = await page.evaluate(() => {
      const ctx = window.MeloraRecipeIntelligenceUI.context;
      const key = "melora-recipe-allergens-v2";
      const all = JSON.parse(localStorage.getItem(key) || "{}");
      const draftKey = ctx.scope + "|" + ctx.draftKey;
      const mark = all[draftKey];
      all["user-a|dish:saved-a"] = { milk: "contains" };
      all["user-b|dish:saved-b"] = { milk: "cross" };
      localStorage.setItem(key, JSON.stringify(all));
      return { draftKey, mark };
    });
    assert.match(draft.draftKey, /^user-a\|draft:/);
    assert.equal(draft.mark.milk, "contains");
    const after = await page.evaluate(() => {
      window.MeloralabAccountSync = { getState: () => ({ scope: "user-b" }) };
      window.dispatchEvent(new Event("meloralab:account-data-loaded"));
      return JSON.parse(localStorage.getItem("melora-recipe-allergens-v2") || "{}");
    });
    assert.equal(await page.locator("#dishBuilder").isVisible(), false);
    assert.equal(after[draft.draftKey], undefined);
    assert.deepEqual(after["user-a|dish:saved-a"], { milk: "contains" });
    assert.deepEqual(after["user-b|dish:saved-b"], { milk: "cross" });
  });
});

test("opening consecutive recipe drafts does not steal focus from an ingredient before the next animation frame", async () => {
  await browse(async page => {
    await openRecipes(page);
    for (let attempt = 0; attempt < 3; attempt++) {
      // Execute the early focus and input in the same frame as the new editor.
      // This reproduces the race without relying on fixed sleeps or CI speed.
      await page.evaluate(() => {
        document.getElementById("dishCreateInDiary").click();
        const input = document.querySelector('#dishIngredients [data-dish-field="name"]');
        input.focus();
        input.value = "Курин";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const input = page.locator('#dishIngredients [data-dish-field="name"]').first();
      assert.equal(await input.evaluate(node => node === document.activeElement), true, "draft " + (attempt + 1));
      assert.equal(await input.getAttribute("aria-expanded"), "true");
      await page.locator('#dishIngredients [role="option"]').first().waitFor();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await page.locator('#dishIngredients [data-dish-field="grams"]').fill("100");
      await page.locator("#dishTitleRu").fill("Черновик " + (attempt + 1));
      await page.locator("#dishIntelligence").waitFor();
      await page.locator("#dishBack").click();
      await page.locator("#dishListView").waitFor();
    }
  });
});
