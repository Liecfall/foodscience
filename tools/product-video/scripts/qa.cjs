"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { createReadStream } = require("node:fs");
const http = require("node:http");
const { createRequire } = require("node:module");
const path = require("node:path");

const toolRoot = path.resolve(__dirname, "..");
const root = path.resolve(toolRoot, "../..");
const playwright = createRequire(path.join(root, "package.json"))("playwright");
const axePath = require.resolve("axe-core/axe.min.js");
const baseline = path.join(toolRoot, "tmp", "base");
const output = path.join(root, "docs", "product-video");
const layoutOnly = process.argv.includes("--layout-only");
const widths = [320, 360, 375, 390, 430, 768, 899, 900, 1024, 1440, 1920];
const snapshotWidths = [320, 390, 768, 1440];
const locales = {
  ru: { trigger: "Смотреть обзор", title: "Обзор MELORA" },
  de: { trigger: "Video ansehen", title: "MELORA im Überblick" },
};
const files = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "application/javascript",
  ".jpg": "image/jpeg",
  ".json": "application/json",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".vtt": "text/vtt",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function serve(request, response) {
  const { pathname } = new URL(request.url, "http://127.0.0.1");
  const matches = pathname.match(/^\/(before|after)(\/.*)$/);
  if (!matches) return response.writeHead(404).end();
  const [, view, urlPath] = matches;
  const directory = view === "before" ? baseline : root;
  if (urlPath === "/supabase-config.js") {
    return response.writeHead(200, { "Content-Type": files[".js"] }).end();
  }
  const file = path.resolve(
    directory,
    urlPath === "/" ? "index.html" : "." + decodeURIComponent(urlPath),
  );
  if (!file.startsWith(directory + path.sep))
    return response.writeHead(403).end();
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) return response.writeHead(404).end();
  const type = files[path.extname(file)] || "application/octet-stream";
  const headers = {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
  };
  let range;
  if (request.headers.range) {
    const bytes = request.headers.range.match(/^bytes=(\d*)-(\d*)$/);
    const start = bytes?.[1]
      ? Number(bytes[1])
      : bytes?.[2]
        ? Math.max(0, stat.size - Number(bytes[2]))
        : stat.size;
    const end =
      bytes?.[1] && bytes[2]
        ? Math.min(Number(bytes[2]), stat.size - 1)
        : stat.size - 1;
    if (start > end) {
      return response
        .writeHead(416, { "Content-Range": `bytes */${stat.size}` })
        .end();
    }
    range = { start, end };
    headers["Content-Length"] = end - start + 1;
    headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
  }
  response.writeHead(range ? 206 : 200, headers);
  if (request.method === "HEAD") return response.end();
  const stream = createReadStream(file, range);
  stream.on("error", () => response.destroy());
  response.on("close", () => stream.destroy());
  stream.pipe(response);
}

async function newPage(browser, origin, locale, viewport, isMobile = false) {
  const context = await browser.newContext({
    viewport,
    isMobile,
    hasTouch: isMobile,
  });
  try {
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );
    await context.addInitScript((locale) => {
      localStorage.setItem("foodlab-lang", locale);
      window.meloraQa = {};
      const supported = PerformanceObserver.supportedEntryTypes;
      if (supported.includes("largest-contentful-paint")) {
        new PerformanceObserver((list) => {
          window.meloraQa.lcp = list.getEntries().at(-1)?.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }
      if (supported.includes("layout-shift")) {
        window.meloraQa.layoutShiftTotal = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput)
              window.meloraQa.layoutShiftTotal += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      }
    }, locale);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    const mediaRequests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.includes("/assets/video/"))
        mediaRequests.push(url.pathname);
    });
    return { context, page, errors, mediaRequests };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function load(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.locator("#overviewPage").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
}

async function geometry(page) {
  return page.evaluate(() => {
    const selectors = [
      "#overviewTitle",
      "#overviewPage .overview-intro",
      "#overviewSearchForm",
      "#overviewQuick",
      "#overviewQuick .overview-card",
      "#overviewFavorites",
      "#overviewDishes",
    ];
    const box = ({ x, y, width, height }) => [x, y, width, height];
    const blocks = [...document.querySelectorAll(selectors.join(", "))].map(
      (el) => box(el.getBoundingClientRect()),
    );
    const heading = document.querySelector("#overviewPage .overview-heading");
    const text = document.createRange();
    text.selectNodeContents(heading);
    const trigger = document.querySelector("#productVideoOpen");
    return {
      blocks,
      heading: box(text.getBoundingClientRect()),
      button: trigger ? box(trigger.getBoundingClientRect()) : null,
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    };
  });
}

