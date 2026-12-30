/* MELORA Recipe Intelligence — pure analysis logic (no DOM). */
(function (root) {
  "use strict";

  function foodById(id) {
    var foods = root.MELORALAB_FOODS || [];
    return foods.find(function (food) { return food[0] === id; }) || null;
  }
  function nutrientEntry(id) { return (root.MELORA_NUTRIENTS || {})[id] || null; }
  function ingredientName(ingredient) { return ingredient.name || ingredient.de || ingredient.productId || "—"; }
  function findValue(entry, key) {
    for (var group in entry.groups || {}) if (entry.groups[group][key]) return entry.groups[group][key];
    return null;
  }
  function nutrientEntryMap() { return root.MELORA_NUTRIENTS || {}; }

  function analyze(recipe, nutrition) {
    var ingredients = (recipe && recipe.ingredients) || [];
    var inputMass = ingredients.reduce(function (sum, item) { return sum + (item.grams || 0); }, 0);
    var cookedMass = recipe && recipe.cookedMass != null ? recipe.cookedMass : null;
    var outputMass = cookedMass != null ? cookedMass : inputMass;
    var portionGrams = nutrition && nutrition.portionGrams != null ? nutrition.portionGrams : outputMass;
    var portions = recipe && recipe.portionMode === "count" && recipe.portions ? recipe.portions : (portionGrams ? outputMass / portionGrams : null);
    var shares = ingredients.map(function (ingredient) {
      return { name: ingredientName(ingredient), grams: ingredient.grams, percent: inputMass ? ingredient.grams / inputMass * 100 : null };
    });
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
      var known = 0, unknown = 0, knownSum = 0, sources = {}, missingNames = [];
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
      var status = known === 0 ? "none" : unknown > 0 ? "partial" : "complete";
      return {
        key: item.key, unit: item.unit, known: known, unknown: unknown,
        status: status,
        complete: status === "complete",
        knownSum: known === 0 ? null : knownSum,
        per100: known === 0 || !outputMass ? null : knownSum / outputMass * 100,
        perPortion: known === 0 || !outputMass ? null : knownSum * portionGrams / outputMass,
        perRecipe: known === 0 ? null : knownSum,
        sources: Object.keys(sources),
        missing: missingNames
      };
    });
    var groups = { vitamins: [], minerals: [], aminoAcids: [], fattyAcids: [], other: [] };
    nutrients.forEach(function (item) {
      for (var id in nutrientEntryMap()) {
        var candidate = nutrientEntry(id);
        if (!candidate) continue;
        for (var group in candidate.groups) {
          if (candidate.groups[group][item.key]) item.groupKey = group;
        }
      }
      if (item.groupKey) groups[item.groupKey].push(item.key);
    });
    var macros = nutrition ? {
      per100: nutrition.per100,
      perPortion: nutrition.perPortion,
      perRecipe: Object.fromEntries(Object.entries(nutrition.per100).map(function (entry) {
        return [entry[0], entry[1] == null || !outputMass ? null : entry[1] * outputMass / 100];
      }))
    } : null;
    return {
      inputMass: inputMass,
      outputMass: outputMass,
      cookedMass: cookedMass,
      totalGrams: outputMass,
      portions: portions,
      portionGrams: portionGrams,
      shares: shares,
      macros: macros,
      nutrients: nutrients,
      groups: groups,
      nutrientAnalysis: true
    };
  }

  function scale(recipe, analysis, mode, value, basis) {
    var currentPortions = analysis.portions;
    var factor;
    if (mode === "portion" || mode === "portions") {
      if (!currentPortions || currentPortions <= 0) throw new RangeError("portions unavailable");
      factor = value / currentPortions;
    } else if (mode === "mass") {
      var base = basis === "input" ? analysis.inputMass : analysis.outputMass;
      factor = base > 0 ? value / base : NaN;
    } else {
      factor = value;
    }
    if (!Number.isFinite(factor) || factor <= 0) throw new RangeError("invalid scale factor");
    var scaledCooked = recipe.cookedMass != null ? recipe.cookedMass * factor : null;
    var scaledInput = analysis.inputMass * factor;
    var scaledOutput = scaledCooked != null ? scaledCooked : scaledInput;
    var scaledPortions = mode === "portion" || mode === "portions" ? value : (recipe.portions != null ? recipe.portions : null);
    var scaledPortionMass;
    if (recipe.portionMode === "weight") {
      scaledPortionMass = recipe.portionMass != null ? recipe.portionMass : null;
      if (scaledPortionMass != null && scaledPortionMass > 0) scaledPortions = scaledOutput / scaledPortionMass;
    } else {
      scaledPortionMass = scaledPortions ? scaledOutput / scaledPortions : null;
    }
    return {
      ru: recipe.ru + " (масштаб)",
      de: (recipe.de || recipe.ru) + " (Skalierung)",
      ingredients: (recipe.ingredients || []).map(function (ingredient) {
        return Object.assign({}, ingredient, { grams: ingredient.grams * factor });
      }),
      cookedMass: scaledCooked,
      portionMode: recipe.portionMode,
      portions: scaledPortions,
      portionMass: scaledPortionMass,
      factor: factor,
      inputMass: scaledInput,
      outputMass: scaledOutput,
      scaleMode: mode,
      scaleBasis: basis || (mode === "mass" ? "output" : null)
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
      // Fibre already stands with the macros: one row, filled from whichever source is complete for both.
      var twin = rows.find(function (row) { return row.key === item.key; });
      if (twin) {
        if (!twin.complete && item.complete && other.complete) { twin.first = item.per100; twin.second = other.per100; twin.complete = true; }
        return;
      }
      rows.push({
        key: item.key, unit: item.unit,
        first: item.complete ? item.per100 : null,
        second: other.complete ? other.per100 : null,
        partialFirst: item.status === "partial" ? item.per100 : null,
        partialSecond: other.status === "partial" ? other.per100 : null,
        complete: item.complete && other.complete,
        statusFirst: item.status, statusSecond: other.status,
        knownFirst: item.known, unknownFirst: item.unknown,
        knownSecond: other.known, unknownSecond: other.unknown
      });
    });
    return rows;
  }

  root.MeloraRecipeIntelligence = { analyze: analyze, scale: scale, compare: compare, foodById: foodById, ingredientName: ingredientName };
})(typeof window !== "undefined" ? window : globalThis);
