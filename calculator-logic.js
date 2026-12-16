(function (root) {
  "use strict";

  const meals = ["breakfast", "lunch", "dinner", "snack"];
  const resultLimit = 6;

  const { normalize, matches: has, near } = typeof module === "object" && module.exports
    ? require("./text-search.js") : root.MeloralabTextSearch;

  function matchScore(name, query, words) {
    if (name === query) return 4;
    if (name.startsWith(query)) return 3;
    if (words.every(word => name.split(" ").some(part => part.startsWith(word)))) return 2;
    if (words.every(word => name.includes(word))) return 1;
    return 0;
  }

  function searchProducts(products, text, language) {
    const query = normalize(text);
    if (!query) return String(text ?? "").trim() ? [] : products.slice(0, resultLimit);
    const words = query.split(" ");
    const otherLanguage = language === "de" ? "ru" : "de";
    const exact = products.map(product => ({
      product,
      score: Math.max(
        matchScore(normalize(product[language]), query, words) * 2,
        matchScore(normalize(product[otherLanguage]), query, words) * 2 - 1
      )
    })).filter(match => match.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, resultLimit).map(match => match.product);
    if (exact.length) return exact;
    return products.filter(product => {
      const name = normalize([product.ru, product.de].join(" "));
      return words.every(word => has(name, word) || near(name, word));
    }).slice(0, resultLimit);
  }

  function massValue(value) {
    const input = String(value ?? "").trim().replace(",", ".");
    if (!/^\d+(?:\.\d+)?$/.test(input)) return null;
    const grams = Number(input);
    return grams > 0 && grams <= 5000 ? grams : null;
  }

  function validDiaryDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  function validatePortion({ product, query, mass, day, meal }) {
    const grams = massValue(mass);
    const errors = {};
    if (!product || query.trim()) errors.food = "calculatorChooseProduct";
    if (grams === null) errors.mass = "calculatorMassError";
    if (!validDiaryDate(day)) errors.day = "dateError";
    if (!meals.includes(meal)) errors.meal = "mealRequired";
    return { grams, errors };
  }

  function readContext(storage, scope, fallbackDay) {
    try {
      const saved = JSON.parse(storage.getItem("foodlab-portion-context-v1:" + (scope || "guest")));
      return { day: validDiaryDate(saved?.day) ? saved.day : fallbackDay, meal: meals.includes(saved?.meal) ? saved.meal : "" };
    } catch { return { day: fallbackDay, meal: "" }; }
  }

  function saveContext(storage, scope, day, meal) {
    try { storage.setItem("foodlab-portion-context-v1:" + (scope || "guest"), JSON.stringify({day,meal})); }
    catch { /* Form values are still available until the page closes. */ }
  }

  function calculatePortion(per100, grams) {
    function metric(name, precision) {
      const value = per100[name];
      if (!Number.isFinite(value)) return null;
      const multiplier = 10 ** precision;
      return Math.round(value * grams * multiplier / 100) / multiplier;
    }

    return { grams, kcal: metric("kcal", 0), p: metric("p", 1), fat: metric("fat", 1), carb: metric("carb", 1) };
  }

  const api = { searchProducts, massValue, validDiaryDate, validatePortion, calculatePortion, readContext, saveContext };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabCalculatorLogic = api;
})(globalThis);
