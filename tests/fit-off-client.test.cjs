"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const off = require("../fit/off-client.js");

function memory() {
  const map = new Map();
  return { getItem: key => map.has(key) ? map.get(key) : null, setItem: (key, value) => map.set(key, String(value)), removeItem: key => map.delete(key), map };
}

const answer = (status, body) => ({ status, json: async () => { if (body instanceof Error) throw body; return body; } });
const product = {
  status: 1,
  product: {
    product_name: "Nutella", product_name_de: "Nuss-Nugat-Creme", brands: "Ferrero, Nutella", product_quantity_unit: "g", serving_quantity: "15",
    image_front_url: "https://images.example.test/x.jpg", ingredients_text: "x".repeat(5000),
    nutriments: { "energy-kcal_100g": 539, energy_100g: 2252, fat_100g: "30.9", proteins_100g: 6.3, fiber_100g: 0, sugars_100g: -1, salt_100g: "much" }
  }
};

function setup(replies, extra = {}) {
  const storage = memory();
  const calls = [];
  const waited = [];
  let time = 1_000_000;
  const client = off.createClient({
    storage, now: () => time, wait: async ms => { waited.push(ms); time += ms; },
    fetch: async (url, options) => {
      calls.push({ url, options });
      const reply = replies[Math.min(calls.length, replies.length) - 1];
      return typeof reply === "function" ? reply(options) : reply;
    },
    ...extra
  });
  return { storage, calls, waited, client, later: ms => { time += ms; } };
}

test("nothing leaves the browser without consent", async () => {
  const { client, calls } = setup([answer(200, product)]);
  assert.deepEqual(await client.lookup("3017620422003"), { status: "consent" });
  assert.equal(calls.length, 0);
});

test("a found product is reduced to the known fields", async () => {
  const { client, calls, storage } = setup([answer(200, product)]);
  off.consent(storage, null);
  const result = await client.lookup("3017620422003", { language: "de" });
  assert.equal(result.status, "found");
  assert.equal(result.product.name, "Nuss-Nugat-Creme");
  assert.equal(result.product.brand, "Ferrero");
  assert.equal(result.product.basis, "100g");
  assert.equal(result.product.servingSize, 15);
  assert.deepEqual(result.product.values, { kcal: 539, kj: 2252, fat: 30.9, satFat: null, carb: null, sugar: null, fiber: 0, protein: 6.3, salt: null, sodium: null });
  assert.equal(result.product.ingredients.length, 2000);
  assert.ok(!storage.map.get(off.CACHE_KEY).includes("image"));
  const { url, options } = calls[0];
  assert.ok(url.startsWith("https://world.openfoodfacts.org/api/v2/product/3017620422003.json?fields="));
  assert.equal(options.credentials, "omit");
  assert.equal(options.referrerPolicy, "no-referrer");
  assert.equal(options.headers, undefined);
});

test("the cache answers for seven days, per account", async () => {
  const { client, calls, storage, later } = setup([answer(200, product)]);
  off.consent(storage, null);
  await client.lookup("3017620422003");
  later(6 * 24 * 3600 * 1000);
  assert.equal((await client.lookup("3017620422003")).status, "found");
  assert.equal(calls.length, 1);
  later(2 * 24 * 3600 * 1000);
  await client.lookup("3017620422003");
  assert.equal(calls.length, 2);
  assert.deepEqual(await client.lookup("3017620422003", { scope: "other" }), { status: "consent" });
});

test("revoking the consent drops the cache", async () => {
  const { client, storage } = setup([answer(200, product)]);
  off.consent(storage, "a");
  await client.lookup("3017620422003", { scope: "a" });
  assert.equal(storage.map.size, 2);
  off.forget(storage, "a");
  assert.equal(storage.map.size, 0);
  assert.deepEqual(await client.lookup("3017620422003", { scope: "a" }), { status: "consent" });
});

test("two requests are at least four seconds apart", async () => {
  const { client, storage, waited, later } = setup([answer(404, { status: 0 })]);
  off.consent(storage, null);
  await client.lookup("3017620422003");
  later(1000);
  await client.lookup("40111216");
  assert.deepEqual(waited, [3000]);
});

test("trouble gets its own answer and is not cached", async () => {
  const cases = [
    [answer(404, { status: 0 }), "notfound"],
    [answer(429, {}), "busy"],
    [answer(503, {}), "busy"],
    [answer(500, {}), "error"],
    [answer(200, new SyntaxError("not JSON")), "error"],
    [answer(200, { status: 1 }), "error"],
    [() => { throw new TypeError("no network"); }, "offline"]
  ];
  for (const [reply, expected] of cases) {
    const { client, storage } = setup([reply]);
    off.consent(storage, null);
    assert.deepEqual(await client.lookup("3017620422003"), { status: expected });
    assert.equal(storage.getItem(off.CACHE_KEY), null, expected);
  }
});

test("a silent server is cut off", async () => {
  const hang = options => new Promise((_, reject) => options.signal.addEventListener("abort", () => reject(new Error("aborted"))));
  const { client, storage } = setup([hang], { timeout: 20 });
  off.consent(storage, null);
  assert.deepEqual(await client.lookup("3017620422003"), { status: "timeout" });
});
