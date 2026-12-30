(function (root) {
  "use strict";
  const swap = root.MeloralabSwap || (typeof require === "function" ? require("./swap-logic.js") : null);

  const TEXT = {
    de: {
      title: "Ähnliche Lebensmittel und Alternativen",
      lead: "Verglichen nach Eiweiß, Fett, Kohlenhydraten und Energie pro 100 g.",
      group: "Ziel der Alternative",
      goals: { similar: "Ähnlich", moreProtein: "Mehr Eiweiß", lessEnergy: "Weniger Energie", lessFat: "Weniger Fett", lessCarb: "Weniger Kohlenhydrate" },
      delta: { moreProtein: "Eiweiß", lessEnergy: "", lessFat: "Fett", lessCarb: "Kohlenhydrate" },
      short: ["E", "F", "KH"], g: "g", kcal: "kcal",
      empty: "In dieser Kategorie gibt es keine Alternative mit deutlich besserem Wert.",
      open: "Öffnen"
    },
    ru: {
      title: "Похожие продукты и замены",
      lead: "Сравнение по белкам, жирам, углеводам и энергии на 100 г.",
      group: "Цель замены",
      goals: { similar: "Похожие", moreProtein: "Больше белка", lessEnergy: "Меньше энергии", lessFat: "Меньше жира", lessCarb: "Меньше углеводов" },
      delta: { moreProtein: "белка", lessEnergy: "", lessFat: "жира", lessCarb: "углеводов" },
      short: ["Б", "Ж", "У"], g: "г", kcal: "ккал",
      empty: "В этой категории нет замены со значительно лучшим значением.",
      open: "Открыть"
    }
  };

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  let state = null;

  const fmt = (lang, value, signed) => new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "de-DE", { maximumFractionDigits: 1, signDisplay: signed ? "exceptZero" : "auto" }).format(value).replace("-", "−");

  function deltaText(lang, goal, delta) {
    const text = TEXT[lang];
    if (goal === "lessEnergy") return fmt(lang, delta, true) + " " + text.kcal;
    return fmt(lang, delta, true) + " " + text.g + " " + text.delta[goal];
  }

  function itemMarkup(entry, goal) {
    const { food, lang } = { food: entry.food, lang: state.lang };
    const text = TEXT[lang], name = lang === "ru" ? food.ru : food.de;
    const nutrients = root.MELORA_NUTRIENTS?.[food.id] || null;
    const mini = root.MeloralabRasterUI ? root.MeloralabRasterUI.mini(food, nutrients, lang, true) : "";
    const stats = [food.p, food.fat, food.carb].map((value, index) => text.short[index] + " " + fmt(lang, value)).join(" · ");
    return '<li><a class="swap-item" href="#product/' + encodeURIComponent("catalog:" + food.id) + '">' + mini
      + '<span class="swap-copy"><strong>' + esc(name) + "</strong><small>" + esc(fmt(lang, food.cal) + " " + text.kcal + " · " + stats) + "</small></span>"
      + (goal && entry.delta !== undefined ? '<span class="swap-delta">' + esc(deltaText(lang, goal, entry.delta)) + "</span>" : "") + "</a></li>";
  }

  function listMarkup(goal) {
    const { food, pool, lang } = state;
    const entries = goal === "similar"
      ? swap.similar(food, pool, 4).map(item => ({ food: item }))
      : swap.swaps(food, goal, pool, 3);
    if (!entries.length) return '<li class="swap-empty">' + esc(TEXT[lang].empty) + "</li>";
    return entries.map(entry => itemMarkup(entry, goal === "similar" ? "" : goal)).join("");
  }

  // pool: all catalogue foods. Returns "" when the food has incomplete values.
  function render(food, pool, lang) {
    lang = lang === "ru" ? "ru" : "de";
    state = { food, pool, lang };
    if (!swap.similar(food, pool, 1).length) return "";
    const text = TEXT[lang];
    return '<section class="swap-section" aria-labelledby="swapTitle"><h2 id="swapTitle">' + esc(text.title) + '</h2><p class="swap-lead">' + esc(text.lead) + "</p>"
      + '<div class="swap-goals" role="group" aria-label="' + esc(text.group) + '">'
      + ["similar", "moreProtein", "lessEnergy", "lessFat", "lessCarb"].map(goal => '<button type="button" class="swap-goal" data-swap-goal="' + goal + '" aria-pressed="' + (goal === "similar") + '">' + esc(text.goals[goal]) + "</button>").join("")
      + '</div><ul class="swap-list" aria-live="polite">' + listMarkup("similar") + "</ul></section>";
  }

  if (root.document) {
    root.document.addEventListener("click", event => {
      const button = event.target.closest?.("[data-swap-goal]");
      if (!button || !state) return;
      const section = button.closest(".swap-section");
      section.querySelectorAll("[data-swap-goal]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      section.querySelector(".swap-list").innerHTML = listMarkup(button.dataset.swapGoal);
    });
  }

  const api = { render };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabSwapUI = api;
})(globalThis);
