"use strict";

// Pixel checks of Liquid Glass. A contrast grid lies behind a surface: the plain surface (off) must hide it, frost must
// blur it, full must also bend it along the rim and leave the middle alone. That is the bottom tab bar and the phone
// header; the More menu is only frosted and the current entry of the sidebar only has volume. The other tests cover
// the modes, the fallbacks, the cost (never more than two filtered surfaces), and that the labels stay readable.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs/promises");
const path = require("node:path");
const zlib = require("node:zlib");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const origin = "http://melora.test";
const nav = ".mobile-journal-nav";
const header = "body > header";
const menu = "#mobileMoreMenu";
const current = "#workspaceSidebar .workspace-link[aria-current=page]";

async function open(callback, { glass = "", context = {}, init = null, block = false, before = null, css = "" } = {}) {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
  try {
    const browserContext = await browser.newContext({ locale: "ru-RU", viewport: { width: 390, height: 844 }, ...context });
    const page = await browserContext.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
    await page.route("**/*", async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      if (block && url.pathname.startsWith("/vendor/liquid-glass/")) return route.abort();
      const file = path.resolve(root, url.pathname === "/" ? "index.html" : "." + url.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) {
        return route.fulfill({ status: 404 });
      }
      // the engine reads its numbers when it builds the glass, so an override has to arrive with the style sheet
      if (css && url.pathname === "/style.css") return route.fulfill({ contentType: "text/css", body: await fs.readFile(file, "utf8") + css });
      return route.fulfill({ path: file });
    });
    if (init) await page.addInitScript(init);
    if (before) await before(page, browserContext);
    await page.goto(origin + "/" + (glass ? "?glass=" + glass : "") + "#catalog", { waitUntil: "load" });
    await page.waitForSelector("#products .product");
    await page.waitForTimeout(600);
    await callback(page, problems);
  } finally {
    await browser.close();
  }
}

// A screenshot as pixels: 8 bit RGB or RGBA, not interlaced, which is what the browser writes.
function pixels(png) {
  let offset = 8, width = 0, height = 0, channels = 0;
  const data = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset), type = png.toString("ascii", offset + 4, offset + 8);
    const body = png.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") { width = body.readUInt32BE(0); height = body.readUInt32BE(4); channels = body[9] === 6 ? 4 : 3; }
    if (type === "IDAT") data.push(body);
    offset += length + 12;
  }
  const raw = zlib.inflateSync(Buffer.concat(data)), stride = width * channels, out = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? out[y * stride + x - channels] : 0, b = y ? out[(y - 1) * stride + x] : 0;
      const c = y && x >= channels ? out[(y - 1) * stride + x - channels] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const add = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      out[y * stride + x] = (raw[y * (stride + 1) + 1 + x] + add) & 255;
    }
  }
  return { width, height, at: (x, y) => { const i = y * stride + x * channels; return [out[i], out[i + 1], out[i + 2]]; } };
}
// The whole screen is taken and cut down here: a clipped screenshot makes a blurred backdrop mirror the page at the cut.
const shot = async (page, clip) => {
  const screen = pixels(await page.screenshot({ scale: "css" }));
  const left = Math.floor(clip.x), top = Math.floor(clip.y);
  return { width: Math.ceil(clip.x + clip.width) - left, height: Math.ceil(clip.y + clip.height) - top, at: (x, y) => screen.at(left + x, top + y) };
};

// The inside of the bar's border: the labels, the middle and the rim.
const inner = page => page.locator(nav).evaluate(node => {
  const box = node.getBoundingClientRect();
  return { x: box.x + node.clientLeft, y: box.y + node.clientTop, width: node.clientWidth, height: Math.min(node.clientHeight, innerHeight - box.y - node.clientTop) };
});

const HIDE_CONTENT = `${nav} > :is(a, button), ${nav} > .lg-rest { visibility: hidden !important; }`;
const HIDE_HEADER = `${header} > .wrap { visibility: hidden !important; }`;
const BEHIND = "position:fixed;left:0;right:0;bottom:0;height:200px;z-index:68;pointer-events:none;";
const ABOVE = "position:fixed;left:0;right:0;top:0;height:200px;z-index:68;pointer-events:none;"; // under the header
const WHOLE = "position:fixed;inset:0;z-index:71;pointer-events:none;"; // under the More menu only
async function backdrop(page, background, place = BEHIND) {
  await page.evaluate(([style, background]) => {
    let node = document.getElementById("optics-backdrop");
    if (!node) { node = document.body.appendChild(document.createElement("div")); node.id = "optics-backdrop"; node.appendChild(document.createElement("i")); }
    node.style.cssText = style + "background:" + background;
  }, [place, background]);
  await page.waitForTimeout(250);
}
// Coarse on purpose: detail of the size of text is blurred away by this glass (see the soft shade test below).
const GRID = "repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 24px),repeating-linear-gradient(0deg,#000 0 6px,#fff 6px 24px)";

async function gridShot(glass) {
  let result;
  await open(async (page, problems) => {
    await page.addStyleTag({ content: HIDE_CONTENT });
    await backdrop(page, GRID);
    result = await shot(page, await inner(page));
    assert.deepEqual(problems, []);
  }, { glass });
  return result;
}

