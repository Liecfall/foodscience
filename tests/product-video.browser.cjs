"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { test } = require("node:test");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";

async function browse(options, callback, { failVideo = false } = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const page = await browser.newPage(options);
    const errors = [];
    const mediaRequests = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") {
        return route.fulfill({ contentType: "text/javascript", body: "" });
      }
      if (url.pathname.startsWith("/assets/video/")) {
        mediaRequests.push(url.pathname);
        if (failVideo && url.pathname.endsWith(".mp4")) return route.fulfill({ status: 404 });
      }
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(stat => stat.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });
    await page.goto(origin, { waitUntil: "load" });
    await callback(page, mediaRequests);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

async function assertClosed(page) {
  await page.locator("#productVideoDialog").waitFor({ state: "hidden" });
  await page.waitForFunction(() => {
    const video = document.querySelector("#productVideo");
    return video.paused && video.currentTime === 0 && video.readyState === video.HAVE_NOTHING &&
      video.preload === "none" &&
      !video.hasAttribute("src") && !video.hasAttribute("poster") && !video.querySelector("track") &&
      document.activeElement === document.querySelector("#productVideoOpen");
  });
}

test("overview video is lazy, localizes on reopening and reports unavailable media", async () => {
  await browse({ viewport: { width: 1440, height: 900 } }, async (page, mediaRequests) => {
    const trigger = page.getByRole("button", { name: "Смотреть обзор" });
    const video = page.locator("#productVideo");
    await trigger.waitFor();
    assert.deepEqual(mediaRequests, []);
    assert.equal(await video.getAttribute("preload"), "none");
    assert.equal(await video.getAttribute("src"), null);
    assert.equal(await video.getAttribute("poster"), null);
    assert.equal(await video.locator("track").count(), 0);

    const ruRequest = page.waitForRequest("**/melora-intro-ru.mp4");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog", { name: "Обзор MELORA" }).waitFor();
    assert.equal(await page.locator("#productVideoClose").evaluate(close => close.matches(":focus")), true);
    for (const key of ["Tab", "Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => {
        const active = document.activeElement;
        return active === document.body || Boolean(active?.closest("#productVideoDialog"));
      }), true);
    }
    await ruRequest;
    assert.equal(await video.locator("track").getAttribute("srclang"), "ru");
    assert.equal(await video.locator("track").getAttribute("src"), "assets/video/subtitles-ru.vtt");
    await page.locator("#productVideoError").waitFor();
    assert.equal(await page.locator("#productVideoError").innerText(), "Не удалось загрузить видео.");
    await page.keyboard.press("Escape");
    await assertClosed(page);

    await page.locator('#workspaceSidebar [data-workspace="language"]').click();
    assert.equal(await page.locator("html").getAttribute("lang"), "de");
    const deRequest = page.waitForRequest("**/melora-intro-de.mp4");
    await page.getByRole("button", { name: "Video ansehen" }).click();
    await page.getByRole("dialog", { name: "MELORA im Überblick" }).waitFor();
    await deRequest;
    assert.equal(await video.locator("track").getAttribute("srclang"), "de");
    assert.equal(await video.locator("track").getAttribute("src"), "assets/video/subtitles-de.vtt");
    await page.locator("#productVideoError").waitFor();
    assert.equal(await page.locator("#productVideoError").innerText(), "Das Video konnte nicht geladen werden.");
    await page.getByRole("button", { name: "Schließen" }).click();
    await assertClosed(page);
  }, { failVideo: true });
});

test("mobile overview video fits the screen, loads captions and stops on close", async () => {
  await browse({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true }, async (page, mediaRequests) => {
    const trigger = page.getByRole("button", { name: "Смотреть обзор" });
    const heading = page.locator("#overviewPage .overview-heading").first();
    await trigger.waitFor();
    const [buttonBox, headingBox] = await Promise.all([trigger.boundingBox(), heading.boundingBox()]);
    assert.ok(buttonBox.height >= 44 && buttonBox.x >= headingBox.x + headingBox.width);
    assert.ok(buttonBox.x + buttonBox.width <= 320);
    assert.deepEqual(mediaRequests, []);
    await trigger.tap();
    const dialog = page.getByRole("dialog", { name: "Обзор MELORA" });
    await dialog.waitFor();
    const dialogBox = await dialog.boundingBox();
    assert.ok(dialogBox.x > 0 && dialogBox.x + dialogBox.width < 320);
    const video = page.locator("#productVideo");
    assert.equal(await video.getAttribute("poster"), "assets/video/melora-poster.webp");
    assert.equal(await video.evaluate(element => element.controls && element.playsInline), true);
    await video.evaluate(element => { element.textTracks[0].mode = "hidden"; });
    await page.waitForFunction(() => document.querySelector("#productVideo").textTracks[0]?.cues?.length > 0);
    await video.evaluate(element => element.play());
    await page.waitForFunction(() => document.querySelector("#productVideo").currentTime > 0.1);
    await page.locator("#productVideoClose").tap();
    await assertClosed(page);
  });
});
