(function (root) {
  "use strict";

  // A supplement card is a private product card with category "supplement": what one serving contains.
  const node = typeof require === "function";
  const data = root.MeloraFitSupplementData || (node ? require("./supplements-data.js") : null);
  const nutrition = root.MeloraFitNutrition || (node ? require("./nutrition-validate.js") : null);

  const TYPES = ["protein", "creatine", "amino", "electrolyte", "vitamins", "omega3", "other"];
  const UNITS = ["g", "mg", "µg", "IU"];
  const FORMS = ["capsule", "tablet", "scoop", "g", "ml"];
  const PIECES = ["capsule", "tablet", "scoop"]; // A serving of several of these also has a value per piece.
  const MILLIGRAMS = { g: 1000, mg: 1, "µg": 0.001 }; // IU depend on the substance and are never converted.
  const MAX_ITEMS = 40;

  const fold = text => String(text ?? "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  const textOf = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
  const amountOf = value => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
  const round = value => Math.round(value * 10000) / 10000;

  const escape = text => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const PATTERNS = data.ALL.flatMap(item => item.aliases.map(alias => {
    const stem = alias.endsWith("*");
    const word = fold(stem ? alias.slice(0, -1) : alias);
    return { id: item.id, length: word.length, pattern: new RegExp("(?<![\\p{L}\\p{N}])" + escape(word) + (stem ? "" : "(?![\\p{L}\\p{N}])"), "u") };
  }));

  // The longest alias wins: "EPA/DHA" is not just "EPA".
  function substance(name) {
    const text = fold(name);
    let best = null;
    for (const entry of PATTERNS) if (entry.length > (best?.length || 0) && entry.pattern.test(text)) best = entry;
    return best ? data.get(best.id) : null;
  }

  const keyOf = name => substance(name)?.id || fold(name);

  // A stored card may come from another device or an older version: read only what is well formed.
  function normalize(record) {
    const items = (Array.isArray(record?.items) ? record.items : []).slice(0, MAX_ITEMS)
      .map(item => ({ name: textOf(item?.name, 60), amount: amountOf(item?.amount), less: item?.less === true, unit: UNITS.includes(item?.unit) ? item.unit : "mg" }))
      .filter(item => item.name);
    return {
      id: textOf(record?.id, 80), name: textOf(record?.name, 80), brand: textOf(record?.brand, 60), gtin: textOf(record?.gtin, 14),
      type: TYPES.includes(record?.type) ? record.type : "other",
      count: amountOf(record?.count) || null, form: FORMS.includes(record?.form) ? record.form : "capsule",
      items, ingredients: textOf(record?.ingredients, 2000), warnings: textOf(record?.warnings, 1000),
      confirmedAt: textOf(record?.confirmedAt, 30)
    };
  }

  // What was typed into the form becomes a card. `errors` name the field and, for a row, its number from 1.
  function read(form) {
    const errors = [];
    const name = String(form.name ?? "").trim();
    if (!name || name.length > 80) errors.push({ field: "name" });
    const count = nutrition.parseNumber(form.count);
    if (count.error || count.less || (count.value !== null && !(count.value > 0 && count.value <= 5000))) errors.push({ field: "count" });
    const items = [];
    (form.rows || []).forEach((row, index) => {
      const label = String(row.name ?? "").trim();
      const typed = String(row.amount ?? "").trim();
      if (!label && !typed) return;
      const amount = nutrition.parseNumber(typed);
      if (!label || amount.error || amount.value > 1e6) errors.push({ field: "row", row: index + 1 });
      else items.push({ name: label.slice(0, 60), amount: amount.value, less: amount.less === true, unit: UNITS.includes(row.unit) ? row.unit : "mg" });
    });
    const card = {
      name, brand: String(form.brand ?? "").trim().slice(0, 60), gtin: textOf(form.gtin, 14),
      type: TYPES.includes(form.type) ? form.type : "other",
      count: count.value ?? null, form: FORMS.includes(form.form) ? form.form : "capsule",
      items: items.slice(0, MAX_ITEMS), ingredients: textOf(form.ingredients, 2000).trim(), warnings: textOf(form.warnings, 1000).trim()
    };
    return { card, errors };
  }

  // The amount in one capsule, tablet or scoop, when a serving holds several.
  const perPiece = (card, item) =>
    PIECES.includes(card.form) && card.count > 1 && item.amount !== null ? Number((item.amount / card.count).toPrecision(4)) : null;

  // By name, brand, ingredient list or any substance of the composition, in either language.
  function matches(card, query) {
    const wanted = fold(query);
    if (!wanted) return true;
    const known = substance(query)?.id;
    if ([card.name, card.brand, card.ingredients].some(text => fold(text).includes(wanted))) return true;
    return card.items.some(item => {
      const found = substance(item.name);
      return fold(item.name).includes(wanted) || (found && (found.id === known || fold(found.ru).includes(wanted) || fold(found.de).includes(wanted)));
    });
  }

  // Substances that at least two cards state an amount of.
  function comparable(cards) {
    const seen = new Map();
    for (const card of cards) {
      for (const item of card.items) {
        if (item.amount === null) continue;
        const key = keyOf(item.name);
        if (!seen.has(key)) seen.set(key, { key, name: item.name, cards: new Set() });
        seen.get(key).cards.add(card.id);
      }
    }
    return [...seen.values()].filter(entry => entry.cards.size > 1).map(({ key, name }) => ({ key, name }));
  }

  // Masses are brought to one unit; international units stay apart.
  function compare(cards, key) {
    const rows = cards.flatMap(card => card.items.filter(item => item.amount !== null && keyOf(item.name) === key).map(item => ({ card, item })));
    const mass = rows.filter(row => MILLIGRAMS[row.item.unit]);
    const largest = Math.max(0, ...mass.map(row => row.item.amount * MILLIGRAMS[row.item.unit]));
    const unit = largest >= 1000 ? "g" : largest > 0 && largest < 1 ? "µg" : "mg";
    return {
      mass: mass.map(row => ({ ...row, unit, amount: round(row.item.amount * MILLIGRAMS[row.item.unit] / MILLIGRAMS[unit]) })),
      iu: rows.filter(row => row.item.unit === "IU").map(row => ({ ...row, unit: "IU", amount: row.item.amount }))
    };
  }

  const api = { TYPES, UNITS, FORMS, PIECES, MAX_ITEMS, substance, keyOf, normalize, read, perPiece, matches, comparable, compare };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitSupplements = api;
})(globalThis);
