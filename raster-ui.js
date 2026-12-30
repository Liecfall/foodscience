(function (root) {
  "use strict";
  const logic = root.MeloralabRaster || (typeof require === "function" ? require("./raster-logic.js") : null);

  const TEXT = {
    de: {
      title: "100 g auf einen Blick", g: "g",
      parts: { protein: "Eiweiß", fat: "Fett", carb: "Kohlenhydrate", water: "Wasser", rest: "Rest" },
      note: (waterKnown) => "1 Kästchen = 1 g, auf ganze Gramm gerundet. Rest: im Katalog nicht einzeln erfasst (Ballaststoffe, Mineralstoffe" + (waterKnown ? "" : ", Wasser") + ").",
      overNote: (total) => "Die Werte ergeben zusammen " + total + " g, also mehr als 100 g. Die Kästchen sind auf 100 umgerechnet, die Zahlen zeigen die Gramm aus dem Katalog.",
      label: "Zusammensetzung von 100 g"
    },
    ru: {
      title: "100 г наглядно", g: "г",
      parts: { protein: "Белки", fat: "Жиры", carb: "Углеводы", water: "Вода", rest: "Остальное" },
      note: (waterKnown) => "1 клетка = 1 г, округлено до целых граммов. Остальное: в каталоге не разложено (клетчатка, минералы" + (waterKnown ? "" : ", вода") + ").",
      overNote: (total) => "Значения в сумме дают " + total + " г, это больше 100 г. Клетки пересчитаны на 100, в подписях граммы из каталога.",
      label: "Состав 100 г"
    }
  };

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  function build(food, nutrients, lang) {
    const composed = logic.composition(food, nutrients);
    if (!composed) return null;
    const text = TEXT[lang === "ru" ? "ru" : "de"];
    const list = logic.cells(composed.grams);
    const number = new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "de-DE", { maximumFractionDigits: 1 });
    // A measured zero is information and stays; "rest" and unmeasured water show only when there is something.
    const shown = logic.PARTS.filter(part => part === "protein" || part === "fat" || part === "carb" || (part === "water" && composed.waterKnown) || composed.source[part] >= 0.05 || list.includes(part));
    return { text, list, composed, number, shown };
  }

  // Cells are listed top-left first; index 0 of the list is bottom-left, so the field fills from the bottom.
  function cellsMarkup(list) {
    let html = "";
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const index = (9 - row) * 10 + col;
        html += '<i class="raster-cell" data-part="' + list[index] + '" style="--i:' + index + '"></i>';
      }
    }
    return html;
  }

  function summary(info) {
    return info.text.label + ": " + info.shown.map(part => info.text.parts[part] + " " + info.number.format(info.composed.source[part]) + " " + info.text.g).join(", ");
  }

  function legendMarkup(info) {
    return '<ul class="raster-legend">' + info.shown.map(part =>
      '<li><button type="button" class="raster-key" data-raster-key="' + part + '" aria-pressed="false"><i class="raster-swatch" data-part="' + part + '" aria-hidden="true"></i><span>' + esc(info.text.parts[part]) + '</span><strong>' + esc(info.number.format(info.composed.source[part])) + ' ' + info.text.g + '</strong></button></li>'
    ).join("") + "</ul>";
  }

  // Full card for the product page.
  function render(food, nutrients, lang, titleId) {
    titleId = titleId || "rasterTitle";
    const info = build(food, nutrients, lang);
    if (!info) return "";
    // Explain the scaling only when the sum is over 100 g at the one decimal that is shown.
    const total = info.composed.total;
    const note = total >= 100.05 ? info.text.overNote(info.number.format(total)) : info.text.note(info.composed.waterKnown);
    return '<section class="raster-card" aria-labelledby="' + titleId + '"><h2 class="raster-title" id="' + titleId + '">' + esc(info.text.title) + '</h2>'
      + '<div class="raster" role="img" aria-label="' + esc(summary(info)) + '">' + cellsMarkup(info.list) + "</div>"
      + legendMarkup(info)
      + '<p class="raster-note">' + esc(note) + "</p></section>";
  }

  const DAILY = {
    de: { title: "Lebensmittel des Tages", open: "Zum Produkt", per: "pro 100 g", kcal: "kcal" },
    ru: { title: "Продукт дня", open: "Открыть продукт", per: "на 100 г", kcal: "ккал" }
  };

  // Overview card: today's food with its field. foods: catalogue, nutrients: MELORA_NUTRIENTS.
  function daily(foods, nutrients, lang, dayNumber) {
    lang = lang === "ru" ? "ru" : "de";
    const food = logic.featured(foods, nutrients, dayNumber);
    if (!food) return "";
    const text = DAILY[lang], name = lang === "ru" ? food.ru : food.de;
    return '<section class="overview-daily" aria-labelledby="overviewDailyTitle"><div class="overview-daily-copy"><h2 class="overview-heading" id="overviewDailyTitle">' + esc(text.title) + "</h2>"
      + '<p class="overview-daily-name">' + esc(name) + '</p><p class="overview-daily-kcal">' + esc(new Intl.NumberFormat(lang === "ru" ? "ru-RU" : "de-DE").format(food.cal) + " " + text.kcal + " " + text.per) + "</p>"
      + '<a class="btn" href="#product/' + encodeURIComponent("catalog:" + food.id) + '">' + esc(text.open) + "</a></div>"
      + render(food, nutrients[food.id], lang, "overviewRasterTitle") + "</section>";
  }

  // Small field without legend, for tables (comparison).
  function mini(food, nutrients, lang, decorative) {
    const info = build(food, nutrients, lang);
    if (!info) return "";
    return '<div class="raster raster-mini"' + (decorative ? ' aria-hidden="true"' : ' role="img" aria-label="' + esc(summary(info)) + '"') + ">" + cellsMarkup(info.list) + "</div>";
  }

  // Composition squeezed into one line for dense lists (catalog table). Decorative: the numbers sit in the same row.
  function strip(food, nutrients) {
    const comp = logic.composition(food, nutrients);
    if (!comp) return "";
    return '<span class="composition-strip" aria-hidden="true">' + logic.PARTS.filter(part => comp.grams[part] >= 0.8)
      .map(part => '<i data-part="' + part + '" style="flex-grow:' + comp.grams[part].toFixed(1) + '"></i>').join("") + "</span>";
  }

  // One-line colour key for tables that show several mini fields.
  function keyLine(lang) {
    const text = TEXT[lang === "ru" ? "ru" : "de"];
    return '<ul class="raster-key-line" aria-hidden="true">' + logic.PARTS.map(part => '<li><i class="raster-swatch" data-part="' + part + '"></i>' + esc(text.parts[part]) + "</li>").join("") + "</ul>";
  }

  // Highlight one substance on hover, focus or tap; a tapped key stays selected.
  function focusPart(card, part) { if (part) card.dataset.focus = part; else delete card.dataset.focus; }
  function lockedPart(card) { return card.querySelector('.raster-key[aria-pressed="true"]')?.dataset.rasterKey || ""; }
  function onEnter(event) {
    const target = event.target.closest?.(".raster-key, .raster-cell");
    const card = target?.closest(".raster-card");
    if (card) focusPart(card, target.dataset.rasterKey || target.dataset.part);
  }
  function onLeave(event) {
    const card = event.target.closest?.(".raster-card");
    if (card && !card.contains(event.relatedTarget)) focusPart(card, lockedPart(card));
  }
  if (root.document) {
    root.document.addEventListener("mouseover", onEnter);
    root.document.addEventListener("focusin", onEnter);
    root.document.addEventListener("mouseout", onLeave);
    root.document.addEventListener("focusout", onLeave);
    root.document.addEventListener("click", event => {
      const key = event.target.closest?.(".raster-key");
      if (!key) return;
      const card = key.closest(".raster-card");
      const wasOn = key.getAttribute("aria-pressed") === "true";
      card.querySelectorAll(".raster-key").forEach(item => item.setAttribute("aria-pressed", "false"));
      key.setAttribute("aria-pressed", String(!wasOn));
      focusPart(card, wasOn ? "" : key.dataset.rasterKey);
    });
  }

  const api = { render, mini, strip, keyLine, daily };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabRasterUI = api;
})(globalThis);