// Mean difference of two pictures over the pixels that `zone` accepts.
function difference(a, b, zone) {
  let sum = 0, count = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    if (!zone(x, y, a.width, a.height)) continue;
    const p = a.at(x, y), q = b.at(x, y);
    sum += (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])) / 3;
    count++;
  }
  return sum / count;
}
// 2..9 px inside the top and the side edges (the outermost 2 px are the highlight, not the lens).
const rim = (x, y, w) => (y >= 2 && y < 10 && x >= 22 && x < w - 22) || (y >= 22 && y < 50 && ((x >= 2 && x < 10) || (x >= w - 10 && x < w - 2)));
const middle = (x, y, w) => x >= 20 && x < w - 20 && y >= 20;
const spread = image => {
  const values = [];
  for (let y = 20; y < image.height; y++) for (let x = 20; x < image.width - 20; x++) values.push(image.at(x, y)[1]);
  return Math.max(...values) - Math.min(...values);
};

test("glass optics: on a grid full differs from frost along the rim, not in the middle; off shows no grid", async () => {
  const off = await gridShot("off"), frost = await gridShot("frost"), full = await gridShot("full");
  const edge = difference(full, frost, rim), centre = difference(full, frost, middle);
  assert.ok(edge >= 6, `the rim bends the grid: mean difference ${edge.toFixed(2)}`);
  assert.ok(centre <= 2, `the middle stays calm: mean difference ${centre.toFixed(2)}`);
  assert.ok(edge >= centre * 4, `rim ${edge.toFixed(2)} against middle ${centre.toFixed(2)}`);
  assert.ok(spread(off) <= 2, "the plain bar is opaque: " + spread(off));
  assert.ok(spread(frost) >= 20, "frost lets the grid through: " + spread(frost));
});

// One 2 px line behind the glass, `depth` px inside an edge. Where is it seen, and how many times?
// 30 px of screen from an edge of `box` inwards, as a list of green levels.
async function strip(page, box, edge) {
  const image = await shot(page, edge === "left"
    ? { x: box.x, y: box.y + 36, width: 30, height: 1 }
    : { x: box.x + Math.round(box.width / 2), y: edge === "top" ? box.y : box.y + box.height - 30, width: 1, height: 30 });
  return Array.from({ length: 30 }, (_, k) => (edge === "left" ? image.at(k, 0) : image.at(0, edge === "top" ? k : 29 - k))[1]);
}

async function seen(page, box, edge, depth) {
  await page.evaluate(([edge, depth, box]) => {
    const node = document.getElementById("optics-backdrop"), top = node.getBoundingClientRect().top;
    node.firstChild.style.cssText = "position:absolute;background:#000;" + (edge === "left"
      ? `top:0;bottom:0;width:2px;left:${box.x + depth - 1}px`
      : `left:0;right:0;height:2px;top:${(edge === "top" ? box.y + depth : box.y + box.height - depth) - 1 - top}px`);
  }, [edge, depth, box]);
  await page.waitForTimeout(60);
  const dark = (await strip(page, box, edge)).map(value => 255 - value);
  const least = Math.max(8, Math.max(...dark) / 2), runs = [];
  let run = null;
  for (const [k, value] of dark.entries()) {
    if (value > least) { run ||= { sum: 0, weight: 0 }; run.sum += (k + 0.5) * value; run.weight += value; }
    else if (run) { runs.push(run.sum / run.weight); run = null; }
  }
  if (run) runs.push(run.sum / run.weight);
  return runs;
}

// How far inwards the pixel `p` px inside an edge looks: a grey ramp behind the glass, read with and without it.
// A line can be smeared too thin to be found right at the rim; the ramp measures every pixel there.
async function shifts(page, box, edge, host) {
  await page.evaluate(([edge, box]) => {
    const node = document.getElementById("optics-backdrop"), area = node.getBoundingClientRect();
    const from = edge === "top" ? box.y - 4 - area.top : edge === "left" ? box.x - 4 : area.bottom - box.y - box.height - 4;
    node.firstChild.style.cssText = "display:none";
    node.style.background = `linear-gradient(${{ top: "180deg", left: "90deg", bottom: "0deg" }[edge]}, #000 ${from}px, #fff ${from + 40}px)`;
  }, [edge, box]);
  const read = async visibility => {
    await page.locator(host).evaluate((node, value) => { node.style.visibility = value; }, visibility);
    await page.waitForTimeout(150);
    return (await strip(page, box, edge)).slice(0, 29); // the last pixel is left out
  };
  const plain = await read("hidden"), bent = await read("");
  const slope = (plain[24] - plain[4]) / 20;
  return bent.map((value, p) => (value - plain[p]) / slope);
}

async function profile(glass, context, { host = nav, hide = HIDE_CONTENT, place = BEHIND, edges = ["top", "left"] } = {}) {
  const result = {};
  await open(async page => {
    await page.addStyleTag({ content: hide + `${host} .lg-light { display: none !important; }` });
    await backdrop(page, "#fff", place);
    const box = await page.locator(`${host} > .lg-pane`).boundingBox(); // depths count from the edge of the glass
    for (const edge of edges) {
      await backdrop(page, "#fff", place);
      const lines = [];
      for (let depth = 1; depth <= 20; depth++) lines.push({ depth, at: await seen(page, box, edge, depth) });
      result[edge] = { lines };
    }
    // the tint is a gradient of its own: the lens alone is measured
    await page.addStyleTag({ content: `${host} .lg-tint { display: none !important; }` });
    for (const edge of edges) result[edge].shift = await shifts(page, box, edge, host);
    // The lens alone: the blur would smear a thin line down to noise and hide a second contour.
  }, { glass, context, css: `\nbody ${host.replace("body ", "")} { --glass-blur: 0; }` });
  return result;
}

