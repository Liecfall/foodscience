#!/usr/bin/env node
"use strict";

// Synthetic cold-load and catalog interaction diagnostics. No live Supabase, no
// Lighthouse/Core Web Vitals claims, no numerical CI threshold.
const { chromium } = require("playwright");
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const { gzipSync } = require("node:zlib");
const { once } = require("node:events");
const args = process.argv.slice(2);
const rootFlag = args.indexOf("--root");
if (rootFlag >= 0 && !args[rootFlag + 1]) throw new Error("--root requires a checkout path");
const root = rootFlag >= 0 ? path.resolve(args[rootFlag + 1]) : path.resolve(__dirname, "..");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".webp": "image/webp", ".woff": "font/woff", ".woff2": "font/woff2", ".json": "application/json" };
const cache = new Map();
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    // Guest-only deterministic harness: never initialize or write a real account.
    if (url.pathname === "/supabase-config.js") return res.writeHead(200, { "Content-Type": mime[".js"] }).end("");
    const filename = path.resolve(root, "." + (url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname)));
    if (!filename.startsWith(root + path.sep)) return res.writeHead(403).end();
    const ext = path.extname(filename);
    const compress = [".js", ".css", ".html", ".svg", ".json"].includes(ext) && /gzip/.test(req.headers["accept-encoding"] || "");
    const key = filename + "|" + compress;
    if (!cache.has(key)) {
      const raw = await fs.readFile(filename);
      cache.set(key, compress ? gzipSync(raw, { level: 9 }) : raw);
    }
    const body = cache.get(key);
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream", "Content-Length": body.length,
      "Cache-Control": "no-store", ...(compress && { "Content-Encoding": "gzip" }) }).end(body);
  } catch { res.writeHead(404).end(); }
});
const queries = ["м", "мо", "молоко", "Käse", "Hähnchen", ""];
async function sample(browser, origin, viewport) {
  const context = await browser.newContext({ viewport, hasTouch: viewport.width < 900, isMobile: viewport.width < 900,
    reducedMotion: "reduce", locale: "ru-RU" });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin + "/#catalog", { waitUntil: "load" });
    await page.locator("#products .product").first().waitFor();
    await page.waitForLoadState("networkidle");
    const initial = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const resources = performance.getEntriesByType("resource").filter(entry => entry.name.startsWith(location.origin + "/"));
      return { domContentLoadedMs: nav.domContentLoadedEventEnd, loadMs: nav.loadEventEnd,
        firstContentfulPaintMs: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
        localResourceCount: resources.length,
        localEncodedBodyBytes: resources.reduce((sum, entry) => sum + entry.encodedBodySize, nav.encodedBodySize),
        localDecodedBodyBytes: resources.reduce((sum, entry) => sum + entry.decodedBodySize, nav.decodedBodySize),
        visibleBatchDomCount: document.querySelectorAll("#products .product").length,
        catalogNodeCount: document.querySelectorAll("#home *").length,
        resources: resources.map(entry => ({ path: new URL(entry.name).pathname, encodedBytes: entry.encodedBodySize })) };
    });
    const interactions = await page.evaluate(async queries => {
      const search = document.querySelector("#search");
      const results = [];
      for (const query of queries) {
        const start = performance.now();
        search.value = query;
        search.dispatchEvent(new Event("input", { bubbles: true }));
        const syncHandlerMs = performance.now() - start;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        results.push({ query, syncHandlerMs, afterTwoAnimationFramesMs: performance.now() - start,
          renderedRows: document.querySelectorAll("#products .product").length });
      }
      return results;
    }, queries);
    if (errors.length) throw new Error("Page errors: " + errors.join("; "));
    return { viewport, initial, interactions };
  } finally { await context.close(); }
}
async function main() {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || chromium.executablePath() });
    const results = [];
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      for (let i = 0; i < 3; i++) results.push(await sample(browser, origin, viewport));
    }
    console.log(JSON.stringify({ node: process.version, browser: browser.version(), root,
      notes: "Three fresh guest contexts per viewport; all third-party requests blocked; no-store server and routing disable browser caching; local gzip assets only; no network/CPU throttling. Initial resource snapshot excludes requests not started by networkidle. Synthetic dispatch duration includes sync input handler, not real INP. No field or Lighthouse metrics.", results }, null, 2));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
