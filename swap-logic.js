(function (root) {
  "use strict";

  // Similar foods and swaps by composition. Idea and weights from the MELORA 100 g experiment,
  // limited to what every catalogue product has: protein, fat, carbohydrate, energy per 100 g.
  const GOALS = {
    moreProtein: { key: "p", dir: 1, min: 2 },
    lessEnergy: { key: "cal", dir: -1, min: 20 },
    lessFat: { key: "fat", dir: -1, min: 1 },
    lessCarb: { key: "carb", dir: -1, min: 2 }
  };

  const num = value => (typeof value === "number" && Number.isFinite(value) ? value : null);
  const complete = food => ["p", "fat", "carb", "cal"].every(key => num(food?.[key]) !== null);

  // 0 = identical composition. Energy is divided by 8 so that kcal weigh like grams.
  function distance(a, b) {
    const x = [a.p, a.fat, a.carb, a.cal / 8], y = [b.p, b.fat, b.carb, b.cal / 8];
    return Math.sqrt(x.reduce((sum, value, index) => sum + (value - y[index]) ** 2, 0));
  }

  // The same foods in another category count as farther away.
  function similar(food, pool, count = 4) {
    if (!complete(food)) return [];
    return pool.filter(item => item.id !== food.id && complete(item))
      .map(item => ({ food: item, rank: distance(food, item) + (item.cat === food.cat ? 0 : 18) }))
      .sort((a, b) => a.rank - b.rank || String(a.food.id).localeCompare(String(b.food.id)))
      .slice(0, count).map(item => item.food);
  }

  function shelf(food) {
    const cats = new Set([food.cat]);
    if (food.cat === "meat" || food.cat === "fish") cats.add("meat").add("fish").add("legumes");
    return cats;
  }

  // Foods that improve the goal and stay as close as possible to the original.
  function swaps(food, goal, pool, count = 3) {
    const rule = GOALS[goal];
    if (!rule || !complete(food)) return [];
    const base = food[rule.key], cats = shelf(food);
    // Lower is better: similar composition, minus a bonus for the size of the improvement.
    const score = (item, delta) => distance(food, item) - 30 * Math.min(1, Math.abs(delta) / (Math.abs(base) + rule.min));
    return pool.filter(item => item.id !== food.id && cats.has(item.cat) && complete(item))
      .map(item => ({ food: item, delta: item[rule.key] - base }))
      .filter(entry => entry.delta * rule.dir >= rule.min)
      .sort((a, b) => score(a.food, a.delta) - score(b.food, b.delta) || String(a.food.id).localeCompare(String(b.food.id)))
      .slice(0, count);
  }

  const api = { GOALS, distance, similar, swaps };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabSwap = api;
})(globalThis);