function assertRim(edge, { lines, shift }) {
  const text = lines.map(line => line.depth + "->" + line.at.map(at => at.toFixed(1)).join("+")).join(" ");
  const field = shift.map(value => value.toFixed(1)).join(" ");
  const most = Math.max(...shift);
  assert.ok(most >= 4 && most <= 12, `${edge}: largest shift ${most.toFixed(1)} px: ${field}`);
  // what a pixel looks at never runs backwards going inwards: a fold is what draws a contour twice
  const source = shift.map((value, p) => p + value);
  assert.ok(source.every((value, p) => !p || value >= source[p - 1] - .5), `${edge}: no fold: ${field}`);
  assert.ok(shift.slice(16).every(value => Math.abs(value) <= .7), `${edge}: calm from 16 px: ${field}`);
  assert.deepEqual(lines.filter(line => line.at.length > 1).map(line => line.depth), [], `${edge}: no double contour: ${text}`);
  const bent = Math.max(...lines.filter(line => line.at.length).map(line => line.depth - line.at[0]));
  assert.ok(bent >= 3 && bent <= 12, `${edge}: a grid line moves ${bent.toFixed(1)} px: ${text}`);
  for (const line of lines.filter(line => line.depth >= 16)) {
    assert.ok(line.at.length === 1 && Math.abs(line.depth - line.at[0]) <= 1, `${edge}: line calm at ${line.depth} px: ${text}`);
  }
}

for (const [name, context] of [["DPR 1", {}], ["DPR 3", { deviceScaleFactor: 3 }]]) {
  test(`glass optics, ${name}: the rim looks 4-12 px inwards, no line appears twice, the middle stays put`, async () => {
    const full = await profile("full", context);
    for (const edge of ["top", "left"]) assertRim(edge, full[edge]);
  });
}

test("glass optics: the glass lies over the bar's border, no ring of the raw page around it", async () => {
  await open(async page => {
    await backdrop(page, "#000");
    const box = await page.locator(nav).boundingBox();
    const top = await shot(page, { x: Math.round(box.x + box.width / 2), y: box.y, width: 1, height: 3 });
    const side = await shot(page, { x: box.x, y: box.y + 34, width: 3, height: 1 });
    const levels = [0, 1, 2].flatMap(k => [top.at(0, k)[1], side.at(k, 0)[1]]);
    assert.ok(Math.min(...levels) >= 60, "black page seen at the edge: " + levels.join(" "));
  });
});

test("glass optics: the lens is the only backdrop of the bar and reaches below the screen", async () => {
  await open(async (page, problems) => {
    const state = await page.locator(nav).evaluate(node => {
      const pane = node.querySelector(":scope > .lg-pane").getBoundingClientRect();
      return {
        own: getComputedStyle(node).backdropFilter,
        lens: node.querySelector(":scope > .lg-pane > .lg-view").style.backdropFilter,
        below: pane.bottom - innerHeight,
        radius: parseFloat(getComputedStyle(node).borderTopLeftRadius)
      };
    });
    assert.equal(state.own, "none", "a filter on the bar itself would hide the page from the lens");
    assert.match(state.lens, /blur\(([1-5])px\) url\("?#lg-\d+"?\)/);
    assert.ok(state.below >= state.radius, `rounded bottom corners are off screen: ${state.below} < ${state.radius}`);
    assert.deepEqual(problems, []);
  });
});

// Stripes as wide as the strokes of a heading. Behind the labels they must not stay letters: text on text is noise.
test("glass optics: text-sized detail behind the labels is only a soft shade, full and frost", async () => {
  for (const glass of ["full", "frost"]) {
    await open(async page => {
      await page.addStyleTag({ content: HIDE_CONTENT });
      await backdrop(page, "repeating-linear-gradient(90deg,#000 0 4px,#fff 4px 12px)");
      const box = await inner(page);
      const row = await shot(page, { x: box.x + 20, y: box.y + 30, width: box.width - 40, height: 20 });
      const levels = Array.from({ length: row.width }, (_, x) => row.at(x, 10)[1]);
      const range = Math.max(...levels) - Math.min(...levels);
      assert.ok(range <= 12, `${glass}: ${range} levels between stripe and gap`);
    }, { glass });
  }
});

// Text colour of every label and icon against the worst pixel behind it.
const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + .05) / (lo + .05); };

async function labelContrast(page, background) {
  await backdrop(page, background);
  const texts = await page.locator(nav).evaluate(node => [...node.querySelectorAll(":scope > :is(a, button) > :is(small, span)")].map(el => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const box = (el.tagName === "SPAN" ? el : range).getBoundingClientRect();
    return { name: el.parentElement.textContent.trim() + " " + el.tagName, color: getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number), x: box.x, y: box.y, width: box.width, height: box.height };
  }));
  const hide = await page.addStyleTag({ content: `${nav} > :is(a, button) > * { visibility: hidden !important; }` });
  await page.waitForTimeout(200);
  const results = [];
  for (const item of texts) {
    const image = await shot(page, { x: item.x, y: item.y, width: item.width, height: item.height });
    let worst = 21;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) worst = Math.min(worst, contrast(item.color, image.at(x, y)));
    results.push({ name: item.name, ratio: worst, text: item.name.endsWith("SMALL") });
  }
  await hide.evaluate(node => node.remove());
  return results;
}

