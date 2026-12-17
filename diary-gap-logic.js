(function (root) {
  "use strict";

  // "What is missing today": protein against the EU reference intake (50 g, Reg. (EU) 1169/2011),
  // and foods whose portion closes the gap inside the remaining calorie goal.
  // Idea from the MELORA 100 g experiment (Lückenschließer), reduced to what the diary knows:
  // it only stores energy, protein, fat and carbohydrate.
  const PROTEIN_REFERENCE = 50;
  const SKIP_CATEGORIES = new Set(["oils", "drinks", "snacks"]);
  const MIN_PORTION = 30, MAX_PORTION = 100;

  // totals: {kcal:{value,partial}, p:{value,partial}} as weekLogic.totals returns. null when unknown.
  // target: the person's own protein target in g (from the diary calculator) or nothing for the EU reference.
  function gap(totals, goal, target) {
    const eaten = totals?.p;
    if (!eaten || eaten.partial || !Number.isFinite(eaten.value)) return null;
    const kcal = totals.kcal;
    const kcalKnown = goal && kcal && !kcal.partial && Number.isFinite(kcal.value);
    const personal = Number.isFinite(target) && target > 0;
    const aim = personal ? target : PROTEIN_REFERENCE;
    return {
      eaten: eaten.value,
      target: aim,
      personal,
      left: Math.max(0, aim - eaten.value),
      kcalLeft: kcalKnown ? Math.max(0, goal - kcal.value) : null
    };
  }

  function suggest(foods, open, count = 3) {
    if (!open || open.left <= 0 || open.kcalLeft === 0) return [];
    return foods
      .filter(food => !SKIP_CATEGORIES.has(food.cat) && food.p > 0 && food.cal > 0)
      .map(food => {
        const fit = open.kcalLeft === null ? MAX_PORTION : Math.floor(Math.min(MAX_PORTION, open.kcalLeft / food.cal * 100) / 5) * 5;
        const protein = food.p * fit / 100;
        return { food, grams: fit, protein, kcal: food.cal * fit / 100, closes: Math.min(open.left, protein) };
      })
      .filter(item => item.grams >= MIN_PORTION)
      .sort((a, b) => Math.round(b.closes) - Math.round(a.closes) || a.kcal / a.closes - b.kcal / b.closes || String(a.food.id).localeCompare(String(b.food.id)))
      .slice(0, count);
  }

  const api = { PROTEIN_REFERENCE, gap, suggest };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDiaryGapLogic = api;
})(globalThis);