async function timings(page) {
  return page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      loadMs: nav.loadEventEnd,
      domContentLoadedMs: nav.domContentLoadedEventEnd,
      firstContentfulPaintMs:
        performance.getEntriesByName("first-contentful-paint")[0]?.startTime ??
        null,
      largestContentfulPaintMs: window.meloraQa?.lcp ?? null,
      totalUnexpectedLayoutShift: window.meloraQa?.layoutShiftTotal ?? null,
    };
  });
}

async function audit(page, selector) {
  if (!(await page.evaluate(() => Boolean(window.axe))))
    await page.addScriptTag({ path: axePath });
  return page.evaluate(async (selector) => {
    const result = await window.axe.run(selector, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return result.violations.map(({ id, impact, nodes }) => ({
      id,
      impact,
      nodes: nodes.map((node) => node.target),
    }));
  }, selector);
}

async function layout(browser, origin, locale, width) {
  const { context, page, errors, mediaRequests } = await newPage(
    browser,
    origin,
    locale,
    { width, height: width <= 430 ? 844 : 900 },
    width <= 430,
  );
  try {
    const snapshot = locale === "ru" && snapshotWidths.includes(width);
    const before = {};
    const after = {};
    for (const [view, evidence] of [
      ["before", before],
      ["after", after],
    ]) {
      await load(page, `${origin}/${view}/`);
      evidence.geometry = await geometry(page);
      if (snapshot) {
        evidence.timings = await timings(page);
        evidence.screenshot = `${view}-${width}.png`;
        await page.screenshot({
          path: path.join(output, evidence.screenshot),
          animations: "disabled",
        });
      }
    }
    assert.deepEqual(errors, [], "page errors");
    assert.deepEqual(mediaRequests, [], "requests before opening");
    assert.deepEqual(
      after.geometry.blocks,
      before.geometry.blocks,
      "positions of existing blocks",
    );
    assert.deepEqual(
      after.geometry.heading,
      before.geometry.heading,
      "position of section heading text",
    );
    assert.ok(
      after.geometry.scrollWidth <= after.geometry.viewport,
      "horizontal overflow",
    );
    const [x, , buttonWidth, buttonHeight] = after.geometry.button;
    const [headingX, , headingWidth] = after.geometry.heading;
    assert.ok(
      buttonHeight >= 44 &&
        x + buttonWidth <= width &&
        x >= headingX + headingWidth,
      "button size and position",
    );
    return {
      locale,
      width,
      initialMediaRequests: mediaRequests.length,
      before,
      after,
    };
  } finally {
    await context.close();
  }
}

async function accessibility(browser, origin, locale) {
  const { context, page, errors, mediaRequests } = await newPage(
    browser,
    origin,
    locale,
    { width: 1440, height: 900 },
  );
  try {
    await load(page, `${origin}/after/`);
    const trigger = await audit(page, "#productVideoOpen");
    assert.deepEqual(mediaRequests, [], "requests before opening");
    await page.getByRole("button", { name: locales[locale].trigger }).click();
    await page.getByRole("dialog", { name: locales[locale].title }).waitFor();
    const dialog = await audit(page, "#productVideoDialog");
    const screenshot = `dialog-${locale}.png`;
    await page.screenshot({
      path: path.join(output, screenshot),
      animations: "disabled",
    });
    assert.deepEqual(errors, [], "page errors");
    assert.deepEqual([...trigger, ...dialog], [], "axe violations");
    return { locale, trigger, dialog, screenshot };
  } finally {
    await context.close();
  }
}

async function playback(browser, origin, locale) {
  const { context, page, errors, mediaRequests } = await newPage(
    browser,
    origin,
    locale,
    { width: 1200, height: 800 },
  );
  try {
    const failed = [];
    page.on("response", (response) => {
      if (
        response.url().includes("/assets/video/") &&
        response.status() >= 400
      ) {
        failed.push([response.status(), new URL(response.url()).pathname]);
      }
    });
    await load(page, `${origin}/after/`);
    assert.deepEqual(mediaRequests, [], "requests before opening");
    const trigger = page.getByRole("button", { name: locales[locale].trigger });
    const close = page.locator("#productVideoClose");
    const video = page.locator("#productVideo");
    await trigger.click();
    await page.getByRole("dialog", { name: locales[locale].title }).waitFor();
    assert.equal(
      await close.evaluate((element) => element.matches(":focus")),
      true,
    );
    assert.equal(
      await video.getAttribute("src"),
      `assets/video/melora-intro-${locale}.mp4`,
    );
    const metadata = await video.evaluate(async (element) => {
      element.textTracks[0].mode = "showing";
      element.volume = 0.3;
      await element.play();
      return {
        videoWidth: element.videoWidth,
        videoHeight: element.videoHeight,
        duration: element.duration,
        volume: element.volume,
        controls: element.controls,
        playsInline: element.hasAttribute("playsinline"),
        captionsLanguage: element.textTracks[0].language,
      };
    });
    assert.equal(metadata.videoWidth, 1920);
    assert.equal(metadata.videoHeight, 1080);
    assert.ok(metadata.duration >= 60 && metadata.duration <= 80, "duration");
    assert.ok(
      metadata.controls && metadata.playsInline,
      "native inline controls",
    );
    assert.equal(metadata.volume, 0.3);
    assert.equal(metadata.captionsLanguage, locale);
    await page.waitForFunction(
      () =>
        document.querySelector("#productVideo").textTracks[0]?.cues?.length > 0,
    );
    await page.waitForFunction(
      () => document.querySelector("#productVideo").currentTime >= 0.1,
    );
    const seek = await video.evaluate((element) => {
      element.pause();
      const midpoint = element.duration / 2;
      element.currentTime = midpoint;
      return midpoint;
    });
    await page.waitForFunction((midpoint) => {
      const video = document.querySelector("#productVideo");
      return !video.seeking && Math.abs(video.currentTime - midpoint) < 0.25;
    }, seek);
    const fullscreen = await video.evaluate(async (element) => {
      if (!document.fullscreenEnabled || !element.requestFullscreen)
        return "unavailable";
      try {
        await element.requestFullscreen();
        const opened = document.fullscreenElement === element;
        if (opened) await document.exitFullscreen();
        return opened ? "opened" : "not opened";
      } catch (error) {
        return error.message;
      }
    });
    assert.equal(fullscreen, "opened", "fullscreen");
    await video.evaluate((element) => element.play());
    if (locale === "ru") {
      await close.focus();
      await page.keyboard.press("Escape");
    } else {
      await close.click();
    }
    await page.waitForFunction(() => {
      const video = document.querySelector("#productVideo");
      return (
        !document.querySelector("#productVideoDialog").open &&
        video.paused &&
        video.currentTime === 0 &&
        !video.hasAttribute("src") &&
        document.querySelector("#productVideoOpen").matches(":focus")
      );
    });
    assert.equal(await page.locator("#productVideoError").isVisible(), false);
    assert.deepEqual(errors, [], "page errors");
    assert.deepEqual(failed, [], "asset HTTP errors");
    return {
      locale,
      metadata,
      mediaRequests: [...new Set(mediaRequests)],
      seekSeconds: seek,
      fullscreen,
    };
  } finally {
    await context.close();
  }
}

async function attempt(entries, name, task) {
  try {
    entries.push({ name, passed: true, ...(await task()) });
  } catch (error) {
    entries.push({ name, passed: false, error: error.message });
    process.exitCode = 1;
  }
}

async function main() {
  await fs.access(path.join(baseline, "index.html"));
  await fs.mkdir(output, { recursive: true });
  const server = http.createServer((request, response) => {
    serve(request, response).catch(() => {
      if (!response.headersSent) response.writeHead(500).end();
      else response.destroy();
    });
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const report = {
    layoutOnly,
    baseline: "tools/product-video/tmp/base",
    layout: [],
    accessibility: [],
    playback: [],
  };
  try {
    for (const engine of layoutOnly
      ? ["chromium"]
      : ["chromium", "firefox", "webkit"]) {
      let browser;
      try {
        browser =
          engine === "chromium"
            ? await playwright.chromium.launch({
                executablePath:
                  process.env.CHROMIUM_PATH ||
                  playwright.chromium.executablePath(),
              })
            : await playwright[engine].launch();
        report[engine] = browser.version();
        if (engine === "chromium") {
          for (const locale of Object.keys(locales)) {
            for (const width of widths) {
              await attempt(report.layout, `${locale} ${width}px`, () =>
                layout(browser, origin, locale, width),
              );
            }
            await attempt(report.accessibility, locale, () =>
              accessibility(browser, origin, locale),
            );
          }
        }
        if (!layoutOnly) {
          for (const locale of Object.keys(locales)) {
            await attempt(report.playback, `${engine} ${locale}`, () =>
              playback(browser, origin, locale),
            );
          }
        }
      } catch (error) {
        await attempt(report.playback, engine, () => {
          throw error;
        });
      } finally {
        await browser?.close();
      }
    }
  } finally {
    server.close();
    const reportPath = path.join(
      output,
      layoutOnly ? "qa-layout.json" : "qa.json",
    );
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
    for (const kind of ["layout", "accessibility", "playback"]) {
      const entries = report[kind];
      console.log(
        `${kind}: ${entries.filter((entry) => entry.passed).length}/${entries.length} passed`,
      );
      for (const { name, error } of entries.filter((entry) => !entry.passed))
        console.error(name, error);
    }
    console.log(path.relative(root, reportPath));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
