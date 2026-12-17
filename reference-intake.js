(function (root) {
  "use strict";

  // Share of the EU reference intake (Regulation (EU) No 1169/2011, Annex XIII) that 100 g of a food covers.
  // Idea from the MELORA 100 g experiment. These are labelling references for an average adult, not personal needs.
  // Keys are the nutrient keys of food-nutrients.js; amounts are in the unit given.
  const RI = {
    vitaminA: [800, "µg"], vitaminD: [5, "µg"], vitaminE: [12, "mg"], vitaminK: [75, "µg"], vitaminK1: [75, "µg"], vitaminC: [80, "mg"],
    thiamin: [1.1, "mg"], riboflavin: [1.4, "mg"], niacin: [16, "mg"], pantothenicAcid: [6, "mg"], vitaminB6: [1.4, "mg"],
    folate: [200, "µg"], folateDFE: [200, "µg"], vitaminB12: [2.5, "µg"],
    potassium: [2000, "mg"], calcium: [800, "mg"], phosphorus: [700, "mg"], magnesium: [375, "mg"], iron: [14, "mg"],
    zinc: [10, "mg"], copper: [1, "mg"], manganese: [2, "mg"], selenium: [55, "µg"]
  };
  const TO_MG = { g: 1000, mg: 1, "µg": 0.001, "μg": 0.001 };

  // Percent of the reference intake, or null when there is no reference or the value/unit is unusable.
  function percent(key, value, unit) {
    const ref = Object.prototype.hasOwnProperty.call(RI, key) ? RI[key] : null;
    const amount = Number(value);
    if (!ref || !Number.isFinite(amount) || amount < 0 || !(unit in TO_MG) || !(ref[1] in TO_MG)) return null;
    return (amount * TO_MG[unit]) / (ref[0] * TO_MG[ref[1]]) * 100;
  }

  // Display text: "<1" for traces, whole percent otherwise (one decimal below 10 would suggest false precision).
  function label(pct, locale) {
    if (pct === null || pct === undefined) return "";
    if (pct > 0 && pct < 1) return "<1 %";
    return Math.round(pct).toLocaleString(locale || "de-DE") + " %";
  }

  const api = { RI, percent, label };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.MeloralabRI = api;
})(typeof window !== "undefined" ? window : globalThis);
