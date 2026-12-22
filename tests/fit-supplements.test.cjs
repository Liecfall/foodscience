const { test } = require("node:test");
const assert = require("node:assert/strict");
const data = require("../fit/supplements-data.js");
const logic = require("../fit/supplements-logic.js");

const card = (id, items, extra) => logic.normalize({ id, name: id, items, ...extra });

test("every substance and claim exists in Russian and German", () => {
  assert.equal(new Set(data.ALL.map(item => item.id)).size, data.ALL.length);
  for (const item of data.ALL) {
    for (const name of [item.ru, item.de]) assert.equal(logic.substance(name)?.id, item.id, name);
    for (const claim of item.claims) {
      assert.ok(claim.ru.trim() && claim.de.trim(), item.id);
      assert.doesNotMatch(claim.de, /[А-Яа-яЁё]/);
      assert.ok(data.CONDITIONS[claim.condition]?.ru && data.CONDITIONS[claim.condition].de, claim.condition);
    }
  }
  for (const condition of Object.values(data.CONDITIONS)) assert.doesNotMatch(condition.de, /[А-Яа-яЁё]/);
});

test("a substance is recognised in a label line, and a look-alike is not", () => {
  const id = name => logic.substance(name)?.id ?? null;
  assert.equal(id("Магний (цитрат)"), "magnesium");
  assert.equal(id("Magnesiumcitrat"), "magnesium");
  assert.equal(id("Креатин моногидрат"), "creatine");
  assert.equal(id("Витамин D3"), "vitamin-d");
  assert.equal(id("Витамин Д3"), "vitamin-d");
  assert.equal(id("EPA/DHA"), "epa-dha");
  assert.equal(id("Zinkgluconat"), "zinc");
  for (const other of ["Креатинин", "Vitamin B1", "Фолиевая кислота", "Омега-3", ""]) assert.equal(id(other), null, other);
});

test("the form keeps unknown apart from zero and names the wrong row", () => {
  const good = logic.read({ name: " Магний ", count: "2", form: "capsule", rows: [{ name: "Магний", amount: "0,4", unit: "g" }, { name: "Цинк", amount: "", unit: "mg" }, { name: "", amount: "", unit: "mg" }] });
  assert.deepEqual(good.errors, []);
  assert.equal(good.card.name, "Магний");
  assert.deepEqual(good.card.items.map(item => [item.name, item.amount, item.unit]), [["Магний", 0.4, "g"], ["Цинк", null, "mg"]]);
  const bad = logic.read({ name: "", count: "0", rows: [{ name: "Цинк", amount: "1" }, { name: "", amount: "5" }, { name: "Железо", amount: "много" }] });
  assert.deepEqual(bad.errors, [{ field: "name" }, { field: "count" }, { field: "row", row: 2 }, { field: "row", row: 3 }]);
});

test("a value per piece only for several capsules, tablets or scoops", () => {
  const item = { name: "Магний", amount: 400, unit: "mg" };
  assert.equal(logic.perPiece({ form: "capsule", count: 2 }, item), 200);
  assert.equal(logic.perPiece({ form: "capsule", count: 3 }, item), 133.3);
  assert.equal(logic.perPiece({ form: "capsule", count: 1 }, item), null);
  assert.equal(logic.perPiece({ form: "g", count: 5 }, item), null);
  assert.equal(logic.perPiece({ form: "capsule", count: 3 }, { ...item, amount: null }), null);
});

test("search finds a substance in the other language", () => {
  const one = card("a", [{ name: "Magnesium", amount: 1, unit: "g" }], { brand: "Nord", ingredients: "Cellulose" });
  for (const query of ["", "магний", "magnesium", "magn", "Магн", "nord", "cellul"]) assert.ok(logic.matches(one, query), query);
  assert.ok(!logic.matches(one, "цинк"));
});

test("comparison converts masses and keeps international units apart", () => {
  const cards = [
    card("a", [{ name: "Magnesium", amount: 0.4, unit: "g" }, { name: "Vitamin D", amount: 800, unit: "IU" }, { name: "Цинк", amount: 5, unit: "mg" }, { name: "Цинк", amount: 5, unit: "mg" }]),
    card("b", [{ name: "Магний", amount: 300, unit: "mg" }, { name: "Витамин D3", amount: 20, unit: "µg" }])
  ];
  assert.deepEqual(logic.comparable(cards).map(option => option.key), ["magnesium", "vitamin-d"]);
  const magnesium = logic.compare(cards, "magnesium");
  assert.deepEqual(magnesium.mass.map(row => [row.card.id, row.amount, row.unit]), [["a", 400, "mg"], ["b", 300, "mg"]]);
  assert.deepEqual(magnesium.iu, []);
  const vitamin = logic.compare(cards, "vitamin-d");
  assert.deepEqual(vitamin.mass.map(row => [row.card.id, row.amount, row.unit]), [["b", 20, "µg"]]);
  assert.deepEqual(vitamin.iu.map(row => [row.card.id, row.amount]), [["a", 800]]);
});

test("a stored card from elsewhere is read field by field", () => {
  const read = logic.normalize({ id: "fit:x", name: 5, type: "nonsense", form: "bucket", count: -2, items: [{ name: "Цинк", amount: "5", unit: "kg" }, { amount: 1 }, null] });
  assert.deepEqual([read.name, read.type, read.form, read.count], ["", "other", "capsule", null]);
  assert.deepEqual(read.items, [{ name: "Цинк", amount: null, less: false, unit: "mg" }]);
  assert.deepEqual(logic.normalize(null).items, []);
});
