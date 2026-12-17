"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const project = path.resolve(__dirname, "../..");
const repository = path.resolve(project, "../..");
const origin = "http://melora-recording.test";
const viewport = { width: 1280, height: 800 };
const locales = {
  ru: {
    apple: "Яблоко",
    pear: "Груша",
    salad: "Фруктовый салат",
    acid: "Лимонная кислота",
  },
  de: {
    apple: "Apfel",
    pear: "Birne",
    salad: "Obstsalat",
    acid: "Citronensäure",
  },
};

async function serveRepository(context) {
  await context.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || route.request().method() !== "GET")
      return route.abort();
    if (url.pathname === "/supabase-config.js") {
      return route.fulfill({ contentType: "text/javascript", body: "" });
    }
    const file = path.resolve(
      repository,
      "." +
        decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (
      !file.startsWith(repository + path.sep) ||
      !(await fs.stat(file).then(
        (stat) => stat.isFile(),
        () => false,
      ))
    ) {
      return route.fulfill({ status: 404 });
    }
    return route.fulfill({ path: file });
  });
}

async function capture(browser, language, record) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    colorScheme: "light",
    reducedMotion: "reduce",
    locale: language === "ru" ? "ru-RU" : "de-DE",
    timezoneId: "Europe/Berlin",
    serviceWorkers: "block",
    ...(record && {
      recordVideo: { dir: path.join(project, "tmp"), size: viewport },
    }),
  });
  try {
    await serveRepository(context);
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (response) => {
      if (response.status() >= 400)
        errors.push(`${response.status()} ${response.url()}`);
    });

    const labels = locales[language];
    const out = path.join(project, "public", language);
    const points = {};
    const get = (selector) => page.locator(selector);
    const workspace = (name) =>
      get(`#workspaceSidebar [data-workspace="${name}"]`);
    const card = (id) => get(`#products .product[data-id="${id}"]`);
    await fs.mkdir(out, { recursive: true });

    const rects = {};
    async function union(locators) {
      const boxes = [];
      for (const locator of locators) {
        const box = await locator.boundingBox();
        if (box) boxes.push(box);
      }
      assert.ok(boxes.length, "empty region");
      const x1 = Math.max(0, Math.min(...boxes.map((b) => b.x)));
      const y1 = Math.max(0, Math.min(...boxes.map((b) => b.y)));
      const x2 = Math.min(viewport.width, Math.max(...boxes.map((b) => b.x + b.width)));
      const y2 = Math.min(viewport.height, Math.max(...boxes.map((b) => b.y + b.height)));
      return [Math.round(x1), Math.round(y1), Math.round(x2 - x1), Math.round(y2 - y1)];
    }
    async function frame(name, focus, region = [focus]) {
      await focus.waitFor();
      await page.evaluate(async () => {
        await document.fonts.ready;
        const visibleImages = Array.from(document.images).filter((image) => {
          const box = image.getBoundingClientRect();
          return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
        });
        await Promise.all(visibleImages.map((image) => image.decode()));
      });
      const box = await focus.boundingBox();
      const x = Math.round(box.x + box.width / 2);
      const y = Math.round(box.y + box.height / 2);
      assert.ok(
        x >= 0 && x < viewport.width && y >= 0 && y < viewport.height,
        `${language}/${name}: focus point outside viewport (${x}, ${y})`,
      );
      points[name] = [x, y];
      rects[name] = await union(region);
      await page.screenshot({
        path: path.join(out, `${name}.png`),
        animations: "disabled",
        caret: "hide",
      });
      process.stdout.write(`${language}/${name}.png\n`);
      if (record) await page.waitForTimeout(600);
    }

    async function center(focus) {
      await focus.evaluate((node) =>
        node.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    }

    await page.goto(origin, { waitUntil: "load" });
    await get("#overviewSearch").waitFor();
    const currentLanguage = await get("html").getAttribute("lang");
    if (currentLanguage !== language) await workspace("language").click();
    assert.equal(await get("html").getAttribute("lang"), language);
    await page.mouse.click(viewport.width - 6, 8);
    const overviewSearch = get("#overviewSearch");
    await frame("home", overviewSearch, [get(".overview-welcome")]);
    await overviewSearch.click();
    await overviewSearch.pressSequentially(labels.apple.slice(0, 2), {
      delay: 75,
    });
    await frame("partial", overviewSearch, [get(".overview-welcome")]);
    await overviewSearch.pressSequentially(labels.apple.slice(2), {
      delay: 75,
    });
    await frame("typing", get("#overviewSearchForm button"), [get(".overview-welcome")]);
    await get("#overviewSearchForm button").click();
    await card("apple").waitFor();
    await frame("search", card("apple"), [card("apple"), get("#products .product").nth(2)]);

    await card("apple").click();
    await get("[data-modal-details]").click();
    assert.equal(await get("#productPageTitle").innerText(), labels.apple);
    await page.mouse.click(viewport.width - 6, 8);
    const compareApple = get('.product-actions [data-compare-id="apple"]');
    await frame("product", compareApple, [get("#productPageTitle"), get(".product-actions")]);
    await get("#ptab-nutrition").click();
    const nutrition = get("#ppanel-nutrition");
    await nutrition.waitFor();
    assert.match(await nutrition.innerText(), /52\s*(?:ккал|kcal)/i);
    await center(nutrition.locator("h2"));
    await frame("nutrients", nutrition.locator("h2"), [nutrition]);
    await compareApple.click();
    assert.equal(await compareApple.getAttribute("aria-pressed"), "true");
    await get("#productBack").click();
    await get("#search").fill(labels.pear);
    const comparePear = card("pear").locator('[data-compare-id="pear"]');
    await comparePear.click();
    await get("[data-compare-open]").click();
    const comparison = get("#compareDialog[open]");
    await comparison.waitFor();
    assert.match(await comparison.innerText(), new RegExp(labels.apple));
    assert.match(await comparison.innerText(), new RegExp(labels.pear));
    const portion = comparison.locator('[data-portion="apple"]');
    await frame("compare", portion, [comparison]);
    await portion.click();

    const portion100 = get('#calculatorPresets [data-grams="100"]');
    const portion200 = get('#calculatorPresets [data-grams="200"]');
    await portion100.click();
    assert.equal(await get("#drawerGrams").inputValue(), "100");
    assert.match(await get("#drawerResult").innerText(), /52/);
    await get("#nutritionDrawer").evaluate((node) =>
      node.scrollTo({ top: 0, behavior: "instant" }),
    );
    await frame("portion", portion200, [get("#calculatorPresets"), get("#drawerResult")]);
    await portion200.click();
    assert.equal(await get("#drawerGrams").inputValue(), "200");
    assert.match(await get("#drawerResult").innerText(), /104/);
    await get("#calculatorMeal").selectOption("snack");
    await center(get("#drawerResult"));
    await frame("calc", get("#drawerResult"), [get("#calculatorPresets"), get("#drawerResult")]);
    await get("#addDiary").click();
    assert.match(await get("#calculatorConfirmation").innerText(), /200/);
    await get("#calculatorOpenDiary").click();
    const diaryEntry = get("#diaryList .diary-item");
    await diaryEntry.waitFor();
    assert.match(await diaryEntry.innerText(), new RegExp(labels.apple));
    assert.match(await diaryEntry.innerText(), /200/);
    await center(diaryEntry);
    await frame("diary", diaryEntry, [diaryEntry]);

    await workspace("recipes").click();
    await get("#dishCreateInDiary").click();
    await get("#dishTitleRu").fill(locales.ru.salad);
    await get("#dishTitleDe").fill(locales.de.salad);
    const ingredient = (index) =>
      get("#dishIngredients .dish-ingredient").nth(index);
    async function fillIngredient(index, name, grams) {
      const row = ingredient(index);
      await row.locator('[data-dish-field="name"]').fill(name);
      await row
        .getByRole("option")
        .filter({ hasText: new RegExp(`^${name}(?:$|\\s)`) })
        .first()
        .click();
      await row.locator('[data-dish-field="grams"]').fill(grams);
    }
    await fillIngredient(0, labels.apple, "200");
    await get('[data-dish-add-row="catalog"]').click();
    await fillIngredient(1, labels.pear, "150");
    await get("#dishPortionCount").fill("2");
    const pearGrams = ingredient(1).locator('[data-dish-field="grams"]');
    await center(pearGrams);
    await frame("ingredients", pearGrams, [get("#dishIngredients")]);
    await get('#dishForm button[data-dish-t="save"]').click();
    const savedDish = get("#dishList .dish-name");
    assert.equal(await savedDish.innerText(), labels.salad);
    await frame("recipe", savedDish, [get("#dishList")]);

    await workspace("science").click();
    const allergens = get('.science-destinations a[href="#science/allergens"]');
    await frame("science", allergens, [get(".science-hero"), get(".science-destinations")]);
    await allergens.click();
    const allergenCard = get(".allergen-card").first();
    await frame("allergens", allergenCard.getByRole("link"), [allergenCard, get(".allergen-card").nth(2)]);
    await workspace("science").click();
    await get('.science-quick a[href="#science/additives/E330" i]')
      .first()
      .click();
    const scienceTitle = get("#scienceTitle");
    await page.locator("#scienceTitle", { hasText: labels.acid }).waitFor();
    assert.equal(await scienceTitle.innerText(), labels.acid);
    await frame("additives", scienceTitle, [get(".science-detail")]);

    await workspace("lab").click();
    await get('a[href="#lab/mass-fraction"]').first().click();
    await get('[data-lab-action="example"]').click();
    const calculate = get('button[form="labForm"][type="submit"]');
    await calculate.click();
    const labResult = get("#labResult.lab-success");
    assert.match(await labResult.innerText(), /\b2(?:[.,]0+)?\s*%/);
    await frame("lab", labResult, [get("#labForm"), labResult]);
    assert.deepEqual(errors, []);
    await fs.writeFile(
      path.join(out, "points.json"),
      JSON.stringify(points, null, 2) + "\n",
    );
    await fs.writeFile(
      path.join(out, "rects.json"),
      JSON.stringify(rects, null, 2) + "\n",
    );

    if (record) {
      const video = page.video();
      await context.close();
      await video.saveAs(
        path.join(project, "tmp", `melora-interface-${language}.webm`),
      );
    }
  } finally {
    await context.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const selected = args.filter((arg) => arg !== "--record");
  assert.ok(
    selected.every((arg) => Object.hasOwn(locales, arg)),
    "Usage: node interface.cjs [ru|de] [--record]",
  );
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(),
  });
  try {
    for (const language of selected.length
      ? new Set(selected)
      : Object.keys(locales)) {
      await capture(browser, language, args.includes("--record"));
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  process.stderr.write(error.stack + "\n");
  process.exitCode = 1;
});