test("glass optics: labels keep 4.5:1 and icons 3:1 over black and over white, full and frost", async () => {
  for (const glass of ["full", "frost"]) {
    await open(async page => {
      for (const background of ["#000", "#fff"]) {
        const results = await labelContrast(page, background);
        assert.equal(results.length, 10);
        const low = results.filter(item => item.ratio < (item.text ? 4.5 : 3)).map(item => `${item.name} ${item.ratio.toFixed(2)}`);
        assert.deepEqual(low, [], `${glass} over ${background}`);
      }
    }, { glass });
  }
});

test("glass optics: the flying lens neither cuts, moves nor colours the labels", async () => {
  await open(async page => {
    await backdrop(page, "#fff");
    const box = await inner(page), grab = () => shot(page, { x: box.x, y: box.y + 8, width: box.width, height: 46 });
    const rest = await grab();
    await page.evaluate(() => { LiquidGlass.config.speed = .08; });
    await page.locator(`${nav} [data-open-diary]`).click();
    for (const wait of [250, 150, 200, 250, 300, 400]) {
      await page.waitForTimeout(wait);
      assert.ok(await page.locator(`${nav} > .lg-drop`).isVisible(), "the lens is in flight");
      const flying = await grab();
      let cut = 0, ghost = 0, coloured = 0;
      for (let y = 0; y < rest.height; y++) for (let x = 0; x < rest.width; x++) {
        const a = rest.at(x, y), b = flying.at(x, y);
        // the middle of a glyph grows paler (a seam, a shift), or a glyph appears where there was none
        if (a[1] < 80 && b[1] - a[1] > 45) cut++;
        if (a[1] > 200 && b[1] < 130) ghost++;
        if (b[0] - b[1] > 40 || b[2] - b[1] > 40) coloured++;
      }
      assert.deepEqual([cut <= 3, ghost <= 3, coloured], [true, true, 0], `labels stay whole and in place: ${cut} cut, ${ghost} ghost, ${coloured} coloured`);
    }
  });
});

const surface = (page, selector) => page.locator(selector).evaluate(node => {
  const style = getComputedStyle(node);
  return { status: node.dataset.glassStatus, backdrop: style.backdropFilter, color: style.backgroundColor, image: style.backgroundImage };
});
const others = async page => [(await surface(page, header)).status, (await surface(page, menu)).status, (await surface(page, "#workspaceSidebar")).status];

const status = page => page.locator(nav).evaluate(node => {
  const style = getComputedStyle(node);
  return {
    mode: node.dataset.glassMode, status: node.dataset.glassStatus, engine: node.classList.contains("lg-host"),
    backdrop: style.backdropFilter, color: style.backgroundColor, image: style.backgroundImage,
    maps: document.querySelectorAll("svg.lg-store feDisplacementMap").length, hash: location.hash
  };
});

test("glass optics: ?glass= picks the material, says so, and every mode still navigates", async () => {
  for (const [glass, mode, expected] of [["", "auto", "full"], ["full", "full", "full"], ["frost", "frost", "frost"], ["off", "off", "off"], ["nonsense", "auto", "full"]]) {
    await open(async (page, problems) => {
      const state = await status(page);
      assert.deepEqual([state.mode, state.status, state.engine, state.hash], [mode, expected, expected === "full", "#catalog"], glass);
      assert.deepEqual(await others(page), expected === "off" ? ["off", "off", "off"] : [expected, "frost", "volume"], glass);
      const top = await surface(page, header);
      if (expected === "full") assert.equal(top.backdrop, "none", "the header's own filter would hide the page from its lens");
      if (expected === "frost") assert.match(top.backdrop, /^blur\(4px\)/);
      if (expected === "off") assert.deepEqual([top.backdrop, top.color, top.image], ["none", "rgb(255, 255, 255)", "none"]);
      if (expected === "frost") { assert.match(state.backdrop, /blur/); assert.equal(state.maps, 0, "frost has no displacement map"); }
      if (expected === "off") { assert.equal(state.backdrop, "none"); assert.equal(state.color, "rgb(255, 255, 255)"); assert.equal(state.maps, 0); }
      await page.locator(`${nav} [data-nav="overview"]`).click();
      await page.waitForFunction(() => location.hash === "#home");
      assert.equal(await page.locator(`${nav} [data-nav="overview"]`).getAttribute("aria-current") !== null, true);
      assert.deepEqual(problems, []);
    }, { glass });
  }
});

