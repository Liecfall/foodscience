#!/usr/bin/env node
"use strict";

// A deterministic CPU/payload diagnostic, not a Lighthouse or network benchmark.
// Compare two implementations against the SAME current data and query suite.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");
const { execFileSync } = require("node:child_process");
const { performance } = require("node:perf_hooks");
const root = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const baselineIndex = args.indexOf("--baseline");
const baseline = baselineIndex >= 0 ? args[baselineIndex + 1] : null;
if (baselineIndex >= 0 && !baseline) throw new Error("--baseline requires a git revision");
const read = file => fs.readFileSync(path.join(root, file));
const fromGit = (revision, file) => execFileSync("git", ["show", `${revision}:${file}`], { cwd: root });

const foodContext = { window: {} };
vm.runInNewContext(read("food-data.js").toString(), foodContext);
const products = Array.from(foodContext.window.MELORALAB_FOODS, row => ({
  id: row[0], cat: row[1], ru: row[3], de: row[4], descRu: row[5], descDe: row[6],
  p: row[7], fat: row[8], carb: row[9], cal: row[10]
}));
const categoryLabels = {
  dairy: "Молочные продукты Milchprodukte", meat: "Мясо Fleisch", fish: "Рыба Fisch",
  grain: "Зерновые Getreide", fruit: "Фрукты и овощи Obst Gemüse", other: "Прочее Sonstiges",
  legumes: "Бобовые Hülsenfrüchte", oils: "Масла Öle", drinks: "Напитки Getränke",
  snacks: "Снеки Snacks", prepared: "Готовые блюда Fertiggerichte"
};
const baseOptions = { query: "", category: "all", sortMode: "all", language: "ru", categoryLabels };
const typing = ["м", "мо", "мол", "моло", "молок", "молоко", "K", "Kä", "Käs", "Käse",
  "Hähnchen", "Eiweiß", "рыба", "овсянка", "белок", "молоко жир", "молоко Käse", "foobar", "!", "", "  "];
const searchSuite = typing.map((query, i) => ({ ...baseOptions, query, language: i % 2 ? "ru" : "de" }));
const mixedSuite = ["all", "popular", "name", "calories", "protein"].flatMap(sortMode =>
  ["ru", "de"].flatMap(language => ["", "Milch", "рыба"].map(query => ({ ...baseOptions, query, sortMode, language })))
).concat(["fruit", "dairy", "fish", "other"].map(category => ({ ...baseOptions, category })));
function implementation(source) {
  const exports = { exports: {} };
  vm.compileFunction(source.toString(), ["module", "require"], { filename: "catalog-logic.js" })(exports,
    name => require(path.resolve(root, name)));
  return exports.exports.listProducts;
}
const implementations = { current: () => implementation(read("catalog-logic.js")) };
if (baseline) implementations.baseline = () => implementation(fromGit(baseline, "catalog-logic.js"));
const current = implementations.current();
const reference = implementations.baseline?.();
if (reference) for (const options of [...searchSuite, ...mixedSuite]) {
  assert.deepEqual(current(products, options).map(p => p.id), reference(products, options).map(p => p.id),
    `Different result/order: ${JSON.stringify(options)}`);
}
function runSuite(fn, suite, loops) {
  let checksum = 0;
  for (let i = 0; i < loops; i++) for (const options of suite) checksum += fn(products, options).length;
  return checksum;
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const round = value => Math.round(value * 1000) / 1000;
function measure(suite, loops, samples = 9) {
  const functions = Object.fromEntries(Object.entries(implementations).map(([name, make]) => [name, make()]));
  const values = Object.fromEntries(Object.keys(functions).map(name => [name, []]));
  for (const fn of Object.values(functions)) runSuite(fn, suite, 10); // warm-up, includes index population
  let checksum;
  // Alternate which implementation runs first to limit order/thermal bias.
  for (let i = 0; i < samples; i++) {
    const entries = Object.entries(functions);
    if (i % 2) entries.reverse();
    for (const [name, fn] of entries) {
      const start = performance.now();
      const result = runSuite(fn, suite, loops);
      values[name].push((performance.now() - start) / (loops * suite.length));
      if (checksum === undefined) checksum = result;
      assert.equal(result, checksum);
    }
  }
  return Object.fromEntries(Object.entries(values).map(([name, times]) => [name, {
    medianMsPerCall: round(median(times)), minMsPerCall: round(Math.min(...times)), maxMsPerCall: round(Math.max(...times))
  }]));
}
function cold() {
  const values = Object.fromEntries(Object.keys(implementations).map(name => [name, []]));
  // Alternate implementations here too, using a fresh index for every sample.
  for (let i = 0; i < 15; i++) {
    const entries = Object.entries(implementations);
    if (i % 2) entries.reverse();
    for (const [name, make] of entries) {
      const fn = make();
      const start = performance.now();
      fn(products, { ...baseOptions, query: "Milch" });
      values[name].push(performance.now() - start);
    }
  }
  return Object.fromEntries(Object.entries(values).map(([name, times]) => [name, { medianMsFirstSearch: round(median(times)) }]));
}

function payload(reader) {
  const html = reader("index.html");
  const paths = new Set(["index.html"]);
  for (const tag of html.toString().matchAll(/<(?:script\b[^>]*|link\b[^>]*rel=["']stylesheet["'][^>]*|link\b[^>]*href=[^>]*rel=["']stylesheet["'][^>]*)>/gi)) {
    const ref = tag[0].match(/(?:src|href)=["']([^"']+)["']/i)?.[1];
    if (ref && !/^(?:https?:|\/\/)/i.test(ref)) paths.add(ref.split("?")[0]);
  }
  const assets = [...paths].map(file => {
    const data = reader(file);
    return { file, rawBytes: data.length, gzipBytes: zlib.gzipSync(data, { level: 9 }).length };
  });
  return { files: assets.length, rawBytes: assets.reduce((sum, asset) => sum + asset.rawBytes, 0),
    gzipBytesEstimate: assets.reduce((sum, asset) => sum + asset.gzipBytes, 0),
    largest: assets.sort((a, b) => b.rawBytes - a.rawBytes).slice(0, 8) };
}
const output = {
  node: process.version, platform: process.platform, architecture: process.arch, catalogSize: products.length,
  comparisonRevision: baseline, equivalenceCases: reference ? searchSuite.length + mixedSuite.length : null,
  firstSearch: cold(), repeatedSearch: measure(searchSuite, 15), mixedFilterSort: measure(mixedSuite, 8),
  staticLocalHtmlJsCss: { current: payload(read), ...(baseline && { baseline: payload(file => fromGit(baseline, file)) }) },
  notes: "Warm medians of nine samples, ms/call, same data; isolated JS CPU only. Gzip size is theoretical, excludes images, fonts, external resources and network overhead."
};
console.log(JSON.stringify(output, null, 2));
