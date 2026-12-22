(function (root) {
  "use strict";

  // Reads a nutrition table out of recognised text (German, Russian, English). A value that is not found
  // stays null, never zero, and every value still has to be compared with the pack on the review screen.
  const node = typeof require === "function";
  const nutrition = root.MeloraFitNutrition || (node ? require("./nutrition-validate.js") : null);

  // The order matters: "of which" rows contain the words of their parent rows.
  const ROWS = [
    ["satFat", "(?:davon\\s+)?(?:ges[aä]ttigte?(?:\\s*fetts[aä]uren)?|fetts[aä]uren)|насыщенн\\p{L}*(?:\\s+жирн\\p{L}*\\s+кислот\\p{L}*|\\s+жир\\p{L}*)?|saturate\\p{L}*(?:\\s+fat\\p{L}*)?"],
    ["sugar", "zucker(?!\\p{L})|сахар\\p{L}*|sugars?(?!\\p{L})"],
    ["fat", "fett(?!\\p{L})|жир(?:ы|а|ов)?(?!\\p{L})|fat(?!\\p{L})"],
    ["carb", "kohlen\\s*hydrate?\\p{L}*|углевод\\p{L}*|carbohydrate\\p{L}*"],
    ["fiber", "ballaststoff\\p{L}*|пищевы[ех]\\s+волок\\p{L}*|клетчатк\\p{L}*|fib(?:re|er)(?!\\p{L})"],
    ["protein", "eiwei[ßs]+(?!\\p{L})|protein(?!\\p{L})|бел(?:ки|ок|ка|ков)(?!\\p{L})"],
    ["salt", "salz(?!\\p{L})|сол[ьи](?!\\p{L})|salt(?!\\p{L})"],
    ["sodium", "natrium(?!\\p{L})|натри[йя](?!\\p{L})|sodium(?!\\p{L})"]
  ];
  const KEYWORD = new RegExp("(?<!\\p{L})(?:" + ROWS.map(([name, pattern]) => "(?<" + name + ">" + pattern + ")").join("|") + ")", "giu");
  // A number that is not a share of the daily intake, with its unit if one was read.
  const AMOUNT = /(<\s*)?(\d+(?:[.,]\d+)?)(?![\d.,])\s*(mg|мг|g|г)?(?!\s*%)/iu;
  const INGREDIENTS = /(?:zutaten|состав|ingredients)\s*[:\-–]?\s*([\s\S]*?)(?=(?:n[aä]hrwert|durchschnittlich|пищевая ценность|энергетическая ценность|nutrition)|\n\s*\n|$)/iu;

  const toNumber = text => nutrition.parseNumber(text).value;
  const energy = text => toNumber(text.replace(/[ .](?=\d{3}(?!\d))/g, ""));

  function parse(input) {
    let text = String(input ?? "").replace(/[‹«]/g, "<").replace(/\r/g, "");
    const values = {}, less = {};
    for (const name of nutrition.FIELDS) values[name] = null;

    // Ingredients are cut out first: "Speisesalz 2 %" is not the salt row.
    const list = text.match(INGREDIENTS);
    const ingredients = list ? list[1].replace(/\s+/g, " ").trim().slice(0, 2000) : "";
    if (list) text = text.slice(0, list.index) + "\n" + text.slice(list.index + list[0].length);

    const words = [...text.matchAll(KEYWORD)];
    const rows = new Map(); // The first column, normally "per 100 g", comes first.
    words.forEach((match, at) => {
      const name = Object.keys(match.groups).find(key => match.groups[key] !== undefined);
      if (rows.has(name)) return;
      const start = match.index + match[0].length;
      const found = text.slice(start, Math.min(words[at + 1]?.index ?? text.length, start + 60)).match(AMOUNT);
      if (found) rows.set(name, { less: Boolean(found[1]), digits: found[2], unit: found[3] || "" });
    });

    // Recognition likes to read the letter g as a 9 ("1,5 g" becomes "1,59"). Where other rows do show
    // their unit, such a number without one is left open instead of being taken as it stands.
    const unitsShown = [...rows.values()].some(row => row.unit);
    for (const [name, row] of rows) {
      if (unitsShown && !row.unit && /\d9$/.test(row.digits)) continue;
      const value = toNumber(row.digits);
      values[name] = /^(mg|мг)$/iu.test(row.unit) ? Math.round(value * 10) / 10000 : value;
      if (row.less) less[name] = true;
    }

    const pair = text.match(/(?:kj|кдж)\s*\/\s*(?:kcal|ккал)[^\d\n]{0,12}(\d[\d .]*?)\s*\/\s*(\d+)/iu);
    const kj = pair?.[1] ?? text.match(/(\d{1,2}[ .]\d{3}|\d+(?:[.,]\d+)?)\s*(?:kj|кдж)(?!\p{L})/iu)?.[1];
    const kcal = pair?.[2] ?? text.match(/(\d+(?:[.,]\d+)?)\s*(?:kcal|ккал)(?!\p{L})/iu)?.[1];
    if (kj) values.kj = energy(kj);
    if (kcal) values.kcal = energy(kcal);

    const per100ml = /(?<!\p{L})(?:je|pro|per|на|в)\s*100\s*(?:ml|мл)(?!\p{L})/iu.test(text);
    const perPortion = /(?<!\p{L})(?:je|pro|per|на)\s*(?:portion|порци|serving)/iu.test(text) && !/100\s*(?:g|г|ml|мл)(?!\p{L})/iu.test(text);
    const serving = text.match(/(?:portion|порци\p{L}*|serving)\s*[(=:]?\s*(?:à\s*)?(\d+(?:[.,]\d+)?)\s*(g|г|ml|мл)(?!\p{L})/iu);

    return {
      basis: per100ml ? "100ml" : perPortion ? "serving" : "100g",
      servingSize: serving ? toNumber(serving[1]) : null,
      servingUnit: serving && /^(ml|мл)$/iu.test(serving[2]) ? "ml" : "g",
      values, less, ingredients,
      count: nutrition.FIELDS.filter(name => values[name] !== null).length
    };
  }

  const api = { parse };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitLabel = api;
})(globalThis);