test("glass optics: without SVG backdrops full falls back to frost", async () => {
  await open(async (page, problems) => {
    const state = await status(page);
    assert.deepEqual([state.mode, state.status, state.engine, state.maps], ["full", "frost", false, 0]);
    assert.deepEqual(problems, []);
  }, { glass: "full", context: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" } });
});

test("glass optics: reduced transparency and forced colors give an opaque bar, also when they change", async () => {
  let session;
  const prefer = value => session.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value }] });
  const before = async (page, context) => { session = await context.newCDPSession(page); };
  await open(async (page, problems) => {
    await prefer("reduce");
    await page.waitForFunction(selector => document.querySelector(selector).dataset.glassStatus === "off", nav);
    let state = await status(page);
    assert.deepEqual([state.engine, state.backdrop, state.color, state.image], [false, "none", "rgb(255, 255, 255)", "none"]);
    assert.deepEqual(await others(page), ["off", "off", "off"]);
    for (const selector of [header, menu]) {
      const other = await surface(page, selector);
      assert.deepEqual([other.backdrop, other.color, other.image], ["none", "rgb(255, 255, 255)", "none"], selector);
    }
    assert.equal(await page.locator(`${header} > .lg-pane`).count(), 0);
    await prefer("no-preference");
    await page.waitForFunction(selector => document.querySelector(selector).dataset.glassStatus === "full", nav);
    assert.equal((await status(page)).engine, true);
    assert.deepEqual(await others(page), ["full", "frost", "volume"]);
    assert.equal(await page.locator(`${header} > .lg-pane`).count(), 1);
    // the rebuilt glass still leaves clicks and routes to MELORA
    await page.locator(`${nav} [data-open-diary]`).click();
    await page.waitForFunction(() => location.hash === "#diary");
    await page.waitForTimeout(700);
    assert.equal(await page.locator(`${nav} [data-open-diary]`).getAttribute("data-lg-on"), "");
    assert.equal(await page.evaluate(selector => LiquidGlass.glass.get(document.querySelector(selector)).off.length, nav), 0);
    await prefer("reduce");
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector(nav);
    state = await status(page);
    assert.deepEqual([state.status, state.engine, state.backdrop, state.maps], ["off", false, "none", 0]);
    await prefer("no-preference");
    await page.emulateMedia({ forcedColors: "active" });
    await page.waitForFunction(selector => document.querySelector(selector).dataset.glassStatus === "off", nav);
    state = await status(page);
    assert.deepEqual([state.engine, state.backdrop], [false, "none"]);
    assert.deepEqual(await others(page), ["off", "off", "off"]);
    assert.deepEqual(problems, []);
  }, { before });
});

test("glass optics: with reduced motion the lens does not fly and nothing swells", async () => {
  await open(async (page, problems) => {
    await page.evaluate(selector => {
      window.flights = 0;
      const node = document.querySelector(selector);
      new MutationObserver(() => {
        const drop = node.querySelector(":scope > .lg-drop");
        if (drop && drop.style.display !== "none" && drop.style.display !== "") window.flights++;
        if (node.style.translate || node.style.scale) window.flights++;
      }).observe(node, { attributes: true, subtree: true, attributeFilter: ["style"] });
    }, nav);
    await page.locator(`${nav} [data-open-diary]`).click();
    await page.locator(`${nav} [data-nav="overview"]`).click();
    await page.waitForTimeout(700);
    assert.equal(await page.evaluate(() => window.flights), 0);
    assert.deepEqual(problems, []);
  }, { context: { reducedMotion: "reduce" } });
});

test("glass optics: a missing or failing engine leaves a visible, opaque bar and header that work", async () => {
  const broken = () => { HTMLCanvasElement.prototype.toDataURL = () => { throw new Error("canvas blocked"); }; };
  for (const [name, options] of [["script blocked", { block: true }], ["engine throws", { init: broken }]]) {
    await open(async page => {
      const state = await status(page);
      assert.deepEqual([state.status, state.color], ["off", "rgb(255, 255, 255)"], name);
      assert.ok(await page.locator(`${nav} #mobileCatalogNav small`).isVisible(), name);
      const top = await surface(page, header);
      assert.deepEqual([top.status, top.color], ["off", "rgb(255, 255, 255)"], name);
      assert.ok(await page.locator(`${header} .brand`).isVisible(), name);
      await page.locator(`${nav} [data-nav="overview"]`).click();
      await page.waitForFunction(() => location.hash === "#home");
    }, options);
  }
});

// The thin tint needs its blur: without one the text of the page would stand under the labels.
test("glass optics: a browser that cannot blur behind a surface gets opaque ones", async () => {
  const noBlur = () => {
    const supports = CSS.supports.bind(CSS);
    CSS.supports = (name, ...rest) => String(name).includes("backdrop-filter") ? false : supports(name, ...rest);
  };
  for (const glass of ["", "frost"]) {
    await open(async (page, problems) => {
      const state = await status(page);
      assert.deepEqual([state.status, state.engine, state.color, state.image, state.maps], ["off", false, "rgb(255, 255, 255)", "none", 0], glass);
      assert.deepEqual(await others(page), ["off", "off", "volume"], glass);
      for (const selector of [header, menu]) {
        const other = await surface(page, selector);
        assert.deepEqual([other.backdrop, other.color, other.image], ["none", "rgb(255, 255, 255)", "none"], selector);
      }
      assert.deepEqual(problems, []);
    }, { glass, init: noBlur });
  }
});

// Some Safari versions ignore var() inside backdrop-filter (bugs.webkit.org 289800, 297620). Playwright's WebKit draws
// no backdrop filter at all, so this can only be held in the style sheet.
test("glass optics: every frost rule writes its blur out in numbers, also with the -webkit- prefix", async () => {
  const css = (await fs.readFile(path.join(root, "style.css"), "utf8")).replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]*data-glass-status="frost"[^{}]*)\{([^}]*)\}/g)]
    .map(([, selector, body]) => [selector.trim(), [...body.matchAll(/(?:^|;)\s*((?:-webkit-)?backdrop-filter)\s*:\s*([^;]+)/g)].map(([, name, value]) => [name, value.trim()])])
    .filter(([, list]) => list.length);
  assert.equal(rules.length, 2, "bar with header, and the More menu");
  for (const [selector, list] of rules) {
    assert.deepEqual(list, [["-webkit-backdrop-filter", "blur(4px) saturate(1.3)"], ["backdrop-filter", "blur(4px) saturate(1.3)"]], selector);
  }
});

