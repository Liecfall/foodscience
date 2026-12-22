(function (root) {
  "use strict";

  // Rules from docs/fit/ARCHITECTURE-ADDENDUM.md §4. A value is a number or null ("not stated"), never a guessed zero.
  const FIELDS = ["kcal", "kj", "fat", "satFat", "carb", "sugar", "fiber", "protein", "salt", "sodium"];
  const GRAMS = FIELDS.slice(2);
  const BASES = ["100g", "100ml", "serving"];
  const KJ_PER_KCAL = 4.184;
  const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;

  // "12,5", "1.234,5" (the last separator is the decimal one), "<0,5". Empty is null, not zero.
  function parseNumber(text) {
    let value = String(text ?? "").replace(/\s/g, "");
    if (!value) return { value: null };
    const less = value.startsWith("<");
    if (less) value = value.slice(1);
    const cut = Math.max(value.lastIndexOf(","), value.lastIndexOf("."));
    if (cut >= 0) value = value.slice(0, cut).replace(/[.,]/g, "") + "." + value.slice(cut + 1);
    if (!/^\d+(\.\d+)?$/.test(value) || !Number.isFinite(Number(value))) return { error: true };
    return less ? { value: Number(value), less: true } : { value: Number(value) };
  }

  // Fills what follows from another stated value and says which fields were calculated.
  function derive(values) {
    const next = { ...values };
    const calculated = [];
    if (next.kcal == null && next.kj != null) {
      next.kcal = round(next.kj / KJ_PER_KCAL, 0);
      calculated.push("kcal");
    }
    if (next.salt == null && next.sodium != null) {
      next.salt = round(next.sodium * 2.5, 2);
      calculated.push("salt");
    }
    return { values: next, calculated };
  }

  // Returns [{field, level: "error" | "warning", code}]. An error blocks saving; a warning needs a confirmation.
  function check(card) {
    const issues = [];
    const add = (field, level, code) => issues.push({ field, level, code });
    const name = String(card.name ?? "").trim();
    if (!name || name.length > 80) add("name", "error", "name");
    if (!BASES.includes(card.basis)) add("basis", "error", "basis");
    if (card.servingSize != null && !(card.servingSize > 0 && card.servingSize <= 5000)) add("servingSize", "error", "serving");

    for (const field of FIELDS) {
      const value = card.values[field];
      if (value == null) continue;
      if (!Number.isFinite(value) || value < 0) add(field, "error", "number");
      else if (card.less?.[field]) add(field, "warning", "less");
    }

    // Ranges are per 100 g or ml. A serving without a mass cannot be judged against them.
    const factor = card.basis === "serving" ? (card.servingSize > 0 ? 100 / card.servingSize : null) : 1;
    const per = field => card.values[field] == null || factor === null ? null : card.values[field] * factor;
    for (const field of GRAMS) if (per(field) > 100) add(field, "error", "over100");
    if (per("kcal") > 900) add("kcal", "error", "kcalHigh");

    const { kcal, kj, fat, satFat, carb, sugar, fiber, protein, salt, sodium } = card.values;
    if (sugar != null && carb != null && sugar > carb) add("sugar", "error", "sugarOverCarb");
    if (satFat != null && fat != null && satFat > fat) add("satFat", "error", "satOverFat");
    // Fibre is not part of "carbohydrate" on EU labels, so it counts on its own in the sum.
    const sum = ["fat", "protein", "carb", "fiber", "salt"].reduce((total, field) => total + (per(field) ?? 0), 0);
    if (sum > 102 && !issues.some(issue => issue.code === "over100")) add("sum", "error", "sumOver");

    if (kcal != null && fat != null && carb != null && protein != null) {
      const estimate = 4 * protein + 4 * carb + 9 * fat + 2 * (fiber ?? 0);
      const scale = factor ?? 1;
      if (Math.abs(estimate - kcal) * scale > Math.max(30, 0.2 * kcal * scale)) add("kcal", "warning", "energyMismatch");
    }
    if (kcal != null && kj != null && Math.abs(kj - KJ_PER_KCAL * kcal) > 0.05 * KJ_PER_KCAL * kcal) add("kj", "warning", "kjMismatch");
    if (salt != null && sodium != null && Math.abs(salt - 2.5 * sodium) > Math.max(0.25 * sodium, 0.01)) add("salt", "warning", "saltMismatch");
    return issues;
  }

  const api = { FIELDS, BASES, parseNumber, derive, check };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitNutrition = api;
})(globalThis);
