(function (root) {
  "use strict";

  // Turns a proposal of the assistant into what the site's own stores accept. The assistant names a food
  // or an exercise; values come from MELORA's data, the person's cards or their own typing.
  const node = typeof require === "function";
  const search = root.MeloralabTextSearch || (node ? require("../text-search.js") : null);
  const training = root.MeloraFitTrainingLogic || (node ? require("./training-logic.js") : null);
  const catalogue = root.MeloraFitExercises || (node ? require("./exercises-data.js") : null);

  const pad = part => String(part).padStart(2, "0");
  const isoDay = date => [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
  const OFFSET = { yesterday: -1, today: 0, tomorrow: 1 };

  function resolveDay(day, now) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && isoDay(new Date(day + "T12:00:00")) === day) return day;
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (OFFSET[day] || 0), 12);
    return isoDay(date);
  }

  // What people write for a food the catalog lists under a longer name.
  // Keys go through the search's own normalization, which turns "й" into "и" and drops umlauts.
  const SAME = new Map(Object.entries({ ei: "huhnerei", eier: "huhnerei", magerquark: "quark", "яйца": "яйцо", "яиц": "яйцо" })
    .map(([word, name]) => [search.normalize(word), search.normalize(name)]));

  // How well a food's names answer the words; 0 is no match. Russian and German endings change, so a
  // shared beginning of a longer word counts, but less than the word itself.
  function score(names, query) {
    const wanted = search.normalize(query).split(" ").map(word => SAME.get(word) || word).join(" ");
    if (!wanted) return 0;
    const words = wanted.split(" ");
    let best = 0;
    for (const field of names.map(search.normalize).filter(Boolean)) {
      const parts = field.split(" ");
      // A word the search knows as another word ("овсянка") is looked for at a word's start too.
      const starts = word => parts.some(part => part.startsWith(word) || (!field.includes(word) && search.matches(part, word)));
      const stem = word => word.length >= 5 && parts.some(part => part.startsWith(word.slice(0, Math.max(4, word.length - 2))));
      const value = field === wanted ? 100
        : (field + " ").startsWith(wanted + " ") ? 80
        : words.every(word => parts.includes(word)) ? 70
        : words.every(starts) ? (search.matches(parts[0], words[0]) ? 65 : 60)
        : words.every(word => search.matches(field, word)) ? 50
        : words.every(word => search.matches(field, word) || search.near(field, word) || stem(word)) ? 40 : 0;
      best = Math.max(best, value);
    }
    return best;
  }

  // The person's own cards come before the catalog when both answer equally well; one name is offered once.
  // `sure` is false when even the best one only resembles the words: then nothing is chosen in advance.
  function findFoods(query, foods) {
    const seen = new Set();
    const ranked = foods.map(food => ({ food, score: score([food.ru, food.de, food.brand ? food.ru + " " + food.brand : ""], query) }))
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score || (b.food.kind === "card") - (a.food.kind === "card") || a.food.ru.length - b.food.ru.length);
    const found = ranked.map(entry => entry.food)
      .filter(food => !seen.has(food.kind + food.ru + (food.brand || "")) && seen.add(food.kind + food.ru + (food.brand || "")))
      .slice(0, 5);
    found.sure = ranked[0]?.score >= 60;
    return found;
  }

  const template = (id, draft) => training.template({
    id, name: draft.title, items: draft.exercises.map(item => ({ exercise: item.exercise_id, sets: item.sets, target: item.target }))
  });

  // A finished workout of the given day. Only sets with a count are kept; null when there is none.
  function workout(id, name, items, day, now) {
    const at = day === isoDay(now) ? now.toISOString() : new Date(day + "T12:00:00").toISOString();
    const kept = items.map(item => ({
      exercise: item.exercise_id, unit: catalogue.get(item.exercise_id)?.unit || "reps", skipped: false,
      sets: item.sets.filter(set => set.count != null).map(set => ({ count: set.count, weight: set.weight, done: true }))
    })).filter(item => item.sets.length);
    return kept.length ? training.session({ id, name, startedAt: at, endedAt: at, pausedAt: null, pausedMs: 0, items: kept }) : null;
  }

  const api = { isoDay, resolveDay, findFoods, template, workout };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitCoachLogic = api;
})(globalThis);
