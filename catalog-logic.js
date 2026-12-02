(function (root) {
  "use strict";

  const sortKey = "foodlab-catalog-sort-v1";
  const sortModes = new Set(["all", "popular", "name", "calories", "protein"]);
  const metrics = { calories: "cal", protein: "p" };
  // meloralab's editorial selection of everyday products.
  const popularIds = [
    "banana", "apple", "chicken", "egg", "oats", "milk", "rice", "potato",
    "tomato", "bread", "yogurt", "quark", "salmon", "coffee", "cucumber", "oliveoil"
  ];
  const popularRanks = new Map(popularIds.map((id, rank) => [id, rank]));

  function normalizeSortMode(value) {
    return sortModes.has(value) ? value : "all";
  }

  function readSortMode(storage) {
    try {
      return normalizeSortMode(storage.getItem(sortKey));
    } catch {
      return normalizeSortMode();
    }
  }

  function saveSortMode(storage, value) {
    try {
      storage.setItem(sortKey, normalizeSortMode(value));
    } catch { /* Sorting stays available in memory when session storage is blocked. */ }
  }

  function productName(product, language) {
    return language === "de" ? product.de || product.ru || "" : product.ru || product.de || "";
  }

  const { normalize } = typeof module === "object" && module.exports
    ? require("./text-search.js") : root.MeloralabTextSearch;

  // Stable catalog records are reused on each keystroke. Keep normalized fields
  // per record, and invalidate them if any searchable value is edited in place.
  const searchFields = new WeakMap();
  function fieldsFor(product) {
    const { ru, de, descRu, descDe } = product;
    const cached = searchFields.get(product);
    if (cached && cached.ru === ru && cached.de === de &&
        cached.descRu === descRu && cached.descDe === descDe) return cached;
    const next = { ru, de, descRu, descDe,
      names: normalize([ru, de].join(" ")),
      descriptions: normalize([descRu, descDe].join(" ")) };
    searchFields.set(product, next);
    return next;
  }

  function listProducts(products, { query, category, sortMode, language, categoryLabels = {} }) {
    const words = normalize(query).split(" ").filter(Boolean);
    const mode = normalizeSortMode(sortMode);
    const matches = [];
    const categories = new Map();
    for (const product of products) {
      if (category !== "all" && product.cat !== category) continue;
      if (!words.length) {
        if (!query.trim()) matches.push({ product, score: 0 });
        continue;
      }
      const fields = fieldsFor(product);
      if (!categories.has(product.cat)) categories.set(product.cat, normalize(categoryLabels[product.cat]));
      const categoryText = categories.get(product.cat);
      let score = 0;
      let matched = true;
      for (const word of words) {
        if (fields.names.includes(word)) continue;
        if (categoryText.includes(word)) score = Math.max(score, 1);
        else if (fields.descriptions.includes(word)) score = 2;
        else { matched = false; break; }
      }
      if (matched) matches.push({ product, score });
    }
    if (mode === "all" && words.length) matches.sort((a, b) => a.score - b.score);
    const filtered = matches.map(match => match.product);
    if (mode === "all") return filtered;
    if (mode === "popular") {
      const rank = product => popularRanks.get(product.id) ?? popularRanks.size;
      return filtered.sort((left, right) => rank(left) - rank(right));
    }
    const collator = new Intl.Collator(language, { sensitivity: "base", numeric: true });
    const metric = metrics[mode];
    return filtered.sort((left, right) => {
      if (metric) {
        const leftValue = left[metric];
        const rightValue = right[metric];
        const leftKnown = Number.isFinite(leftValue);
        const rightKnown = Number.isFinite(rightValue);
        if (leftKnown !== rightKnown) return leftKnown ? -1 : 1;
        if (leftKnown && leftValue !== rightValue) return rightValue - leftValue;
      }
      return collator.compare(productName(left, language), productName(right, language));
    });
  }

  const api = { listProducts, normalizeSortMode, readSortMode, saveSortMode };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabCatalogLogic = api;
})(globalThis);
