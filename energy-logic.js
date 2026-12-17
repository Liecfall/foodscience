(function (root) {
  "use strict";

  // Energy from composition with the EU conversion factors (Regulation (EU) No 1169/2011, Annex XIV).
  // Idea from the MELORA 100 g experiment (energy lab and energy sources of a food).
  const KCAL = { protein: 4, fat: 9, carb: 4, fiber: 2, alcohol: 7 };
  const KJ = { protein: 17, fat: 37, carb: 17, fiber: 8, alcohol: 29 };
  const KEYS = Object.keys(KCAL);

  const clean = value => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0);

  // grams: any of protein, fat, carb, fiber, alcohol (per 100 g). Unknown or negative values count as 0.
  function energy(grams) {
    const shares = KEYS.map(key => ({ key, grams: clean(grams?.[key]), kcal: clean(grams?.[key]) * KCAL[key] }));
    return {
      shares,
      kcal: shares.reduce((sum, item) => sum + item.kcal, 0),
      kj: KEYS.reduce((sum, key) => sum + clean(grams?.[key]) * KJ[key], 0)
    };
  }

  // Sets one component without letting the components pass 100 g together; returns the accepted value.
  function limit(grams, key, wanted) {
    const others = KEYS.filter(k => k !== key).reduce((sum, k) => sum + clean(grams[k]), 0);
    return Math.max(0, Math.min(clean(wanted), 100 - others));
  }

  // Energy sources of a catalogue food (protein, fat, carbohydrate only) against its listed energy.
  // null when a macronutrient is unknown.
  function fromFood(food) {
    if (![food?.p, food?.fat, food?.carb].every(value => typeof value === "number" && Number.isFinite(value) && value >= 0)) return null;
    const result = energy({ protein: food.p, fat: food.fat, carb: food.carb });
    const shares = result.shares.filter(item => ["protein", "fat", "carb"].includes(item.key));
    const listed = typeof food.cal === "number" && Number.isFinite(food.cal) ? food.cal : null;
    return { shares, kcal: result.kcal, listed, difference: listed === null ? null : result.kcal - listed };
  }

  const api = { KCAL, KJ, KEYS, energy, limit, fromFood };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabEnergy = api;
})(globalThis);
