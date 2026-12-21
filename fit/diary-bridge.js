(function (root) {
  "use strict";

  const round = value => Math.round(value * 10) / 10;

  // What the amount means for this card: grams, millilitres, or a number of servings.
  function unitOf(card) {
    if (card.basis === "100g") return "g";
    if (card.basis === "100ml") return "ml";
    return card.servingSize ? card.servingUnit : "serving";
  }

  // Values of one portion. What the card does not state stays null.
  function portion(card, amount) {
    const per = card.basis === "serving" ? card.servingSize || 1 : 100;
    const value = field => card.values[field] == null ? null : round(card.values[field] * amount / per);
    return { kcal: value("kcal"), p: value("protein"), fat: value("fat"), carb: value("carb") };
  }

  // Fields for the diary's own manual-entry rules. Only grams go into "grams": millilitres and
  // servings are not a mass, so they are written into the name.
  function entryFields(card, amount, { day, meal, amountText }) {
    const unit = unitOf(card);
    const values = portion(card, amount);
    const text = value => value === null ? "" : String(value);
    const suffix = unit === "g" ? "" : " (" + amountText + ")";
    const name = card.brand ? card.name + " · " + card.brand : card.name;
    return {
      name: name.slice(0, 80 - suffix.length) + suffix, day, meal, grams: unit === "g" ? String(amount) : "",
      kcal: text(values.kcal), p: text(values.p), fat: text(values.fat), carb: text(values.carb), fitProductId: card.id
    };
  }

  const api = { unitOf, portion, entryFields };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitDiary = api;
})(globalThis);
