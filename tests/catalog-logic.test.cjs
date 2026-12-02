const test = require("node:test");
const assert = require("node:assert/strict");
const { listProducts, normalizeSortMode, readSortMode, saveSortMode } = require("../catalog-logic.js");

const foods = [
  { id: "yogurt", ru: "Йогурт", de: "Joghurt", cat: "dairy", cal: 65, p: 3 },
  { id: "apricot", ru: "Абрикос", de: "Aprikose", cat: "fruit", cal: 45, p: null },
  { id: "cheese", ru: "Сыр", de: "Käse", cat: "dairy", cal: 320, p: 20 },
  { id: "apple", ru: "Яблоко", de: "Apfel", cat: "fruit", cal: null, p: 0 },
  { id: "milk", ru: "Молоко", de: "Milch", cat: "dairy", cal: 65, p: 3 }
];
const settings = { query: "", category: "all", sortMode: "name", language: "ru" };
const ids = (overrides, source = foods) => listProducts(source, { ...settings, ...overrides }).map(food => food.id);

test("sorts names in the current interface language", () => {
  assert.deepEqual(ids(), ["apricot", "yogurt", "milk", "cheese", "apple"]);
  assert.deepEqual(ids({ language: "de" }), ["apple", "apricot", "yogurt", "cheese", "milk"]);
});

test("all keeps the source order and still applies the search and category", () => {
  assert.deepEqual(ids({ sortMode: "all" }), foods.map(food => food.id));
  assert.deepEqual(ids({ sortMode: "all", category: "dairy" }), ["yogurt", "cheese", "milk"]);
  assert.deepEqual(ids({ sortMode: "all", category: "dairy", query: "Milch" }), ["milk"]);
});

test("popular promotes the editorial selection without hiding other matches", () => {
  assert.deepEqual(ids({ sortMode: "popular" }), ["apple", "milk", "yogurt", "apricot", "cheese"]);
  assert.deepEqual(ids({ sortMode: "popular", category: "dairy", language: "de" }), ["milk", "yogurt", "cheese"]);
  assert.deepEqual(ids({ sortMode: "popular", query: "Käse" }), ["cheese"]);
});

test("keeps bilingual search, category and the favorites subset independent of sort", () => {
  assert.deepEqual(ids({ query: " KÄSE ", category: "dairy", sortMode: "calories" }), ["cheese"]);
  assert.deepEqual(ids({ query: "МОЛОКО", category: "dairy", language: "de", sortMode: "protein" }), ["milk"]);
  assert.deepEqual(ids({ query: "käse", category: "fruit", sortMode: "protein" }), []);
  assert.deepEqual(ids({ category: "dairy", sortMode: "calories" }, [foods[0], foods[3], foods[4]]), ["yogurt", "milk"]);
});

test("treats zero as a value, puts unknown metrics last, and uses names for ties", () => {
  assert.deepEqual(ids({ sortMode: "calories" }), ["cheese", "yogurt", "milk", "apricot", "apple"]);
  assert.deepEqual(ids({ sortMode: "protein" }), ["cheese", "yogurt", "milk", "apple", "apricot"]);
  assert.deepEqual(ids({ sortMode: "calories", language: "de", category: "dairy" }), ["cheese", "yogurt", "milk"]);
  assert.deepEqual(foods.map(food => food.id), ["yogurt", "apricot", "cheese", "apple", "milk"]);
});

test("remembers only supported sort modes in the supplied session storage", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(readSortMode(storage), "all");
  saveSortMode(storage, "calories");
  assert.equal(readSortMode(storage), "calories");
  saveSortMode(storage, "protein");
  assert.equal(readSortMode(storage), "protein");
  saveSortMode(storage, "popular");
  assert.equal(readSortMode(storage), "popular");
  saveSortMode(storage, "all");
  assert.equal(readSortMode(storage), "all");
  saveSortMode(storage, "name");
  assert.equal(readSortMode(storage), "name");
  saveSortMode(storage, "old-value");
  assert.equal(readSortMode(storage), "all");
  assert.equal(normalizeSortMode("__proto__"), "all");
});

test("falls back to source order when session storage is unavailable", () => {
  const blocked = {
    getItem() { throw new Error("Unavailable"); },
    setItem() { throw new Error("Unavailable"); }
  };
  assert.equal(readSortMode(blocked), "all");
  assert.doesNotThrow(() => saveSortMode(blocked, "protein"));
});

test("normalizes bilingual words and ranks names, categories and descriptions", () => {
  const items = [
    {id:"description", descRu:"Источник белка", descDe:"Eiweiß"},
    {id:"category", cat:"milk"},
    {id:"name", ru:"Белка", de:"Käse"},
    {id:"tea", ru:"Зелёный чай"}
  ];
  const query = text => ids({query:text,sortMode:"all",categoryLabels:{milk:"Молочные · Белка"}},items);
  assert.deepEqual(query("белка"),["name","category","description"]);
  assert.deepEqual(query("источник белка"),["description"]);
  assert.deepEqual(query("молочные"),["category"]);
  assert.deepEqual(query("kase"),query("Käse"));
  assert.deepEqual(query("eiweiss"),["description"]);
  assert.deepEqual(query("зеленый"),["tea"]);
  assert.deepEqual(query("чай сыр"),[]);
});

test("cached text stays correct across data edits, changing labels and replacement records", () => {
  const product = { id: "sample", ru: "Сыр", de: "Käse", cat: "dairy", descDe: "Eiweiß", descRu: "Белок" };
  const source = [product];
  const search = (query, categoryLabels = { dairy: "Молочные" }) => ids({ query, sortMode: "all", categoryLabels }, source);
  assert.deepEqual(search("сыр eiweiss"), ["sample"]);
  assert.deepEqual(search("сыр eiweiss"), ["sample"]); // warm index
  assert.deepEqual(search("молочные"), ["sample"]);
  assert.deepEqual(search("молочные", { dairy: "Новая категория" }), []);
  assert.deepEqual(search("новая", { dairy: "Новая категория" }), ["sample"]);
  product.ru = "Творог";
  product.descDe = "Calcium";
  assert.deepEqual(search("сыр eiweiss"), []);
  assert.deepEqual(search("творог calcium"), ["sample"]);
  product.cat = "other";
  assert.deepEqual(search("молочные"), []);
  source[0] = { ...product, de: "Quark", descRu: "Свежий" };
  assert.deepEqual(search("kase"), []);
  assert.deepEqual(search("quark свежий"), ["sample"]);
});