// Counts what is expensive: backdrops bent through an SVG filter at once, animation frames, and new maps.
const meter = () => {
  window.cost = { most: 0, frames: 0, maps: 0 };
  const raf = window.requestAnimationFrame.bind(window), draw = HTMLCanvasElement.prototype.toDataURL;
  window.requestAnimationFrame = callback => { window.cost.frames++; return raf(callback); };
  HTMLCanvasElement.prototype.toDataURL = function (...args) { window.cost.maps++; return draw.apply(this, args); };
  const count = () => {
    const bent = [...document.querySelectorAll("lg-layer, body > header, .mobile-journal-nav, #mobileMoreMenu")]
      .filter(el => getComputedStyle(el).backdropFilter.includes("url(") && el.checkVisibility());
    window.cost.most = Math.max(window.cost.most, bent.length);
    raf(count);
  };
  raf(count);
};

test("glass optics: at most two bent backdrops, no frames while idle, no new maps while scrolling", async () => {
  await open(async (page, problems) => {
    await page.waitForTimeout(2500);
    await page.evaluate(() => { LiquidGlass.config.speed = .3; });
    await page.locator(`${nav} [data-open-diary]`).click();
    await page.waitForTimeout(1800);
    await page.locator("#mobileMoreBtn").click();
    await page.waitForTimeout(400);
    await page.locator("#mobileMoreClose").click();
    await page.locator(`${nav} #mobileCatalogNav`).click();
    await page.evaluate(() => { LiquidGlass.config.speed = 1; });
    await page.waitForTimeout(2500);
    const idle = await page.evaluate(() => window.cost.frames);
    await page.waitForTimeout(1200);
    const still = await page.evaluate(() => ({ ...window.cost }));
    assert.equal(still.frames - idle, 0, "no animation frames are asked for while nothing moves");
    assert.ok(still.most >= 1 && still.most <= 2, "bent backdrops at once: " + still.most);
    for (let step = 0; step < 12; step++) { await page.mouse.wheel(0, 500); await page.waitForTimeout(60); }
    await page.waitForTimeout(600);
    assert.equal(await page.evaluate(() => window.cost.maps), still.maps, "scrolling draws no new maps");
    assert.deepEqual(problems, []);
  }, { init: meter });
});

// ===== Phone header, the same glass as the bar =====

// The grid is under the header only; its lower rim is the one on the screen.
async function headerShot(glass) {
  let result;
  await open(async (page, problems) => {
    await page.addStyleTag({ content: HIDE_HEADER });
    await backdrop(page, GRID, ABOVE);
    result = await shot(page, await page.locator(header).boundingBox());
    assert.deepEqual(problems, []);
  }, { glass });
  return result;
}
const lowerRim = (x, y, w, h) => y >= h - 10 && y < h - 2 && x >= 22 && x < w - 22;
const upperPart = (x, y, w, h) => x >= 20 && x < w - 20 && y >= 8 && y < h - 20;

test("glass optics, header: full differs from frost along the lower rim, not above it; off shows no grid", async () => {
  const off = await headerShot("off"), frost = await headerShot("frost"), full = await headerShot("full");
  const edge = difference(full, frost, lowerRim), centre = difference(full, frost, upperPart);
  assert.ok(edge >= 6, `the rim bends the grid: mean difference ${edge.toFixed(2)}`);
  assert.ok(centre <= 2, `the rest stays calm: mean difference ${centre.toFixed(2)}`);
  const levels = image => {
    const values = [];
    for (let y = 8; y < image.height - 4; y++) for (let x = 20; x < image.width - 20; x++) values.push(image.at(x, y)[1]);
    return Math.max(...values) - Math.min(...values);
  };
  assert.ok(levels(off) <= 2, "the plain header is opaque: " + levels(off));
  assert.ok(levels(frost) >= 20, "frost lets the grid through: " + levels(frost));
});

test("glass optics, header: its rim is the bar's rim, no line appears twice", async () => {
  const full = await profile("full", {}, { host: header, hide: HIDE_HEADER, place: ABOVE, edges: ["bottom"] });
  assertRim("bottom", full.bottom);
});

test("glass optics, header: the lens is its only backdrop, leaves the screen on three sides and takes no clicks", async () => {
  await open(async (page, problems) => {
    const state = await page.locator(header).evaluate(node => {
      const pane = node.querySelector(":scope > .lg-pane"), box = pane.getBoundingClientRect(), own = node.getBoundingClientRect();
      const values = element => ["profile", "bezel", "depth", "blur", "saturate", "shine", "shade"].map(name => getComputedStyle(element).getPropertyValue("--glass-" + name).trim());
      return {
        own: getComputedStyle(node).backdropFilter, lens: pane.querySelector(":scope > .lg-view").style.backdropFilter,
        out: [-box.left, -box.top, box.right - innerWidth], bottom: box.bottom - own.bottom,
        same: [values(node), values(document.querySelector(".mobile-journal-nav"))],
        hits: [...node.querySelectorAll(".brand, .calculator-nav, .account-btn, .lang")].map(element => {
          const rect = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
        })
      };
    });
    assert.equal(state.own, "none");
    assert.match(state.lens, /blur\(4px\) url\("?#lg-\d+"?\)/);
    assert.ok(state.out.every(px => px >= 14), "the other three rims are off the screen: " + state.out.join(" "));
    assert.ok(Math.abs(state.bottom) <= .5, "the pane ends with the header: " + state.bottom);
    assert.deepEqual(state.same[0], state.same[1], "header and bar use the same numbers");
    assert.deepEqual(state.hits, [true, true, true, true]);
    await page.locator("#langBtn").click();
    await page.waitForFunction(() => document.documentElement.lang === "de");
    await page.locator(`${header} .calculator-nav`).click();
    await page.waitForSelector("#nutritionDrawer.open");
    assert.deepEqual(problems, []);
  });
});

