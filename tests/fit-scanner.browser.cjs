"use strict";

const assert = require("node:assert/strict");
const { test, before, after } = require("node:test");
const { launch, browse, ean13, barcodePng, packetPng, photo, axeSource } = require("./fit-camera-harness.cjs");

const CODE = "4006381333931";

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

// A camera that shows a drawn barcode (or a blank wall) and remembers the tracks it handed out.
function fakeCamera({ bits, deny }) {
  window.__tracks = [];
  navigator.mediaDevices.getUserMedia = async () => {
    if (deny) throw new DOMException("denied", "NotAllowedError");
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const context = canvas.getContext("2d");
    const draw = () => {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, 640, 480);
      context.fillStyle = "#000";
      [...bits].forEach((bit, i) => { if (bit === "1") context.fillRect(130 + i * 4, 120, 4, 240); });
    };
    draw();
    setInterval(draw, 60);
    const stream = canvas.captureStream(15);
    window.__tracks.push(...stream.getTracks());
    return stream;
  };
}

const camera = (code, more) => ({ init: fakeCamera, initArg: { bits: code ? ean13(code) : "", ...more } });
const tracks = page => page.evaluate(() => window.__tracks.map(track => track.readyState));
const ended = page => page.waitForFunction(() => window.__tracks.length > 0 && window.__tracks.every(track => track.readyState === "ended"));
const running = page => page.waitForFunction(() => window.__tracks.length > 0 && document.querySelector(".fit-video")?.videoWidth > 0);

test("nothing of the scanner is loaded before it is used", async () => {
  await browse(browser, async (page, { asked }) => {
    assert.deepEqual(asked.filter(line => /scanner|ocr|label-parse|vendor\/(zxing|tesseract)/.test(line)), []);
  });
});

test("a barcode photo fills the code, also when it is turned, without asking Open Food Facts", async () => {
  await browse(browser, async (page, { asked }) => {
    for (const turned of [false, true]) {
      await page.locator("#fitCode").fill("");
      await page.locator("#fitCodePhoto").setInputFiles(photo("code.png", await barcodePng(page, CODE, { turned })));
      await page.locator("#fitPhotoNote").getByText("Код прочитан: " + CODE).waitFor();
      assert.equal(await page.locator("#fitCode").inputValue(), CODE);
      await page.locator("#fitOffFind").waitFor();
    }
    assert.equal(asked.filter(line => line.endsWith(".wasm")).length, 1);
    assert.ok(asked.every(line => line.startsWith("GET ")));
  });
});

test("a small or slanted code in a full phone photo is still read", { timeout: 120000 }, async () => {
  await browse(browser, async page => {
    for (const packet of [{ module: 2 }, { module: 6, angle: 45 }, { module: 6, angle: -35 }]) {
      await page.locator("#fitCode").fill("");
      await page.locator("#fitCodePhoto").setInputFiles(photo("packet.png", await packetPng(page, CODE, packet)));
      await page.locator("#fitPhotoNote").getByText("Код прочитан: " + CODE).waitFor();
    }
  });
});

test("a photo without a barcode and a broken file are explained", async () => {
  await browse(browser, async page => {
    await page.locator("#fitCodePhoto").setInputFiles(photo("wall.png", await barcodePng(page, "")));
    await page.locator("#fitPhotoNote").getByText(/Штрихкод на фото не найден/).waitFor();
    assert.equal(await page.locator("#fitCode").inputValue(), "");
    await page.locator("#fitCodePhoto").setInputFiles(photo("broken.png", Buffer.from("not an image")));
    await page.locator("#fitPhotoNote").getByText(/Это фото не удалось прочитать/).waitFor();
  });
});

test("the browser's own detector is used where it reads EAN", async () => {
  const native = () => {
    window.BarcodeDetector = class {
      static async getSupportedFormats() { return ["ean_13", "qr_code"]; }
      async detect() { return [{ rawValue: "4006381333931" }]; }
    };
  };
  await browse(browser, async (page, { asked }) => {
    await page.locator("#fitCodePhoto").setInputFiles(photo("code.png", await barcodePng(page, CODE)));
    await page.locator("#fitPhotoNote").getByText("Код прочитан: " + CODE).waitFor();
    assert.deepEqual(asked.filter(line => line.includes("zxing")), []);
  }, { init: native });
});

test("the camera reads the code and switches itself off", async () => {
  await browse(browser, async page => {
    await page.locator("#fitCamera").click();
    await page.locator("#fitPhotoNote").getByText("Код прочитан: " + CODE).waitFor();
    await ended(page);
    assert.equal(await page.locator(".fit-camera").isVisible(), false);
    assert.equal(await page.locator("#fitCamera").isVisible(), true);
    assert.equal(await page.locator("#fitCode").inputValue(), CODE);
  }, camera(CODE));
});

test("the camera is released by the button, another screen, a hidden tab and a hidden page", async () => {
  await browse(browser, async page => {
    const start = async () => {
      await page.evaluate(() => { window.__tracks.length = 0; });
      await page.locator("#fitCamera").click();
      await running(page);
      assert.deepEqual(await tracks(page), ["live"]);
    };
    await start();
    await page.locator("#fitCameraStop").click();
    await ended(page);
    assert.equal(await page.locator(".fit-camera").isVisible(), false);

    await start();
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await ended(page);

    await start();
    await page.evaluate(() => { location.hash = "#fit"; });
    await ended(page);
    await page.evaluate(() => { location.hash = "#fit/scan"; });
    await page.waitForSelector("#fitCamera");

    // Buttons of the site move with pushState: no event, the page is only hidden.
    await start();
    await page.evaluate(() => { document.getElementById("fitPage").hidden = true; });
    await ended(page);
  }, camera(""));
});

test("a refused camera is explained and nothing stays open", async () => {
  await browse(browser, async page => {
    await page.locator("#fitCamera").click();
    await page.locator("#fitPhotoNote").getByText(/Камера недоступна/).waitFor();
    assert.equal(await page.locator(".fit-camera").isVisible(), false);
    assert.equal(await page.locator("#fitCamera").isVisible(), true);
  }, camera("", { deny: true }));
});

test("without a secure page only the photo is offered", async () => {
  await browse(browser, async page => {
    assert.equal(await page.locator("#fitCamera").count(), 0);
    assert.equal(await page.locator("#fitCodePhoto").count(), 1);
  }, { origin: "http://melora.test" });
});

test("the scanner screen fits a phone and passes axe, with the camera open", async () => {
  for (const [locale, width] of [["ru-RU", 320], ["de-DE", 390]]) {
    await browse(browser, async page => {
      await page.locator("#fitCamera").click();
      await running(page);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, locale);
      const small = await page.locator("#fitPage").locator(".fit-btn:visible, select:visible, input.fit-input:visible").evaluateAll(nodes => nodes
        .map(node => [node.textContent.trim().slice(0, 30), node.getBoundingClientRect()]).filter(([, box]) => box.width < 44 || box.height < 44).map(([name]) => name));
      assert.deepEqual(small, [], locale);
      await page.addScriptTag({ path: axeSource });
      const violations = await page.evaluate(() => axe.run("#fitPage").then(result => result.violations.map(item => item.id + " " + item.nodes.map(node => node.target).join())));
      assert.deepEqual(violations, [], locale);
    }, { ...camera(""), locale, viewport: { width, height: 800 } });
  }
});
