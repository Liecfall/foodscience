(function (root) {
  "use strict";

  // The 100 g raster: 100 cells, one cell = one gram of food.
  // Idea from the MELORA 100 g experiment; here it only uses values this catalogue really has:
  // protein, fat and carbohydrate for every product, water for the products with a full profile.
  const PARTS = ["protein", "fat", "carb", "water", "rest"];

  const num = value => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null);

  // Grams of every part per 100 g, or null when a macronutrient is unknown (nothing is invented).
  // "rest" is what the catalogue does not split: fibre, minerals, and water where water is unknown.
  // "source" are the catalogue grams (for every number shown); "grams" fill the 100 cells.
  function composition(food, nutrients) {
    const protein = num(food?.p), fat = num(food?.fat), carb = num(food?.carb);
    if (protein === null || fat === null || carb === null) return null;
    const water = num(nutrients?.groups?.other?.water?.value);
    const total = protein + fat + carb + (water ?? 0);
    const source = { protein, fat, carb, water: water ?? 0, rest: Math.max(0, 100 - total) };
    const grams = { ...source };
    // The catalogue values can add up to more than 100 g: scale the cells so the field stays one product.
    if (total > 100) for (const key of PARTS) grams[key] = source[key] * 100 / total;
    return { grams, source, total, waterKnown: water !== null };
  }

  // Largest-remainder rounding: always exactly 100 cells, order bottom-up by PARTS.
  function cells(grams) {
    const floors = PARTS.map(key => Math.floor(grams[key] || 0));
    let left = 100 - floors.reduce((sum, value) => sum + value, 0);
    const order = PARTS.map((key, index) => ({ index, rest: (grams[key] || 0) - floors[index] }))
      .sort((a, b) => b.rest - a.rest || a.index - b.index);
    for (let i = 0; left > 0; i = (i + 1) % order.length, left--) floors[order[i].index]++;
    const result = [];
    PARTS.forEach((key, index) => { for (let n = 0; n < floors[index]; n++) result.push(key); });
    return result.slice(0, 100);
  }

  function counts(list) {
    const result = Object.fromEntries(PARTS.map(key => [key, 0]));
    for (const part of list) result[part]++;
    return result;
  }

  // One food per day for the overview: only foods with a measured water value, so the field is complete.
  // dayNumber = whole days since 1970 (local time); the same day always gives the same food.
  function featured(foods, nutrients, dayNumber) {
    const pool = foods.filter(food => composition(food, nutrients?.[food.id])?.waterKnown);
    return pool.length ? pool[((dayNumber % pool.length) + pool.length) % pool.length] : null;
  }

  const api = { PARTS, composition, cells, counts, featured };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabRaster = api;
})(globalThis);
