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

  const { normalize, matches: has, near } = typeof module === "object" && module.exports
    ? require("./text-search.js") : root.MeloralabTextSearch;

  // Per 100 g. minProtein: grams, 0 means off. maxFat / maxCarb: grams, null means off.
  // A product without a known value is hidden while its filter is on.
  function matchesMacros(product, macros) {
    if (!macros) return true;
    const { minProtein = 0, maxFat = null, maxCarb = null } = macros;
    if (minProtein > 0 && !(Number.isFinite(product.p) && product.p >= minProtein)) return false;
    if (maxFat !== null && !(Number.isFinite(product.fat) && product.fat <= maxFat)) return false;
    if (maxCarb !== null && !(Number.isFinite(product.carb) && product.carb <= maxCarb)) return false;
    return true;
  }

  function listProducts(products, { query, category, sortMode, language, categoryLabels = {}, macros = null }) {
    const words = normalize(query).split(" ").filter(Boolean);
    const mode = normalizeSortMode(sortMode);
    const matches = [];
    for (const product of products) {
      if (category !== "all" && product.cat !== category) continue;
      if (!matchesMacros(product, macros)) continue;
      if (!words.length) {
        if (!query.trim()) matches.push({ product, score: 0 });
        continue;
      }
      const fields = [
        normalize([product.ru, product.de].join(" ")),
        normalize(categoryLabels[product.cat]),
        normalize([product.descRu, product.descDe].join(" "))
      ];
      const ranks = words.map(word => fields.findIndex(field => has(field, word)));
      if (!ranks.includes(-1)) matches.push({ product, score: Math.max(...ranks) });
    }
    // Only when nothing matches exactly, so correct queries stay precise.
    if (words.length && !matches.length) for (const product of products) {
      if (category !== "all" && product.cat !== category) continue;
      if (!matchesMacros(product, macros)) continue;
      const name = normalize([product.ru, product.de].join(" "));
      if (words.every(word => has(name, word) || near(name, word))) matches.push({ product, score: 0 });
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

  const api = { listProducts, matchesMacros, normalizeSortMode, readSortMode, saveSortMode };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabCatalogLogic = api;
})(globalThis);
