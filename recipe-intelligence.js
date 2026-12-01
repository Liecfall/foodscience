/* MELORA Recipe Intelligence — pure analysis logic (no DOM). */
(function (root) {
  "use strict";

  function foodById(id) {
    var foods = root.MELORALAB_FOODS || [];
    return foods.find(function (food) { return food[0] === id; }) || null;
  }
  function nutrientEntry(id) { return (root.MELORA_NUTRIENTS || {})[id] || null; }
  function ingredientName(ingredient) { return ingredient.name || ingredient.de || ingredient.productId || "—"; }

  function analyze(recipe, nutrition) {
    var ingredients = recipe.ingredients || [];
    var totalGrams = nutrition && nutrition.totalGrams ? nutrition.totalGrams : ingredients.reduce(function (sum, item) { return sum + (item.grams || 0); }, 0);
    var portionGrams = nutrition && nutrition.portionGrams ? nutrition.portionGrams : totalGrams;
    var portions = recipe.portionMode === "count" && recipe.portions ? recipe.portions : (portionGrams ? totalGrams / portionGrams : null);
    var shares = ingredients.map(function (ingredient) {
      return { name: ingredientName(ingredient), grams: ingredient.grams, percent: totalGrams ? ingredient.grams / totalGrams * 100 : null };
    });
    var groups = { vitamins: [], minerals: [], aminoAcids: [], fattyAcids: [], other: [] };
    var keys = [];
    Object.keys(nutrientEntryMap()).forEach(function (id) {
      var entry = nutrientEntry(id);
      if (!entry) return;
      Object.keys(entry.groups || {}).forEach(function (group) {
        Object.keys(entry.groups[group]).forEach(function (key) {
          if (!keys.some(function (item) { return item.key === key; })) keys.push({ key: key, unit: entry.groups[group][key].unit });
        });
      });
    });
    var nutrients = keys.map(function (item) {
      var known = 0, unknown = 0, knownSum = 0, sources = {};
      var missingNames = [];
      ingredients.forEach(function (ingredient) {
        var entry = nutrientEntry(ingredient.productId);
        var value = entry && entry.groups && findValue(entry, item.key);
        if (value) {
          known++;
          knownSum += value.value * ingredient.grams / 100;
          sources[entry.source.provider + " " + (entry.source.version || "")] = true;
        } else {
          unknown++;
          missingNames.push(ingredientName(ingredient));
        }
      });
      return {
        key: item.key, unit: item.unit, known: known, unknown: unknown,
        complete: unknown === 0 && known > 0,
        knownSum: knownSum,
        per100: totalGrams ? knownSum / totalGrams * 100 : null,
        perPortion: totalGrams ? knownSum * portionGrams / totalGrams : null,
        perRecipe: knownSum,
        sources: Object.keys(sources),
        missing: missingNames
      };
    });
    nutrients.forEach(function (item) {
      var entry = null;
      for (var id in nutrientEntryMap()) {
        var candidate = nutrientEntry(id);
        if (!candidate) continue;
        for (var group in candidate.groups) if (candidate.groups[group][item.key]) entry = group;
      }
      item.groupKey = entry;
      if (entry && groups[entry]) groups[entry].push(item.key);
    });
    return {
      totalGrams: totalGrams,
      cookedMass: recipe.cookedMass != null ? recipe.cookedMass : totalGrams,
      portions: portions,
      portionGrams: portionGrams,
      shares: shares,
      macros: nutrition ? { per100: nutrition.per100, perPortion: nutrition.perPortion } : null,
      nutrients: nutrients,
      groups: groups
    };
  }

  function nutrientEntryMap() { return root.MELORA_NUTRIENTS || {}; }
  function findValue(entry, key) {
    for (var group in entry.groups || {}) if (entry.groups[group][key]) return entry.groups[group][key];
    return null;
  }

  function scale(recipe, analysis, mode, value) {
    var factors = {
      factor: value,
      mass: analysis.totalGrams ? value / analysis.totalGrams : null,
      portions: analysis.portions ? value / analysis.portions : null
    };
    var factor = factors[mode === "mass" ? "mass" : mode === "portions" ? "portions" : "factor"];
    if (!Number.isFinite(factor) || factor <= 0) throw new RangeError("invalid scale factor");
    return {
      ru: recipe.ru + " (масштаб)",
      de: (recipe.de || recipe.ru) + " (Skalierung)",
      ingredients: (recipe.ingredients || []).map(function (ingredient) {
        return Object.assign({}, ingredient, { grams: ingredient.grams * factor });
      }),
      cookedMass: recipe.cookedMass != null ? recipe.cookedMass * factor : null,
      portionMode: recipe.portionMode,
      portions: recipe.portions,
      portionMass: recipe.portionMass,
      factor: factor
    };
  }

  function compare(first, second) {
    var rows = [];
    if (first.macros && second.macros) {
      [["kcal", "kcal"], ["p", "g"], ["fat", "g"], ["carb", "g"], ["fiber", "g"]].forEach(function (item) {
        var a = first.macros.per100[item[0]];
        var b = second.macros.per100[item[0]];
        rows.push({ key: item[0], unit: item[1], first: a == null ? null : a, second: b == null ? null : b, complete: a != null && b != null });
      });
    }
    first.nutrients.forEach(function (item) {
      var other = second.nutrients.find(function (candidate) { return candidate.key === item.key; });
      if (!other) return;
      rows.push({ key: item.key, unit: item.unit, first: item.complete ? item.per100 : null, second: other.complete ? other.per100 : null, partialFirst: item.complete ? null : item.per100, partialSecond: other.complete ? null : other.per100, complete: item.complete && other.complete, knownFirst: item.known, unknownFirst: item.unknown, knownSecond: other.known, unknownSecond: other.unknown });
    });
    return rows;
  }

  root.MeloraRecipeIntelligence = { analyze: analyze, scale: scale, compare: compare, foodById: foodById, ingredientName: ingredientName };
})(typeof window !== "undefined" ? window : globalThis);
