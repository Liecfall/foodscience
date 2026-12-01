/* MELORA Recipe Intelligence UI: tabs in the existing recipe builder. */
(function (root) {
  "use strict";
  var RI = root.MeloraRecipeIntelligence;
  var ALLERGEN_KEY = "melora-recipe-allergens-v1";
  var state = { tab: "composition", compareId: "", scaleMode: "mass", scaleValue: "" };
  var I18N = {
    ru: {
      tabs: { composition: "Состав", nutrients: "Нутриенты", allergens: "Аллергены", scaling: "Масштабирование", compare: "Сравнение" },
      composition: "Состав", ingredient: "Ингредиент", grams: "г", share: "%", total: "Всего ингредиентов", cooked: "Масса готового продукта", portions: "Порции", per100: "на 100 г", perPortion: "на порцию", perRecipe: "на всю рецептуру", metric: "Показатель",
      nutrients: "Нутриенты", complete: "полные данные", partial: "частичные данные", known: "известно", of: "из", unknown: "без данных", sources: "Источники", noData: "Нет нутриентных данных для ингредиентов.",
      allergens: "Аллергены", status: "Статус", unknownStatus: "Нет информации", contains: "Подтверждено наличие", cross: "Возможен перекрёстный контакт", allergenNote: "Статусы вводятся вручную и не подтверждают безопасность рецептуры. Это не юридическая маркировка.",
      scaling: "Масштабирование", mode: "Способ", byMass: "На целевую массу, г", byFactor: "По коэффициенту", byPortions: "На количество порций", value: "Значение", preview: "Предварительный результат", createCopy: "Создать копию рецептуры", copyHint: "Исходная рецептура не изменяется.", invalid: "Введите положительное значение.",
      compare: "Сравнение", choose: "Сравнить с рецептурой", none: "Нет сохранённых рецептур для сравнения.", current: "Текущая рецептура", other: "Другая рецептура", onlyComplete: "Сравниваются только полные данные; частичные значения не выдаются за полные.", noJudgement: "Сравнение не оценивает рецептуры как полезные или вредные."
    },
    de: {
      tabs: { composition: "Zusammensetzung", nutrients: "Nährstoffe", allergens: "Allergene", scaling: "Skalierung", compare: "Vergleich" },
      composition: "Zusammensetzung", ingredient: "Zutat", grams: "g", share: "%", total: "Zutaten gesamt", cooked: "Masse des Fertigprodukts", portions: "Portionen", per100: "pro 100 g", perPortion: "pro Portion", perRecipe: "für die gesamte Rezeptur", metric: "Kennwert",
      nutrients: "Nährstoffe", complete: "vollständige Daten", partial: "teilweise Daten", known: "bekannt", of: "von", unknown: "ohne Daten", sources: "Quellen", noData: "Keine Nährstoffdaten für die Zutaten.",
      allergens: "Allergene", status: "Status", unknownStatus: "Keine Information", contains: "Nachweislich enthalten", cross: "Kreuzkontakt möglich", allergenNote: "Die Statusangaben werden manuell eingegeben und bestätigen keine Sicherheit der Rezeptur. Keine rechtsverbindliche Kennzeichnung.",
      scaling: "Skalierung", mode: "Methode", byMass: "Auf Zielmasse, g", byFactor: "Mit Faktor", byPortions: "Auf Portionen", value: "Wert", preview: "Vorschau", createCopy: "Kopie der Rezeptur erstellen", copyHint: "Die Originalrezeptur bleibt unverändert.", invalid: "Bitte einen positiven Wert eingeben.",
      compare: "Vergleich", choose: "Mit Rezeptur vergleichen", none: "Keine gespeicherten Rezepturen zum Vergleich.", current: "Aktuelle Rezeptur", other: "Andere Rezeptur", onlyComplete: "Nur vollständige Daten werden verglichen; Teilwerte gelten nicht als vollständig.", noJudgement: "Der Vergleich bewertet Rezepturen nicht als gesund oder ungesund."
    }
  };

  function lang() { return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function text(key) { return I18N[lang()][key]; }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function number(value, digits) { return Number.isFinite(value) ? new Intl.NumberFormat(lang() === "de" ? "de-DE" : "ru-RU", { maximumFractionDigits: digits == null ? 2 : digits }).format(value) : "—"; }
  function nutrientName(key) { var map = ((root.MELORA_NUTRIENT_LABELS || {})[lang()] || {}).names || {}; return map[key] || key; }
  function allergenName(item) { return item.names ? item.names[lang()] : item.id; }

  function allergenState(recipe) {
    var key = recipe && recipe.id ? recipe.id : "draft";
    try { return JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}")[key] || {}; } catch (error) { return {}; }
  }
  function setAllergenState(recipe, allergenId, value) {
    var key = recipe && recipe.id ? recipe.id : "draft";
    var all = {};
    try { all = JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}"); } catch (error) { all = {}; }
    all[key] = all[key] || {};
    all[key][allergenId] = value;
    try { localStorage.setItem(ALLERGEN_KEY, JSON.stringify(all)); } catch (error) { /* ignore */ }
  }

  function tabsMarkup() {
    return Object.keys(I18N[lang()].tabs).map(function (tab) {
      return '<button type="button" role="tab" class="ri-tab' + (state.tab === tab ? " active" : "") + '" data-ri-tab="' + tab + '" aria-selected="' + (state.tab === tab) + '">' + esc(I18N[lang()].tabs[tab]) + "</button>";
    }).join("");
  }

  function composition(ctx) {
    var a = ctx.analysis;
    var portions = a.portions != null ? number(a.portions, 1) : "—";
    var macroRows = a.macros ? [["kcal", "kcal"], ["p", "g"], ["fat", "g"], ["carb", "g"], ["fiber", "g"]].map(function (item) {
      var per100 = a.macros.per100[item[0]];
      var perPortion = a.macros.perPortion[item[0]];
      var perRecipe = per100 != null ? per100 * a.totalGrams / 100 : null;
      return "<tr><th scope=\"row\">" + esc(item[0]) + '</th><td>' + (per100 == null ? "—" : number(per100) + " " + item[1]) + '</td><td>' + (perPortion == null ? "—" : number(perPortion) + " " + item[1]) + '</td><td>' + (perRecipe == null ? "—" : number(perRecipe) + " " + item[1]) + "</td></tr>";
    }).join("") : "";
    return '<h3>' + esc(text("composition")) + "</h3>" +
      '<p>' + esc(text("total")) + ": <strong>" + number(a.totalGrams) + " g</strong> · " + esc(text("cooked")) + ": <strong>" + number(a.cookedMass) + " g</strong> · " + esc(text("portions")) + ": <strong>" + portions + "</strong></p>" +
      '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("ingredient")) + '</th><th scope="col">' + esc(text("grams")) + '</th><th scope="col">' + esc(text("share")) + "</th></tr></thead><tbody>" +
      a.shares.map(function (share) { return "<tr><td>" + esc(share.name) + "</td><td>" + number(share.grams) + " g</td><td>" + (share.percent == null ? "—" : number(share.percent) + " %") + "</td></tr>"; }).join("") + "</tbody></table>" +
      (macroRows ? '<table class="ri-table"><caption>' + esc(text("per100")) + " / " + esc(text("perPortion")) + " / " + esc(text("perRecipe")) + '</caption><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("per100")) + '</th><th scope="col">' + esc(text("perPortion")) + '</th><th scope="col">' + esc(text("perRecipe")) + "</th></tr></thead><tbody>" + macroRows + "</tbody></table>" : "");
  }

  function nutrients(ctx) {
    var a = ctx.analysis;
    if (!a.nutrients.length) return '<p class="ri-note">' + esc(text("noData")) + "</p>";
    var groupTitles = { vitamins: "Витамины", minerals: "Минералы", aminoAcids: "Аминокислоты", fattyAcids: "Жирные кислоты", other: "Дополнительно" };
    var deTitles = { vitamins: "Vitamine", minerals: "Mineralstoffe", aminoAcids: "Aminosäuren", fattyAcids: "Fettsäuren", other: "Weitere" };
    var titles = lang() === "de" ? deTitles : groupTitles;
    return Object.keys(titles).map(function (group) {
      var list = a.nutrients.filter(function (item) { return item.groupKey === group; });
      if (!list.length) return "";
      var rows = list.map(function (item) {
        var complete = item.complete ? text("complete") : text("partial");
        var coverage = text("known") + " " + item.known + " " + text("of") + " " + (item.known + item.unknown);
        return "<tr><th scope=\"row\">" + esc(nutrientName(item.key)) + "</th><td>" + (item.per100 == null ? "—" : number(item.per100, 3) + " " + item.unit) + "</td><td>" + (item.perPortion == null ? "—" : number(item.perPortion, 3) + " " + item.unit) + '</td><td>' + esc(coverage) + " · " + esc(complete) + (item.sources.length ? " · " + esc(item.sources.join(", ")) : "") + "</td></tr>";
      }).join("");
      return '<h3>' + esc(titles[group]) + '</h3><table class="ri-table"><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("per100")) + '</th><th scope="col">' + esc(text("perPortion")) + '</th><th scope="col">' + esc(text("sources")) + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
    }).join("");
  }

  function allergens(ctx) {
    var list = root.MELORA_ALLERGENS || [];
    var statuses = allergenState(ctx.recipe);
    var options = function (selected) {
      return [["unknown", text("unknownStatus")], ["contains", text("contains")], ["cross", text("cross")]].map(function (item) {
        return '<option value="' + item[0] + '"' + (selected === item[0] ? " selected" : "") + ">" + esc(item[1]) + "</option>";
      }).join("");
    };
    return '<h3>' + esc(text("allergens")) + '</h3><p class="ri-note">' + esc(text("allergenNote")) + "</p>" +
      '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("allergens")) + '</th><th scope="col">' + esc(text("status")) + "</th></tr></thead><tbody>" +
      list.map(function (item) {
        return '<tr><td>' + esc(allergenName(item)) + '</td><td><select data-allergen="' + esc(item.id) + '" aria-label="' + esc(allergenName(item)) + '">' + options(statuses[item.id] || "unknown") + "</select></td></tr>";
      }).join("") + "</tbody></table>";
  }

  function scaling(ctx) {
    var a = ctx.analysis;
    var value = state.scaleValue === "" ? String(Math.round(a.totalGrams)) : state.scaleValue;
    var modes = [["mass", text("byMass")], ["factor", text("byFactor")], ["portions", text("byPortions")]];
    var preview = "", error = "";
    try {
      var numeric = Number(String(value).replace(",", "."));
      if (Number.isFinite(numeric) && numeric > 0) {
        var scaled = RI.scale(ctx.recipe, a, state.scaleMode, numeric);
        preview = '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("ingredient")) + '</th><th scope="col">' + esc(text("grams")) + '</th></tr></thead><tbody>' + scaled.ingredients.map(function (item) { return "<tr><td>" + esc(RI.ingredientName(item)) + "</td><td>" + number(item.grams) + " g</td></tr>"; }).join("") + "</tbody></table>";
      } else error = '<p class="ri-error">' + esc(text("invalid")) + "</p>";
    } catch (err) { error = '<p class="ri-error">' + esc(text("invalid")) + "</p>"; }
    return '<h3>' + esc(text("scaling")) + "</h3>" +
      '<label>' + esc(text("mode")) + '<select data-scale-mode>' + modes.map(function (mode) { return '<option value="' + mode[0] + '"' + (state.scaleMode === mode[0] ? " selected" : "") + ">" + esc(mode[1]) + "</option>"; }).join("") + "</select></label>" +
      '<label>' + esc(text("value")) + '<input data-scale-value inputmode="decimal" value="' + esc(value) + '"></label>' +
      '<p class="ri-note">' + esc(text("copyHint")) + "</p>" + preview + error +
      '<button type="button" class="btn" data-scale-copy' + (preview && !error ? "" : " disabled") + ">" + esc(text("createCopy")) + "</button>";
  }

  function compare(ctx) {
    var a = ctx.analysis;
    var options = (ctx.saved || []).filter(function (entry) { return entry.recipe.id !== ctx.recipe.id; }).map(function (entry) {
      return '<option value="' + esc(entry.recipe.id) + '"' + (state.compareId === entry.recipe.id ? " selected" : "") + ">" + esc(entry.recipe.ru) + "</option>";
    }).join("");
    if (!options) return '<p class="ri-note">' + esc(text("none")) + "</p>";
    var other = (ctx.saved || []).find(function (entry) { return entry.recipe.id === state.compareId; });
    var body = "";
    if (other) {
      var rows = RI.compare(a, other.analysis);
      body = '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("current")) + " (" + esc(text("per100")) + ')</th><th scope="col">' + esc(text("other")) + " (" + esc(text("per100")) + ")</th></tr></thead><tbody>" +
        rows.map(function (row) {
          var value = row.complete ? number(row.first, 3) + " " + row.unit : "—";
          var otherValue = row.complete ? number(row.second, 3) + " " + row.unit : "—";
          return "<tr><th scope=\"row\">" + esc(row.key === "p" ? "protein" : row.key === "fat" ? "fat" : row.key === "carb" ? "carb" : nutrientName(row.key)) + "</th><td>" + esc(value) + "</td><td>" + esc(otherValue) + "</td></tr>";
        }).join("") + "</tbody></table><p class=\"ri-note\">" + esc(text("onlyComplete")) + " " + esc(text("noJudgement")) + "</p>";
    }
    return '<h3>' + esc(text("compare")) + '</h3><label>' + esc(text("choose")) + '<select data-compare-id><option value="">—</option>' + options + "</select></label>" + body;
  }

  function render(container, ctx) {
    if (!container) return;
    if (!ctx || !ctx.recipe || !ctx.nutrition) { container.hidden = true; container.innerHTML = ""; return; }
    container.hidden = false;
    container.innerHTML = '<div class="ri-tabs" role="tablist">' + tabsMarkup() + '</div><div class="ri-panel" role="tabpanel">' +
      (state.tab === "composition" ? composition(ctx) : state.tab === "nutrients" ? nutrients(ctx) : state.tab === "allergens" ? allergens(ctx) : state.tab === "scaling" ? scaling(ctx) : compare(ctx)) + "</div>";
    container.dataset.ctx = "ready";
    root.MeloraRecipeIntelligenceUI.state = state;
    root.MeloraRecipeIntelligenceUI.context = ctx;
  }

  function handle(event) {
    var container = document.getElementById("dishIntelligence");
    if (!container) return;
    var ctx = root.MeloraRecipeIntelligenceUI.context;
    if (!ctx) return;
    var tab = event.target.closest && event.target.closest("[data-ri-tab]");
    if (tab) { state.tab = tab.getAttribute("data-ri-tab"); render(container, ctx); return; }
    if (event.target.matches && event.target.matches("[data-allergen]")) { setAllergenState(ctx.recipe, event.target.getAttribute("data-allergen"), event.target.value); return; }
    if (event.target.matches && event.target.matches("[data-scale-mode]")) { state.scaleMode = event.target.value; render(container, ctx); return; }
    if (event.target.matches && event.target.matches("[data-compare-id]")) { state.compareId = event.target.value; render(container, ctx); return; }
    var copy = event.target.closest && event.target.closest("[data-scale-copy]");
    if (copy && !copy.disabled) {
      var numeric = Number(String(state.scaleValue).replace(",", "."));
      if (!Number.isFinite(numeric) || numeric <= 0) numeric = ctx.analysis.totalGrams;
      try {
        var scaled = RI.scale(ctx.recipe, ctx.analysis, state.scaleMode, numeric);
        var saved = ctx.onScaleCopy ? ctx.onScaleCopy(scaled) : null;
        if (saved) { state.tab = "composition"; render(container, ctx); }
      } catch (error) { /* UI shows invalid */ }
    }
  }
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest('[data-workspace="language"]')) {
      setTimeout(function () {
        var container = document.getElementById("dishIntelligence");
        if (container && root.MeloraRecipeIntelligenceUI.context) render(container, root.MeloraRecipeIntelligenceUI.context);
      }, 300);
    }
  });
  document.addEventListener("click", handle);
  document.addEventListener("change", handle);
  document.addEventListener("input", function (event) {
    if (!event.target.matches || !event.target.matches("[data-scale-value]")) return;
    state.scaleValue = event.target.value;
    var container = document.getElementById("dishIntelligence");
    var ctx = root.MeloraRecipeIntelligenceUI.context;
    if (container && ctx) render(container, ctx);
  });

  root.MeloraRecipeIntelligenceUI = { render: render, state: state };
})(typeof window !== "undefined" ? window : globalThis);
