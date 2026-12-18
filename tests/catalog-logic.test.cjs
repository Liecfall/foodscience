const test = require("node:test");
const assert = require("node:assert/strict");
const { listProducts, matchesMacros, normalizeSortMode, readSortMode, saveSortMode } = require("../catalog-logic.js");

const foods = [
  { id: "yogurt", ru: "Йогурт", de: "Joghurt", cat: "dairy", cal: 65, p: 3, fat: 3, carb: 4 },
  { id: "apricot", ru: "Абрикос", de: "Aprikose", cat: "fruit", cal: 45, p: null, fat: null, carb: 11 },
  { id: "cheese", ru: "Сыр", de: "Käse", cat: "dairy", cal: 320, p: 20, fat: 26, carb: 1 },
  { id: "apple", ru: "Яблоко", de: "Apfel", cat: "fruit", cal: null, p: 0, fat: 0, carb: 14 },
  { id: "milk", ru: "Молоко", de: "Milch", cat: "dairy", cal: 65, p: 3, fat: 3.5, carb: 4.7 }
];

test("macro filter keeps products within the limits and hides unknown values", () => {
  assert.deepEqual(ids({ sortMode: "all", macros: { minProtein: 10 } }), ["cheese"]);
  assert.deepEqual(ids({ sortMode: "all", macros: { maxFat: 3.5 } }), ["yogurt", "apple", "milk"]);
  assert.deepEqual(ids({ sortMode: "all", macros: { maxCarb: 4 } }), ["yogurt", "cheese"]);
  assert.deepEqual(ids({ sortMode: "all", macros: { minProtein: 0, maxFat: null, maxCarb: null } }), foods.map(food => food.id));
  assert.equal(matchesMacros({ p: 5, fat: 1, carb: 2 }, null), true);
});
test("the typo-tolerant fallback respects the macro filter too", () => {
  assert.deepEqual(ids({ sortMode: "all", query: "йогурд" }), ["yogurt"]);
  assert.deepEqual(ids({ sortMode: "all", query: "йогурд", macros: { maxFat: 2 } }), []);
  assert.deepEqual(ids({ sortMode: "all", query: "йогурд", macros: { maxFat: 3 } }), ["yogurt"]);
});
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

test("everyday words find products listed under another name, and two letters only match word starts", () => {
  const items = [
    {id:"potato", ru:"Картофель", de:"Kartoffel"},
    {id:"cinnamon", ru:"Корица молотая", de:"Zimt"},
    {id:"chicken", ru:"Куриная грудка", de:"Hähnchenbrust"},
    {id:"carrot", ru:"Морковь", de:"Karotte"},
    {id:"egg", ru:"Яйцо", de:"Ei"},
    {id:"meat", ru:"Мясо", de:"Fleisch"}
  ];
  const query = text => ids({query:text,sortMode:"all"},items);
  assert.deepEqual(query("картошка"),["potato"]);
  assert.deepEqual(query("курица"),["chicken"]);
  assert.deepEqual(query("морковка"),["carrot"]);
  assert.deepEqual(query("Möhre"),["carrot"]);
  assert.deepEqual(query("Ei"),["egg"]);
});
