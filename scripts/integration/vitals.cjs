"use strict";
// LCP, CLS, long-task time and transferred size on a throttled phone (390 px, 4x CPU, 200 KB/s, 150 ms).
// Usage: node scripts/integration/vitals.cjs <label> [runs]. Output: JSON lines, medians over the runs.
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const zlib = require("node:zlib");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..", "..");
const label = process.argv[2] || "run";
const runsCount = Number(process.argv[3] || 5);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };

function serve(port) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let file = path.join(root, decodeURIComponent(req.url.split("?")[0]));
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
      if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
      const type = types[path.extname(file)] || "application/octet-stream";
      let body = fs.readFileSync(file);
      const headers = { "content-type": type };
      if (/text|javascript|svg|json/.test(type)) { body = zlib.gzipSync(body); headers["content-encoding"] = "gzip"; }
      res.writeHead(200, headers);
      res.end(body);
    }).listen(port, "127.0.0.1", () => resolve(server));
  });
}

(async () => {
  const port = 8795;
  const server = await serve(port);
  const browser = await chromium.launch({ channel: "chrome" });
  const results = [];
  for (const [name, route] of [["home", "/"], ["catalog", "/#catalog"], ["product", "/#product/chicken"]]) {
    const runs = [];
    for (let i = 0; i < runsCount; i++) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "de-DE", isMobile: true, hasTouch: true });
      await context.route(url => !url.href.startsWith(`http://127.0.0.1:${port}`), r => r.abort());
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.addInitScript(() => {
        window.__v = { lcp: 0, cls: 0, tbt: 0 };
        new PerformanceObserver(l => { for (const e of l.getEntries()) window.__v.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__v.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver(l => { for (const e of l.getEntries()) window.__v.tbt += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
      });
      await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: "load", timeout: 90000 });
      await page.waitForTimeout(2500);
      runs.push(await page.evaluate(() => ({ ...window.__v, kb: Math.round(performance.getEntriesByType("resource").reduce((a, e) => a + e.transferSize, 0) / 1024) })));
      await context.close();
    }
    const med = key => runs.map(r => r[key]).sort((a, b) => a - b)[Math.floor(runs.length / 2)];
    results.push({ label, page: name, lcp_s: +(med("lcp") / 1000).toFixed(2), cls: +med("cls").toFixed(3), tbt_ms: Math.round(med("tbt")), kb: med("kb") });
  }
  await browser.close();
  server.close();
  for (const row of results) console.log(JSON.stringify(row));
})();
