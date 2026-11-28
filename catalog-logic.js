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

  function listProducts(products, { query, category, sortMode, language }) {
    const search = query.trim().toLocaleLowerCase(language);
    const filtered = products.filter(product =>
      (category === "all" || product.cat === category) &&
      (!search || [product.ru, product.de].some(name => (name || "").toLocaleLowerCase(language).includes(search)))
    );
    const mode = normalizeSortMode(sortMode);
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