// The brand is the only text that lies directly on the header's glass: the buttons have their own paper.
test("glass optics, header: the brand keeps 4.5:1 over black and white, text-sized detail behind it is a soft shade", async () => {
  for (const glass of ["full", "frost"]) {
    await open(async page => {
      const brand = await page.locator(`${header} .brand`).evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents([...node.childNodes].find(child => child.nodeType === 3 && child.textContent.trim()));
        const box = range.getBoundingClientRect();
        return { color: getComputedStyle(node).color.match(/[\d.]+/g).slice(0, 3).map(Number), x: box.x, y: box.y, width: box.width, height: box.height };
      });
      await page.addStyleTag({ content: HIDE_HEADER });
      for (const background of ["#000", "#fff"]) {
        await backdrop(page, background, ABOVE);
        const image = await shot(page, brand);
        let worst = 21;
        for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) worst = Math.min(worst, contrast(brand.color, image.at(x, y)));
        assert.ok(worst >= 4.5, `${glass} over ${background}: ${worst.toFixed(2)}`);
      }
      await backdrop(page, "repeating-linear-gradient(90deg,#000 0 4px,#fff 4px 12px)", ABOVE);
      const row = await shot(page, { x: brand.x, y: brand.y + brand.height / 2, width: brand.width, height: 1 });
      const levels = Array.from({ length: row.width }, (_, x) => row.at(x, 0)[1]);
      const range = Math.max(...levels) - Math.min(...levels);
      assert.ok(range <= 12, `${glass}: ${range} levels between stripe and gap`);
    }, { glass });
  }
});

test("glass optics, header: only phones have it; widening and narrowing piles nothing up", async () => {
  await open(async (page, problems) => {
    const state = () => page.evaluate(() => [
      document.querySelector("body > header").dataset.glassStatus,
      document.querySelectorAll("body > header > .lg-pane").length,
      document.querySelectorAll(".mobile-journal-nav > .lg-pane").length,
      document.querySelectorAll("svg.lg-store > filter").length
    ]);
    const counts = [];
    for (const [width, expected] of [[390, "full"], [1440, "off"], [390, "full"], [1440, "off"], [390, "full"], [844, "full"], [390, "full"]]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForFunction(value => document.querySelector("body > header").dataset.glassStatus === value, expected);
      await page.waitForTimeout(500);
      const [, top, bottom, filters] = await state();
      assert.deepEqual([top, bottom], [expected === "full" ? 1 : 0, 1], `panes at ${width}`);
      counts.push(filters);
    }
    assert.ok(counts.at(-1) <= counts[0] + 4, "filters do not pile up: " + counts.join(" "));
    assert.deepEqual(problems, []);
  });
});

// ===== More menu: frost only =====

test("glass optics, More: frosted, never bent; opaque with glass=off; its titles stay readable", async () => {
  for (const glass of ["full", "frost", "off"]) {
    await open(async (page, problems) => {
      await page.locator("#mobileMoreBtn").click();
      await page.waitForSelector(menu + ":not([hidden])");
      const state = await surface(page, menu);
      if (glass === "off") {
        assert.deepEqual([state.status, state.backdrop, state.color], ["off", "none", "rgb(255, 255, 255)"]);
        return;
      }
      assert.deepEqual([state.status, state.backdrop, state.color], ["frost", "blur(4px) saturate(1.3)", "rgba(255, 255, 255, 0.88)"], glass);
      // what lies directly on the menu's glass: the titles (the entries and buttons have their own opaque paper)
      const titles = await page.locator(menu).evaluate(node => [...node.querySelectorAll("h2, h3")].map(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        const box = range.getBoundingClientRect();
        return { name: element.textContent, color: getComputedStyle(element).color.match(/[\d.]+/g).slice(0, 3).map(Number), x: box.x, y: box.y, width: box.width, height: box.height };
      }));
      assert.equal(titles.length, 3);
      await page.addStyleTag({ content: `${menu} :is(h2, h3) { color: transparent !important; }` });
      for (const background of ["#000", "#fff", "repeating-linear-gradient(90deg,#000 0 4px,#fff 4px 12px)"]) {
        await backdrop(page, background, WHOLE);
        for (const title of titles) {
          const image = await shot(page, title);
          let worst = 21, low = 255, high = 0;
          for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
            worst = Math.min(worst, contrast(title.color, image.at(x, y)));
            low = Math.min(low, image.at(x, y)[1]); high = Math.max(high, image.at(x, y)[1]);
          }
          assert.ok(worst >= 4.5, `${glass}, ${title.name} over ${background}: ${worst.toFixed(2)}`);
          if (background.startsWith("repeating")) assert.ok(high - low <= 12, `${glass}, behind ${title.name}: ${high - low} levels`);
        }
      }
      assert.deepEqual(problems, []);
    }, { glass });
  }
});

