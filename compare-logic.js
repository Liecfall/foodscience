(function (root) {
  "use strict";
  function toggle(selection, id, max = 3) {
    if (selection.includes(id)) return { ids: selection.filter(item => item !== id) };
    if (selection.length >= max) return { ids: selection, limited: true };
    return { ids: [...selection, id] };
  }

  function restore(raw, validIds) {
    try {
      const saved = JSON.parse(raw);
      if (saved?.version !== 1 || !Array.isArray(saved.ids)) return [];
      return [...new Set(saved.ids.filter(id => validIds.has(id)))].slice(0, 3);
    } catch { return []; }
  }

  function buildRows(products) {
    const fields = ["cal", "p", "fat", "carb"];
    if (products.length && products.every(food => Number.isFinite(food.p) && Number.isFinite(food.cal) && food.cal > 0)) fields.push("density");
    return fields.map(field => {
      const values = products.map(food => field === "density" ? food.p * 100 / food.cal :
        Number.isFinite(food[field]) ? food[field] : null);
      const known = values.filter(Number.isFinite);
      const max = Math.max(...known);
      const highlight = new Set(known).size > 1;
      return { field, values, largest: values.map(value => highlight && value === max) };
    });
  }
  const api = { toggle, restore, buildRows };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabCompareLogic = api;
})(globalThis);
