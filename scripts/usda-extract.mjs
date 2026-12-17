/* Shared USDA SR Legacy nutrient extraction (per 100 g). Used by import-usda.mjs and add-usda-foods.mjs. */
export const NUTRIENTS = {
  "320": ["vitaminA", "µg"], "323": ["vitaminE", "mg"], "328": ["vitaminD", "µg"], "430": ["vitaminK1", "µg"],
  "401": ["vitaminC", "mg"], "404": ["thiamin", "mg"], "405": ["riboflavin", "mg"], "406": ["niacin", "mg"],
  "410": ["pantothenicAcid", "mg"], "415": ["vitaminB6", "mg"], "418": ["vitaminB12", "µg"], "417": ["folate", "µg"], "435": ["folateDFE", "µg"],
  "421": ["choline", "mg"],
  "301": ["calcium", "mg"], "303": ["iron", "mg"], "304": ["magnesium", "mg"], "305": ["phosphorus", "mg"],
  "306": ["potassium", "mg"], "307": ["sodium", "mg"], "309": ["zinc", "mg"], "312": ["copper", "mg"],
  "315": ["manganese", "mg"], "317": ["selenium", "µg"],
  "501": ["tryptophan", "g"], "502": ["threonine", "g"], "503": ["isoleucine", "g"], "504": ["leucine", "g"],
  "505": ["lysine", "g"], "506": ["methionine", "g"], "507": ["cystine", "g"], "508": ["phenylalanine", "g"],
  "509": ["tyrosine", "g"], "510": ["valine", "g"], "511": ["arginine", "g"], "512": ["histidine", "g"],
  "513": ["alanine", "g"], "514": ["asparticAcid", "g"], "515": ["glutamicAcid", "g"], "516": ["glycine", "g"],
  "517": ["proline", "g"], "518": ["serine", "g"],
  "606": ["saturatedFat", "g"], "645": ["monounsaturatedFat", "g"], "646": ["polyunsaturatedFat", "g"],
  "601": ["cholesterol", "mg"], "605": ["transFat", "g"], "851": ["omega3ALA", "g"], "629": ["omega3EPA", "g"],
  "621": ["omega3DHA", "g"],
  "291": ["fiber", "g"], "269": ["sugars", "g"], "255": ["water", "g"]
};

const GROUPS = {
  vitamins: ["vitaminA", "vitaminC", "vitaminD", "vitaminE", "vitaminK1", "thiamin", "riboflavin", "niacin", "pantothenicAcid", "vitaminB6", "vitaminB12", "folate", "folateDFE", "choline"],
  minerals: ["calcium", "iron", "magnesium", "phosphorus", "potassium", "sodium", "zinc", "copper", "manganese", "selenium"],
  aminoAcids: ["tryptophan", "threonine", "isoleucine", "leucine", "lysine", "methionine", "cystine", "phenylalanine", "tyrosine", "valine", "arginine", "histidine", "alanine", "asparticAcid", "glutamicAcid", "glycine", "proline", "serine"],
  fattyAcids: ["saturatedFat", "monounsaturatedFat", "polyunsaturatedFat", "transFat", "omega3ALA", "omega3EPA", "omega3DHA", "cholesterol"],
  other: ["fiber", "sugars", "water"]
};

const round = value => Number(value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : value >= 1 ? 2 : 3));

export function extract(food) {
  const values = {};
  for (const entry of food.foodNutrients || []) {
    const number = String(entry.nutrient?.number ?? entry.nutrientNumber ?? "");
    const target = NUTRIENTS[number];
    if (!target) continue;
    const amount = Number(entry.amount ?? entry.value);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const [key, unit] = target;
    if (!values[key]) values[key] = { value: round(amount), unit };
  }
  const groups = {};
  for (const [group, keys] of Object.entries(GROUPS)) {
    const rows = keys.filter(key => values[key]).map(key => [key, values[key]]);
    if (rows.length) groups[group] = Object.fromEntries(rows);
  }
  return groups;
}
