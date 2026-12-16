(function (root) {
  "use strict";

  const storageKey = "foodlab-dishes-v1";
  const metricKeys = ["kcal", "fat", "saturated", "carb", "sugars", "p", "fiber", "salt"];
  const requiredMetrics = ["kcal", "fat", "carb", "p"];
  const maxIngredients = 100;
  const gramsPattern = /^\d+(?:[.,]\d+)?$/;
  const recipeId = /^dish:[a-z0-9-]+$/;
  const text = value => typeof value === "string" ? value.trim() : "";
  const blank = value => value == null || (typeof value === "string" && !value.trim());
  const validName = value => value.length >= 1 && value.length <= 80;

  function decimal(input, minimum, maximum) {
    if (typeof input !== "number" && (typeof input !== "string" || !gramsPattern.test(input.trim()))) return null;
    const value = typeof input === "number" ? input : Number(input.trim().replace(",", "."));
    return Number.isFinite(value) && value >= minimum && value <= maximum ? value : null;
  }

  function catalogIngredient(product) {
    return {
      productId: String(product.id), name: product.ru, de: product.de,
      per100: { kcal: product.cal, fat: product.fat, carb: product.carb, p: product.p }
    };
  }

  function validateIngredient(input, errors) {
    if (!input || typeof input !== "object") {
      errors.name = "ingredientError";
      return null;
    }
    const productId = text(input.productId);
    const name = text(input.name), de = text(input.de);
    if (!validName(name) || de.length > 80) errors.name = productId ? "ingredientError" : "nameError";
    const grams = decimal(input.grams, 0.01, 100000);
    if (grams === null) errors.grams = "massError";
    const per100 = {};
    for (const key of metricKeys) {
      const raw = input.per100?.[key];
      const value = decimal(raw, 0, key === "kcal" ? 1000 : 100);
      if (value === null && ((!productId && requiredMetrics.includes(key)) || !blank(raw))) {
        errors[key] = key === "kcal" ? "energyError" : "nutrientError";
      }
      per100[key] = value;
    }
    return { productId: productId || null, name, de, grams, per100 };
  }

  function buildRecipe(draft) {
    const fieldErrors = {};
    const de = text(draft.de);
    // ru stays the stored required name (schema, sync, export): a German-only name fills both.
    const ru = text(draft.ru) || de;
    if (!validName(ru)) fieldErrors.ru = "nameError";
    if (de.length > 80) fieldErrors.de = "nameError";
    const ingredients = Array.isArray(draft.ingredients) ? draft.ingredients : [];
    if (!ingredients.length || ingredients.length > maxIngredients) fieldErrors.list = "ingredientRequired";
    const ingredientErrors = [];
    const cleanIngredients = ingredients.slice(0, maxIngredients).map((ingredient, index) => {
      const errors = {};
      ingredientErrors[index] = errors;
      return validateIngredient(ingredient, errors);
    });

    const cookedMass = blank(draft.cookedMass) ? null : decimal(draft.cookedMass, 0.01, 100000);
    if (cookedMass === null && !blank(draft.cookedMass)) fieldErrors.cookedMass = "massError";
    const totalGrams = cookedMass ?? cleanIngredients.reduce((sum, ingredient) => sum + (ingredient?.grams || 0), 0);
    const portionMode = draft.portionMode === "weight" ? "weight" : "count";
    let portions = null, portionMass = null;
    if (portionMode === "weight") {
      portionMass = decimal(draft.portionMass, 0.001, Math.min(5000, totalGrams));
      if (portionMass === null) fieldErrors.portionMass = "portionError";
    } else {
      portions = decimal(draft.portions, 1, 1000);
      if (!Number.isInteger(portions)) fieldErrors.portions = "countError";
      else if (totalGrams / portions < 0.001 || totalGrams / portions > 5000) fieldErrors.portions = "countRangeError";
    }
    const errors = { ...fieldErrors, ingredients: ingredientErrors };
    if (Object.keys(fieldErrors).length || ingredientErrors.some(fields => Object.keys(fields).length)) {
      return { errors, recipe: null, nutrition: null };
    }

    const portionGrams = portionMass ?? totalGrams / portions;
    const per100 = {}, perPortion = {}, missing = {};
    for (const key of metricKeys) {
      missing[key] = cleanIngredients.filter(ingredient => ingredient.per100[key] === null)
        .map(({ name, de: alternate }) => ({ name, de: alternate }));
      const total = missing[key].length ? null : cleanIngredients.reduce(
        (sum, ingredient) => sum + ingredient.per100[key] * ingredient.grams / 100, 0
      );
      per100[key] = total === null ? null : total / totalGrams * 100;
      perPortion[key] = total === null ? null : total * portionGrams / totalGrams;
    }
    return {
      errors,
      recipe: { ru, de, ingredients: cleanIngredients, cookedMass, portionMode, portions, portionMass },
      nutrition: { totalGrams, portionGrams, per100, perPortion, missing }
    };
  }

  function asCalculatorProduct(dish) {
    const { nutrition } = buildRecipe(dish);
    if (!nutrition) return null;
    const { kcal, p, fat, carb } = nutrition.per100;
    return { id: dish.id, ru: dish.ru, de: dish.de || dish.ru, cal: kcal, p, fat, carb,
      dishPer100: { kcal, p, fat, carb }, portionGrams: nutrition.portionGrams };
  }

  function parseSnapshot(raw) {
    if (raw === null) return { version: 1, items: [], undo: null };
    const snapshot = JSON.parse(raw);
    if (snapshot?.version !== 1 || !Array.isArray(snapshot.items)) throw new Error("Invalid dishes snapshot");
    const ids = new Set();
    function normalize(input) {
      if (!input || typeof input.id !== "string" || !recipeId.test(input.id) || ids.has(input.id)) {
        throw new Error("Invalid dish ID");
      }
      const { recipe } = buildRecipe(input);
      if (!recipe) throw new Error("Invalid dish");
      ids.add(input.id);
      return { ...recipe, id: input.id };
    }
    const items = snapshot.items.map(normalize);
    let undo = null;
    if (snapshot.undo != null) {
      const { item, index } = snapshot.undo;
      if (!Number.isSafeInteger(index) || index < 0) throw new Error("Invalid dish undo record");
      undo = { item: normalize(item), index };
    }
    return { version: 1, items, undo };
  }

  function generateId() {
    return "dish:" + Array.from(root.crypto.getRandomValues(new Uint8Array(16)), value => value.toString(16).padStart(2, "0")).join("");
  }

  function createDishStore(storage, makeId = generateId) {
    const read = () => parseSnapshot(storage.getItem(storageKey));
    const write = snapshot => storage.setItem(storageKey, JSON.stringify(snapshot));

    function newId(occupied) {
      for (let i = 0; i < 100; i++) {
        const id = makeId();
        if (typeof id === "string" && recipeId.test(id) && !occupied.has(id)) return id;
      }
      throw new Error("Unavailable dish ID");
    }

    function save(draft) {
      const { recipe } = buildRecipe(draft);
      if (!recipe) throw new Error("Invalid dish");
      const snapshot = read();
      const index = snapshot.items.findIndex(item => item.id === draft.id);
      if (draft.id && index < 0) throw new Error("Dish no longer exists");
      const occupied = new Set(snapshot.items.map(item => item.id));
      if (snapshot.undo) occupied.add(snapshot.undo.item.id);
      const item = { ...recipe, id: draft.id || newId(occupied) };
      if (index < 0) snapshot.items.push(item);
      else snapshot.items[index] = item;
      write(snapshot);
      return item;
    }

    function duplicate(id) {
      const original = read().items.find(item => item.id === id);
      if (!original) return null;
      return save({ ...original, id: undefined });
    }

    function remove(id) {
      const snapshot = read();
      const index = snapshot.items.findIndex(item => item.id === id);
      if (index < 0) return null;
      const [item] = snapshot.items.splice(index, 1);
      snapshot.undo = { item, index };
      write(snapshot);
      return item;
    }

    function restore() {
      const snapshot = read();
      if (!snapshot.undo) return null;
      const { item, index } = snapshot.undo;
      snapshot.items.splice(index, 0, item);
      snapshot.undo = null;
      write(snapshot);
      return item;
    }

    function exportRecipes() {
      return JSON.stringify({ version: 1, items: read().items }, null, 2);
    }

    function importRecipes(raw) {
      if (typeof raw !== "string" || raw.length > 1_000_000) throw new Error("Invalid dishes import");
      const imported = parseSnapshot(raw).items;
      const current = read();
      const occupied = new Set(current.items.map(item => item.id));
      if (current.undo) occupied.add(current.undo.item.id);
      for (const item of imported) {
        const id = occupied.has(item.id) ? newId(occupied) : item.id;
        occupied.add(id);
        current.items.push({ ...item, id });
      }
      if (imported.length) write(current);
      return imported.length;
    }

    return { read, save, duplicate, remove, restore, exportRecipes, importRecipes };
  }

  const api = { storageKey, metricKeys, requiredMetrics, maxIngredients, catalogIngredient, buildRecipe, asCalculatorProduct, createDishStore };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDishLogic = api;
})(globalThis);
