(function (root) {
  "use strict";
  const logic = root.MeloralabEnergy;
  const TEXT = {
    de: {
      sourcesTitle: "Woher kommt die Energie?",
      parts: { protein: "Eiweiß", fat: "Fett", carb: "Kohlenhydrate", fiber: "Ballaststoffe", alcohol: "Alkohol", water: "Wasser" },
      factors: "Berechnet mit den EU-Faktoren: Eiweiß und Kohlenhydrate 4 kcal, Fett 9 kcal pro Gramm.",
      same: (calc, listed) => "Berechnet ca. " + calc + " kcal, im Katalog " + listed + " kcal.",
      fibre: "Bei diesem Lebensmittel zählen die Kohlenhydrate Ballaststoffe mit, die weniger Energie liefern. Deshalb liegt der Katalogwert niedriger.",
      builderTitle: "Energie-Baukasten: deine 100\u00a0g",
      builderHint: "Schiebe die Regler: Die Summe bleibt bei 100 g, der Rest ist Wasser.",
      result: "Energie pro 100 g", unit: "kcal", kj: "kJ", of: " g × ", equals: " = ", water: "Wasser (ohne Energie)", gram: "g", full: "Die 100 g sind voll, es bleibt kein Platz für Wasser.",
      note: "Faktoren nach Verordnung (EU) Nr. 1169/2011, Anhang XIV."
    },
    ru: {
      sourcesTitle: "Откуда берётся энергия?",
      parts: { protein: "Белки", fat: "Жиры", carb: "Углеводы", fiber: "Клетчатка", alcohol: "Алкоголь", water: "Вода" },
      factors: "Расчёт по коэффициентам ЕС: белки и углеводы 4 ккал, жиры 9 ккал на грамм.",
      same: (calc, listed) => "По расчёту около " + calc + " ккал, в каталоге " + listed + " ккал.",
      fibre: "У этого продукта в углеводы входит клетчатка, у неё калорий меньше. Поэтому значение в каталоге ниже расчётного.",
      builderTitle: "Энергия: собери свои 100\u00a0г",
      builderHint: "Двигай ползунки: сумма не превысит 100 г, остальное вода.",
      result: "Энергия на 100 г", unit: "ккал", kj: "кДж", of: " г × ", equals: " = ", water: "Вода (без энергии)", gram: "г", full: "100 г заполнены, на воду места не осталось.",
      note: "Коэффициенты по Регламенту ЕС № 1169/2011, приложение XIV."
    }
  };
  const PART_FOR = { protein: "protein", fat: "fat", carb: "carb", fiber: "rest", alcohol: "alcohol" };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const loc = lang => lang === "de" ? "de-DE" : "ru-RU";
  const fmt = (value, lang) => Math.round(value).toLocaleString(loc(lang));

  function strip(items) {
    return '<span class="composition-strip" aria-hidden="true">' + items.filter(item => item.value >= 0.5)
      .map(item => '<i data-part="' + item.part + '" style="flex-grow:' + item.value.toFixed(1) + '"></i>').join("") + "</span>";
  }

  // Energy sources of one catalogue food for the product page, or "" when a macronutrient is unknown.
  function sources(food, lang) {
    const info = logic && logic.fromFood(food);
    if (!info || info.kcal <= 0) return "";
    lang = lang === "de" ? "de" : "ru";
    const text = TEXT[lang];
    const items = info.shares.filter(item => item.kcal > 0);
    const note = info.listed === null ? "" : text.same(fmt(info.kcal, lang), fmt(info.listed, lang))
      + (info.difference > Math.max(20, info.listed * 0.15) ? " " + text.fibre : "");
    return '<section class="energy-sources" aria-label="' + esc(text.sourcesTitle) + '"><h3>' + esc(text.sourcesTitle) + "</h3>"
      + strip(items.map(item => ({ part: PART_FOR[item.key], value: item.kcal })))
      + "<ul>" + items.map(item => '<li><i class="raster-swatch" data-part="' + PART_FOR[item.key] + '" aria-hidden="true"></i>'
        + esc(text.parts[item.key]) + "<span>" + esc(fmt(item.kcal, lang)) + " " + esc(text.unit) + " · " + esc(fmt(item.kcal / info.kcal * 100, lang)) + " %</span></li>").join("") + "</ul>"
      + '<p class="energy-note">' + esc(text.factors + (note ? " " + note : "")) + "</p></section>";
  }

  // Interactive builder. node: <details id="energyBuilder"> with a summary text span and a .energy-builder-body.
  // Rebuilt only when the language changes, so dragging a slider is never interrupted by a redraw.
  const DEFAULTS = { protein: 10, fat: 10, carb: 20, fiber: 3, alcohol: 0 };
  function renderBuilder(node, lang) {
    if (!node || !logic) return;
    lang = lang === "de" ? "de" : "ru";
    if (node.dataset.lang === lang) return;
    node.dataset.lang = lang;
    const text = TEXT[lang];
    node.querySelector(".energy-builder-title").textContent = text.builderTitle;
    const body = node.querySelector(".energy-builder-body");
    body.innerHTML = '<p class="energy-note">' + esc(text.builderHint) + "</p><div class=\"energy-sliders\">"
      + logic.KEYS.map(key => '<div class="energy-slider"><label for="eb-' + key + '"><i class="raster-swatch" data-part="' + PART_FOR[key] + '" aria-hidden="true"></i>' + esc(text.parts[key]) + ': <b data-eb-line="' + key + '"></b></label>'
        + '<input id="eb-' + key + '" type="range" min="0" max="100" step="1" value="' + DEFAULTS[key] + '" data-eb="' + key + '"></div>').join("")
      + '</div><div class="energy-result" role="status" aria-live="polite"><p class="energy-label">' + esc(text.result) + '</p><p class="energy-big"><span data-eb-kcal></span> ' + esc(text.unit)
      + ' <small data-eb-kj></small></p>' + '<span data-eb-strip></span><p class="energy-note" data-eb-water></p></div><p class="energy-note">' + esc(text.note) + "</p>";
    const grams = { ...DEFAULTS };
    const update = () => {
      const result = logic.energy(grams);
      for (const key of logic.KEYS) body.querySelector('[data-eb-line="' + key + '"]').textContent = grams[key] + text.of + logic.KCAL[key] + text.equals + fmt(grams[key] * logic.KCAL[key], lang) + " " + text.unit;
      body.querySelector("[data-eb-kcal]").textContent = fmt(result.kcal, lang);
      body.querySelector("[data-eb-kj]").textContent = fmt(result.kj, lang) + " " + text.kj;
      const water = Math.max(0, 100 - logic.KEYS.reduce((sum, key) => sum + grams[key], 0));
      body.querySelector("[data-eb-strip]").innerHTML = strip(logic.KEYS.map(key => ({ part: PART_FOR[key], value: grams[key] })).concat([{ part: "water", value: water }]));
      body.querySelector("[data-eb-water]").textContent = water === 0 ? text.full : text.water + ": " + water + " " + text.gram;
    };
    body.addEventListener("input", event => {
      const key = event.target.dataset && event.target.dataset.eb;
      if (!key) return;
      grams[key] = logic.limit(grams, key, Number(event.target.value));
      event.target.value = String(grams[key]);
      update();
    });
    update();
  }

  const api = { sources, renderBuilder };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabEnergyUI = api;
})(globalThis);