test("glass optics, More: entries take the tap and the menu scrolls where it does not fit", async () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 568, height: 320 }]) {
    await open(async (page, problems) => {
      await page.locator("#mobileMoreBtn").click();
      await page.waitForSelector(menu + ":not([hidden])");
      const node = page.locator(menu), box = await node.boundingBox();
      const [full, visible] = await node.evaluate(element => [element.scrollHeight, element.clientHeight]);
      if (viewport.height < 400) {
        assert.ok(full > visible, "short screen: the menu has to scroll");
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.wheel(0, 600);
        await page.waitForFunction(selector => document.querySelector(selector).scrollTop > 40, menu);
      }
      const last = page.locator(`${menu} .mobile-more-entry`).last();
      await last.scrollIntoViewIfNeeded();
      assert.ok(await last.evaluate(element => {
        const rect = element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      }), "the last entry is on top where it is seen");
      await last.click();
      await page.waitForFunction(() => location.hash === "#about");
      assert.deepEqual(problems, []);
    }, { context: { viewport } });
  }
});

// ===== Cost: at most two filtered surfaces =====

// Every surface on the screen that filters what is behind it, and whether it bends it.
const filtered = page => page.evaluate(() => [...document.querySelectorAll("*")]
  .filter(element => element.getClientRects().length && element.checkVisibility({ visibilityProperty: true }) && !element.closest(".lg-stage"))
  .map(element => ({ element, filter: getComputedStyle(element).backdropFilter }))
  .filter(item => item.filter !== "none")
  .map(({ element, filter }) => {
    const host = element.closest(".mobile-journal-nav, body > header, #mobileMoreMenu, dialog");
    const name = host?.matches("header") ? "header" : host?.matches("nav") ? "bar" : host?.id || element.tagName;
    return name + (element.closest(".lg-drop") ? " lens" : "") + (filter.includes("url(") ? " bent" : " blur");
  }).sort());

test("glass optics: never more than two filtered surfaces, More open, calculator and comparison included", async () => {
  for (const glass of ["full", "frost"]) {
    await open(async (page, problems) => {
      const kind = glass === "full" ? "bent" : "blur", two = [`bar ${kind}`, `header ${kind}`];
      await page.waitForTimeout(500);
      assert.deepEqual(await filtered(page), two, `${glass}: at rest`);
      await page.locator("#mobileMoreBtn").click();
      await page.waitForSelector(menu + ":not([hidden])");
      assert.deepEqual(await filtered(page), [`bar ${kind}`, "mobileMoreMenu blur"], `${glass}: More is open`);
      const top = await surface(page, header);
      assert.deepEqual([top.backdrop, top.color, top.image], ["none", "rgb(255, 255, 255)", "none"], `${glass}: the header is opaque meanwhile`);
      await page.keyboard.press("Escape");
      await page.waitForSelector(menu, { state: "hidden" });
      assert.deepEqual(await filtered(page), two, `${glass}: More is closed again`);
      for (const index of [0, 1]) await page.locator("#products .product .compare-mini").nth(index).click();
      await page.locator("#comparePanel [data-compare-open]").click();
      await page.waitForSelector("#compareDialog[open]");
      assert.deepEqual(await filtered(page), two, `${glass}: comparison dialog`);
      await page.keyboard.press("Escape");
      await page.locator(`${nav} [data-open-nutrition]`).click();
      await page.waitForSelector("#nutritionDrawer.open");
      assert.deepEqual(await filtered(page), two, `${glass}: calculator`);
      assert.deepEqual(problems, []);
    }, { glass });
  }
});

test("glass optics: in flight the lens only frosts, so bar and header stay the two bent surfaces", async () => {
  await open(async (page, problems) => {
    await page.evaluate(() => { LiquidGlass.config.speed = .08; });
    await page.locator(`${nav} [data-open-diary]`).click();
    for (const wait of [300, 300, 300]) {
      await page.waitForTimeout(wait);
      assert.deepEqual(await filtered(page), ["bar bent", "bar lens blur", "header bent"]);
    }
    assert.equal(await page.locator(`${nav} > .lg-drop > .lg-view`).evaluate(node => getComputedStyle(node).backdropFilter), "blur(4px) saturate(1.3)");
    assert.deepEqual(problems, []);
  });
});

// ===== Sidebar: volume, nothing to blur =====

test("glass optics, sidebar: the current entry has volume and stays readable, nothing filters; off leaves it flat", async () => {
  const look = page => page.locator(current).evaluate(node => [getComputedStyle(node).backgroundImage, getComputedStyle(node).boxShadow]);
  for (const [glass, context, expected] of [["", {}, "volume"], ["frost", {}, "volume"], ["off", {}, "off"], ["", { forcedColors: "active" }, "off"]]) {
    await open(async (page, problems) => {
      assert.equal((await surface(page, "#workspaceSidebar")).status, expected);
      assert.deepEqual(await filtered(page), []);
      const [image, shadow] = await look(page);
      if (expected === "off") {
        assert.equal(image, "none");
        if (glass === "off") assert.equal(shadow, "none");
      } else {
        assert.match(image, /^linear-gradient/);
        assert.match(shadow, /inset/);
        const label = await page.locator(`${current} > span`).evaluate(node => {
          const box = node.getBoundingClientRect();
          return { color: getComputedStyle(node).color.match(/[\d.]+/g).slice(0, 3).map(Number), x: box.x, y: box.y, width: box.width, height: box.height };
        });
        await page.addStyleTag({ content: `${current} > span { visibility: hidden !important; }` });
        const under = await shot(page, label);
        let worst = 21;
        for (let y = 0; y < under.height; y++) for (let x = 0; x < under.width; x++) worst = Math.min(worst, contrast(label.color, under.at(x, y)));
        assert.ok(worst >= 4.5, "label on the raised entry: " + worst.toFixed(2));
      }
      assert.deepEqual(problems, []);
    }, { glass, context: { viewport: { width: 1440, height: 900 }, ...context } });
  }
});
