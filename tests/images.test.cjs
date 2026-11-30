"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function load(file, sandbox) {
  vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox);
}

function createSandbox() {
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  load("melora-images.js", sandbox);
  load("food-data.js", sandbox);
  load("tea-data.js", sandbox);
  return sandbox;
}

test("every catalog product has a Soft Vector illustration file", () => {
  const { window } = createSandbox();
  const images = window.MeloraImages;
  const foods = window.MELORALAB_FOODS;
  assert.equal(images.productCount, 304);
  assert.equal(foods.length, 304);

  const seen = new Set();
  const missing = [];
  for (const [id] of foods) {
    const src = images.product(id);
    if (!src) { missing.push(id); continue; }
    if (seen.has(src)) missing.push(id + " (duplicate path)");
    seen.add(src);
    assert.ok(src.endsWith(".svg"), id + " must use SVG");
    assert.ok(fs.existsSync(path.join(root, src)), id + " file is missing: " + src);
  }
  assert.deepEqual(missing, []);
});

test("every tea entry has a Soft Vector illustration file", () => {
  const { window } = createSandbox();
  const images = window.MeloraImages;
  const teas = window.MELORALAB_TEAS;
  assert.equal(images.teaCount, 100);
  assert.equal(teas.length, 100);

  const missing = [];
  for (let index = 0; index < teas.length; index += 1) {
    const src = images.tea(index);
    if (!src) { missing.push(index); continue; }
    assert.ok(src.endsWith(".svg"));
    assert.ok(fs.existsSync(path.join(root, src)), "tea " + index + " missing: " + src);
  }
  assert.deepEqual(missing, []);
});

test("illustration folder has no orphan files and unknown ids fall back to null", () => {
  const { window } = createSandbox();
  const images = window.MeloraImages;
  const productIds = new Set(window.MELORALAB_FOODS.map(row => row[0]));
  const files = fs.readdirSync(path.join(root, "assets/melora-soft-vector/products"));
  const orphans = files.filter(name => name.endsWith(".svg") && !productIds.has(name.replace(/\.svg$/, "")));
  assert.deepEqual(orphans, []);
  assert.equal(images.product("unknown-product"), null);
  assert.equal(images.tea(999), null);
});

test("old watercolor illustrations stay available for fallback", () => {
  const old = path.join(root, "assets/meloralab-watercolor");
  assert.ok(fs.existsSync(old), "legacy illustration folder must remain");
  assert.ok(fs.readdirSync(path.join(old, "icons")).length > 0);
});
