(function (root) {
  "use strict";

  const metrics = ["kcal", "p", "fat", "carb"];

  function weekDates(day, offset = 0) {
    const [year, month, date] = day.split("-").map(Number);
    const monday = new Date(year, month - 1, date, 12);
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7 + offset * 7);
    return Array.from({ length: 7 }, (_, index) => {
      const value = new Date(monday);
      value.setDate(monday.getDate() + index);
      const pad = number => String(number).padStart(2, "0");
      return [value.getFullYear(), pad(value.getMonth() + 1), pad(value.getDate())].join("-");
    });
  }

  function totals(entries) {
    return Object.fromEntries(metrics.map(metric => {
      const values = entries.map(entry => entry[metric]).filter(Number.isFinite);
      return [metric, {
        value: values.length ? values.reduce((sum, value) => sum + value, 0) : null,
        partial: values.length < entries.length
      }];
    }));
  }

  function summarizeWeek(entries, selectedDay, offset = 0, goal = null) {
    const groups = new Map(weekDates(selectedDay, offset).map(day => [day, []]));
    for (const entry of entries) groups.get(entry.day)?.push(entry);
    const days = [...groups].map(([day, rows]) => ({
      day, count: rows.length, totals: totals(rows)
    }));
    const products = new Map();
    for (const entry of [...groups.values()].flat()) {
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      if (!name) continue;
      const key = entry.source?.productId || entry.productId || name.toLocaleLowerCase();
      if (!products.has(key)) products.set(key, { name, count: 0, grams: 0 });
      const product = products.get(key);
      product.count++;
      if (Number.isFinite(entry.grams)) product.grams += entry.grams;
    }
    const recorded = days.filter(day => day.count);
    const knownDays = recorded.filter(day => !day.totals.kcal.partial && day.totals.kcal.value !== null);
    const sorted = knownDays.slice().sort((a, b) => a.totals.kcal.value - b.totals.kcal.value);
    const total = totals([...groups.values()].flat());
    const average = Object.fromEntries(metrics.map(metric => [metric, {
      value: total[metric].value === null ? null : total[metric].value / recorded.length,
      partial: total[metric].partial
    }]));
    return {
      days, recorded: recorded.length, total, average,
      top: [...products.values()].sort((a, b) => b.count - a.count || b.grams - a.grams).slice(0, 5),
      min: sorted[0] || null,
      max: sorted.at(-1) || null,
      atGoal: Number.isFinite(goal) && goal > 0
        ? knownDays.filter(day => day.totals.kcal.value <= goal).length : null,
      incompleteEnergy: knownDays.length < recorded.length
    };
  }

  const api = { weekDates, totals, summarizeWeek };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabWeekLogic = api;
})(globalThis);
