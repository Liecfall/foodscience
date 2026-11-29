(function (root) {
  "use strict";

  const calculator = typeof module === "object" && module.exports
    ? require("./calculator-logic.js") : root.MeloralabCalculatorLogic;
  const storage = typeof module === "object" && module.exports
    ? require("./diary-storage.js") : root.MeloralabDiaryStorage;

  function decimal(value) {
    const text = String(value ?? "").trim();
    if (!text) return null;
    return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(",", ".")) : NaN;
  }

  function validate(fields) {
    const { day, meal } = fields;
    const values = { source: "manual", name: String(fields.name ?? "").trim(), day, meal };
    const errors = {};
    if (values.name.length < 1 || values.name.length > 80) errors.name = "manualNameError";
    values.kcal = decimal(fields.kcal);
    if (!(values.kcal > 0 && values.kcal <= 10000)) errors.kcal = "manualEnergyError";
    for (const metric of ["p", "fat", "carb"]) {
      const value = decimal(fields[metric]);
      values[metric] = value;
      if (value !== null && !(value >= 0 && value <= 1000)) errors[metric] = "manualMacroError";
    }
    const grams = String(fields.grams ?? "").trim();
    values.grams = calculator.massValue(grams);
    if (grams && values.grams === null) errors.grams = "massError";
    if (!calculator.validDiaryDate(day)) errors.day = "dateError";
    if (!storage.isMeal(meal)) errors.meal = "mealRequired";
    return { values, errors };
  }

  const api = { validate };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDiaryManual = api;
})(globalThis);
