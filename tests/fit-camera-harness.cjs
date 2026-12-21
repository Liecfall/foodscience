"use strict";

// Shared by the camera and label tests. Pictures are drawn in the page, so no real photos are kept here.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "..");
const axeSource = require.resolve("axe-core/axe.min.js");

const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });

// Only this origin is served: a request anywhere else (a CDN, an upload) fails the test.
async function browse(browser, callback, { origin = "https://melora.test", url = "/?fit=on#fit/scan", init, initArg, missing, ...options } = {}) {
  const context = await browser.newContext({ locale: "ru-RU", reducedMotion: "reduce", viewport: { width: 1280, height: 900 }, ...options });
  try {
    const page = await context.newPage();
    const errors = [];
    const asked = [];
    const blocked = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    // On the context, so that requests of the recognition worker are seen as well.
    await context.route("**/*", async route => {
      const request = route.request();
      const target = new URL(request.url());
      if (target.origin !== origin) { blocked.push(target.href); return route.abort(); }
      asked.push(request.method() + " " + target.pathname);
      if (missing?.test(target.pathname)) return route.abort();
      if (target.pathname === "/supabase-config.js") return route.fulfill({ contentType: "text/javascript", body: "" });
      const file = path.resolve(root, target.pathname === "/" ? "index.html" : "." + target.pathname);
      if (!file.startsWith(root + path.sep) || !await fs.stat(file).then(value => value.isFile(), () => false)) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file, headers: { "access-control-allow-origin": "*" }, ...(file.endsWith(".wasm") ? { contentType: "application/wasm" } : {}) });
    });
    if (init) await page.addInitScript(init, initArg);
    await page.goto(origin + url, { waitUntil: "load" });
    await page.waitForSelector("#fitTitle");
    await callback(page, { asked });
    // A test that cuts off a download expects the browser to report it.
    if (!missing) assert.deepEqual(errors, []);
    assert.deepEqual(blocked, []);
  } finally {
    await context.close();
  }
}

// EAN-13 as a row of modules: "1" is a bar.
function ean13(code) {
  const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const R = L.map(bits => [...bits].map(bit => bit === "1" ? "0" : "1").join(""));
  const G = R.map(bits => [...bits].reverse().join(""));
  const parity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][code[0]];
  const left = [...code.slice(1, 7)].map((digit, i) => (parity[i] === "L" ? L : G)[digit]).join("");
  const right = [...code.slice(7)].map(digit => R[digit]).join("");
  return "101" + left + "01010" + right + "101";
}

const png = (page, draw, arg) => page.evaluate(([source, value]) => {
  const canvas = document.createElement("canvas");
  new Function("canvas", "value", "(" + source + ")(canvas, value)")(canvas, value);
  return canvas.toDataURL("image/png").split(",")[1];
}, [draw.toString(), arg]).then(data => Buffer.from(data, "base64"));

const barcodePng = (page, code, { turned = false } = {}) => png(page, (canvas, { bits, turned }) => {
  const width = (bits.length + 20) * 4;
  canvas.width = turned ? 240 : width;
  canvas.height = turned ? width : 240;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  [...bits].forEach((bit, i) => {
    if (bit !== "1") return;
    if (turned) context.fillRect(20, 40 + i * 4, 200, 4);
    else context.fillRect(40 + i * 4, 20, 4, 200);
  });
}, { bits: code ? ean13(code) : "", turned });

const textPng = (page, lines) => png(page, (canvas, rows) => {
  canvas.width = 1200;
  canvas.height = 100 + rows.length * 70;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  context.font = "40px Arial";
  rows.forEach((row, i) => context.fillText(row, 60, 90 + i * 70));
}, lines);

const photo = (name, buffer) => ({ name, mimeType: "image/png", buffer });

// A whole phone photo of a packet: the code is a small part of it and may lie at an angle.
const packetPng = (page, code, { module, angle = 0 }) => png(page, (canvas, { bits, module, angle }) => {
  canvas.width = 4032;
  canvas.height = 3024;
  const context = canvas.getContext("2d");
  context.fillStyle = "#b8321f";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(2600, 2000);
  context.rotate(angle * Math.PI / 180);
  const width = bits.length * module;
  context.fillStyle = "#fff";
  context.fillRect(-width / 2 - 12 * module, -40 * module, width + 24 * module, 80 * module);
  context.fillStyle = "#000";
  [...bits].forEach((bit, i) => { if (bit === "1") context.fillRect(-width / 2 + i * module, -30 * module, module, 60 * module); });
}, { bits: ean13(code), module, angle });

module.exports = { launch, browse, ean13, barcodePng, packetPng, textPng, photo, axeSource };
