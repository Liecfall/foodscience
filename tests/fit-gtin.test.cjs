"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const gtin = require("../fit/gtin-logic.js");

test("valid codes get one spelling per product", () => {
  const cases = [
    ["3017620422003", "3017620422003"],   // EAN-13
    ["40111216", "40111216"],             // EAN-8 stays 8 digits
    ["034000470693", "0034000470693"],    // UPC-A becomes 13
    ["04252614", "0042100005264"],        // UPC-E is expanded
    ["03017620422003", "3017620422003"],  // GTIN-14 with a leading zero
    ["0000040111216", "40111216"],        // EAN-8 written with zeros in front
    [" 3017 6204-22003 ", "3017620422003"]
  ];
  for (const [input, expected] of cases) assert.deepEqual(gtin.parse(input), { gtin: expected }, input);
});

test("a wrong check digit, length or character is refused", () => {
  assert.deepEqual(gtin.parse("3017620422004"), { error: "check" });
  assert.deepEqual(gtin.parse("4011121"), { error: "length" });
  assert.deepEqual(gtin.parse("301762042200"), { error: "check" });
  assert.deepEqual(gtin.parse("https://example.test/q"), { error: "format" });
  assert.deepEqual(gtin.parse(""), { error: "format" });
  assert.deepEqual(gtin.parse(null), { error: "format" });
});

test("UPC-E expansion follows the last digit", () => {
  assert.equal(gtin.expandUpcE("04252614"), "042100005264");
  assert.equal(gtin.expandUpcE("01234531"), "012300000451");
  assert.equal(gtin.expandUpcE("01234541"), "012340000051");
  assert.equal(gtin.expandUpcE("01234591"), "012345000091");
});
