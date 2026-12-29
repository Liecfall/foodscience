/* MELORA Recipe Intelligence UI: tabs in the existing recipe builder. */
(function (root) {
  "use strict";
  var RI = root.MeloraRecipeIntelligence;
  var ALLERGEN_KEY = "melora-recipe-allergens-v2";
  var state = { tab: "composition", compareId: "", scaleMode: "mass", scaleBasis: "output", scaleValue: "", scaleError: "", lastRecipeKey: "" };
  var I18N = {
    ru: {
      tabs: { composition: "Состав", nutrients: "Нутриенты", allergens: "Аллергены", scaling: "Масштабирование", compare: "Сравнение" },
      composition: "Состав", ingredient: "Ингредиент", grams: "г", share: "%", inputMass: "Масса исходных ингредиентов", outputMass: "Масса готового блюда", cookedMass: "Заданная масса после приготовления", total: "Сумма ингредиентов", portions: "Порции", per100: "на 100 г", perPortion: "на порцию", perRecipe: "на всю рецептуру", metric: "Показатель",
      metrics: { kcal: "Энергети\u00ADческая ценность", p: "Белки", fat: "Жиры", carb: "Углеводы", fiber: "Клетчатка" }, units: { g: "г", mg: "мг", "µg": "мкг", kcal: "ккал" },
      nutrients: "Нутриенты", complete: "полные данные", partial: "частичные данные", noDataStatus: "нет данных", known: "известно", of: "из", unknown: "без данных", sources: "Источники", noData: "Нет данных о нутриентах для ингредиентов.", partialSum: "Известная часть — неполная расчётная сумма, не полный состав.", noLosses: "Расчёт не учитывает потери нутриентов при обработке: коэффициенты удержания не используются.",
      allergens: "Аллергены", status: "Статус", unknownStatus: "Нет информации", contains: "Подтверждено наличие", cross: "Возможен перекрёстный контакт", allergenNote: "Пользовательские отметки. Они не подтверждают безопасность рецептуры и не являются юридической маркировкой.", userMarks: "Пользовательские отметки",
      scaling: "Масштабирование", mode: "Что масштабируем", byMass: "Целевую массу", byFactor: "Коэффициент", byPortions: "Количество порций", massBasis: "Какая масса", basisInput: "Исходная масса ингредиентов", basisOutput: "Масса готового блюда", value: "Значение", preview: "Предпросмотр", createCopy: "Создать копию рецептуры", copyHint: "Исходная рецептура не изменяется. Предпросмотр совпадает с сохраняемой копией.", invalid: "Введите положительное конечное число.", invalidPortions: "Количество порций — целое положительное число.", limitsError: "Масштабированная рецептура выходит за допустимые ограничения конструктора (масса ингредиента или количество порций).", saveError: "Не удалось сохранить копию рецептуры.", scaledInput: "Исходная масса копии", scaledOutput: "Масса готового блюда копии", scaledPortions: "Порции копии",
      compare: "Сравнение", choose: "Сравнить с рецептурой", none: "Нет других сохранённых рецептур для сравнения.", current: "Текущая рецептура", other: "Другая рецептура", onlyComplete: "Сравниваются только полные данные; частичные значения не выдаются за полные.", noJudgement: "Сравнение не оценивает рецептуры как полезные или вредные."
    },
    de: {
      tabs: { composition: "Zusammensetzung", nutrients: "Nährstoffe", allergens: "Allergene", scaling: "Skalierung", compare: "Vergleich" },
      composition: "Zusammensetzung", ingredient: "Zutat", grams: "g", share: "%", inputMass: "Masse der Ausgangszutaten", outputMass: "Masse des Fertiggerichts", cookedMass: "Angegebene Masse nach dem Kochen", total: "Zutaten gesamt", portions: "Portionen", per100: "pro 100 g", perPortion: "pro Portion", perRecipe: "für die gesamte Rezeptur", metric: "Kennwert",
      metrics: { kcal: "Brennwert", p: "Eiweiß", fat: "Fett", carb: "Kohlen\u00ADhydrate", fiber: "Ballast\u00ADstoffe" }, units: {},
      nutrients: "Nährstoffe", complete: "vollständige Daten", partial: "teilweise Daten", noDataStatus: "keine Daten", known: "bekannt", of: "von", unknown: "ohne Daten", sources: "Quellen", noData: "Keine Nährstoffdaten für die Zutaten.", partialSum: "Bekannter Anteil — unvollständige Berechnungssumme, keine vollständige Zusammensetzung.", noLosses: "Die Berechnung berücksichtigt keine Nährstoffverluste bei der Verarbeitung: Es werden keine Retentionsfaktoren verwendet.",
      allergens: "Allergene", status: "Status", unknownStatus: "Keine Information", contains: "Nachweislich enthalten", cross: "Kreuzkontakt möglich", allergenNote: "Benutzerdefinierte Angaben. Sie bestätigen keine Sicherheit der Rezeptur und sind keine rechtsverbindliche Kennzeichnung.", userMarks: "Benutzerdefinierte Angaben",
      scaling: "Skalierung", mode: "Was skalieren", byMass: "Zielmasse", byFactor: "Faktor", byPortions: "Portionen", massBasis: "Welche Masse", basisInput: "Ausgangsmasse der Zutaten", basisOutput: "Masse des Fertiggerichts", value: "Wert", preview: "Vorschau", createCopy: "Kopie der Rezeptur erstellen", copyHint: "Die Originalrezeptur bleibt unverändert. Die Vorschau entspricht der gespeicherten Kopie.", invalid: "Bitte eine positive endliche Zahl eingeben.", invalidPortions: "Portionen müssen eine positive ganze Zahl sein.", limitsError: "Die skalierte Rezeptur überschreitet die zulässigen Grenzen des Editors (Zutatenmasse oder Portionszahl).", saveError: "Die Kopie konnte nicht gespeichert werden.", scaledInput: "Ausgangsmasse der Kopie", scaledOutput: "Masse des Fertiggerichts der Kopie", scaledPortions: "Portionen der Kopie",
      compare: "Vergleich", choose: "Mit Rezeptur vergleichen", none: "Keine weitere gespeicherte Rezeptur zum Vergleich.", current: "Aktuelle Rezeptur", other: "Andere Rezeptur", onlyComplete: "Nur vollständige Daten werden verglichen; Teilwerte gelten nicht als vollständig.", noJudgement: "Der Vergleich bewertet Rezepturen nicht als gesund oder ungesund."
    }
  };

  function lang() { return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function text(key) { return I18N[lang()][key]; }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function format(value, options) { return Number.isFinite(value) ? new Intl.NumberFormat(lang() === "de" ? "de-DE" : "ru-RU", options).format(value) : "—"; }
  function number(value, digits) { return format(value, { maximumFractionDigits: digits == null ? 2 : digits }); }
  // Same rounding as the dish table above the panel: one decimal.
  function oneDecimal(value) { return format(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  // Micronutrients and shares below 1 keep two significant digits, so a trace amount never reads as 0,0.
  function rounded(value) { return value && Math.abs(value) < 1 ? format(value, { maximumSignificantDigits: 2 }) : oneDecimal(value); }
  function unit(symbol) { return text("units")[symbol] || symbol; }
  function mass(value) { return number(value) + "\u00a0" + unit("g"); }
  function nutrientName(key) { var map = ((root.MELORA_NUTRIENT_LABELS || {})[lang()] || {}).names || {}; return text("metrics")[key] || map[key] || key; }
  function ingredientName(item) { return (lang() === "de" && item.de) || RI.ingredientName(item); }
  function allergenName(item) { return item.names ? item.names[lang()] : item.id; }

  function storageKey(ctx) {
    var scope = ctx.scope || "guest";
    var id = ctx.recipeId || ctx.draftKey || "unassigned";
    return scope + "|" + id;
  }
  function readAllergens(ctx) {
    try { return JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}")[storageKey(ctx)] || {}; } catch (error) { return {}; }
  }
  function writeAllergens(ctx, statuses) {
    var all = {};
    try { all = JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}"); } catch (error) { all = {}; }
    all[storageKey(ctx)] = statuses;
    try { localStorage.setItem(ALLERGEN_KEY, JSON.stringify(all)); } catch (error) { /* ignore */ }
  }
  function setAllergen(ctx, allergenId, value) { var statuses = readAllergens(ctx); statuses[allergenId] = value; writeAllergens(ctx, statuses); }

  function tabsMarkup() {
    return Object.keys(I18N[lang()].tabs).map(function (tab) {
      return '<button type="button" role="tab" class="ri-tab' + (state.tab === tab ? " active" : "") + '" data-ri-tab="' + tab + '" id="ri-tab-' + tab + '" aria-controls="ri-panel" tabindex="' + (state.tab === tab ? 0 : -1) + '" aria-selected="' + (state.tab === tab) + '">' + esc(I18N[lang()].tabs[tab]) + "</button>";
    }).join("");
  }

  function composition(ctx) {
    var a = ctx.analysis;
    var portions = a.portions != null ? number(a.portions, 1) : "—";
    var macroRows = a.macros ? [["kcal", "kcal"], ["p", "g"], ["fat", "g"], ["carb", "g"], ["fiber", "g"]].map(function (item) {
      var per100 = a.macros.per100[item[0]];
      var perPortion = a.macros.perPortion[item[0]];
      var perRecipe = a.macros.perRecipe ? a.macros.perRecipe[item[0]] : null;
      var suffix = " " + unit(item[1]);
      return "<tr><th scope=\"row\">" + esc(nutrientName(item[0])) + '</th><td>' + (per100 == null ? "—" : oneDecimal(per100) + suffix) + '</td><td>' + (perPortion == null ? "—" : oneDecimal(perPortion) + suffix) + '</td><td>' + (perRecipe == null ? "—" : oneDecimal(perRecipe) + suffix) + "</td></tr>";
    }).join("") : "";
    return '<h3>' + esc(text("composition")) + "</h3>" +
      '<p>' + esc(text("inputMass")) + ": <strong>" + mass(a.inputMass) + "</strong> · " + esc(text("outputMass")) + ": <strong>" + mass(a.outputMass) + "</strong>" + (a.cookedMass != null ? " · " + esc(text("cookedMass")) + ": <strong>" + mass(a.cookedMass) + "</strong>" : "") + " · " + esc(text("portions")) + ": <strong>" + portions + "</strong></p>" +
      '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("ingredient")) + '</th><th scope="col">' + esc(text("grams")) + '</th><th scope="col">' + esc(text("share")) + "</th></tr></thead><tbody>" +
      a.shares.map(function (share, index) { return "<tr><td>" + esc(ingredientName(ctx.recipe.ingredients[index])) + "</td><td>" + mass(share.grams) + "</td><td>" + (share.percent == null ? "—" : rounded(share.percent) + " %") + "</td></tr>"; }).join("") + "</tbody></table>" +
      (macroRows ? '<table class="ri-table"><caption>' + esc(text("per100")) + " / " + esc(text("perPortion")) + " / " + esc(text("perRecipe")) + '</caption><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("per100")) + '</th><th scope="col">' + esc(text("perPortion")) + '</th><th scope="col">' + esc(text("perRecipe")) + "</th></tr></thead><tbody>" + macroRows + "</tbody></table>" : "");
  }

  function nutrients(ctx) {
    var a = ctx.analysis;
    if (!a.nutrients.length) return '<p class="ri-note">' + esc(text("noData")) + "</p>";
    var titles = lang() === "de"
      ? { vitamins: "Vitamine", minerals: "Mineralstoffe", aminoAcids: "Aminosäuren", fattyAcids: "Fettsäuren", other: "Weitere" }
      : { vitamins: "Витамины", minerals: "Минералы", aminoAcids: "Аминокислоты", fattyAcids: "Жирные кислоты", other: "Дополнительно" };
    return Object.keys(titles).map(function (group) {
      var list = a.nutrients.filter(function (item) { return item.groupKey === group; });
      if (!list.length) return "";
      var rows = list.map(function (item) {
        var value = item.status === "none" ? text("noDataStatus") : rounded(item.per100) + " " + unit(item.unit);
        var portion = item.status === "none" ? text("noDataStatus") : rounded(item.perPortion) + " " + unit(item.unit);
        var coverage = text("known") + " " + item.known + " " + text("of") + " " + (item.known + item.unknown);
        var status = item.status === "complete" ? text("complete") : item.status === "partial" ? text("partial") : text("noDataStatus");
        return "<tr><th scope=\"row\">" + esc(nutrientName(item.key)) + "</th><td>" + esc(value) + "</td><td>" + esc(portion) + '</td><td>' + esc(coverage) + " · " + esc(status) + (item.sources.length ? " · " + esc(item.sources.join(", ")) : "") + "</td></tr>";
      }).join("");
      return '<h3>' + esc(titles[group]) + '</h3><table class="ri-table"><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("per100")) + '</th><th scope="col">' + esc(text("perPortion")) + '</th><th scope="col">' + esc(text("sources")) + "</th></tr></thead><tbody>" + rows + "</tbody></table>";
    }).join("") + '<p class="ri-note">' + esc(text("partialSum")) + " " + esc(text("noLosses")) + "</p>";
  }

  function allergens(ctx) {
    var list = root.MELORA_ALLERGENS || [];
    var statuses = readAllergens(ctx);
    var options = function (selected) {
      return [["unknown", text("unknownStatus")], ["contains", text("contains")], ["cross", text("cross")]].map(function (item) {
        return '<option value="' + item[0] + '"' + (selected === item[0] ? " selected" : "") + ">" + esc(item[1]) + "</option>";
      }).join("");
    };
    return '<h3>' + esc(text("allergens")) + " · " + esc(text("userMarks")) + '</h3><p class="ri-note">' + esc(text("allergenNote")) + "</p>" +
      '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("allergens")) + '</th><th scope="col">' + esc(text("status")) + "</th></tr></thead><tbody>" +
      list.map(function (item) {
        return '<tr><td>' + esc(allergenName(item)) + '</td><td><select data-allergen="' + esc(item.id) + '" aria-label="' + esc(allergenName(item)) + '">' + options(statuses[item.id] || "unknown") + "</select></td></tr>";
      }).join("") + "</tbody></table>";
  }

  function defaultScaleValue(ctx) {
    if (state.scaleMode === "factor") return "2";
    if (state.scaleMode === "portions") return String(ctx.analysis.portions || 1);
    return String(Math.round(state.scaleBasis === "input" ? ctx.analysis.inputMass : ctx.analysis.outputMass));
  }

  function scaling(ctx) {
    var a = ctx.analysis;
    if (state.lastRecipeKey !== storageKey(ctx)) { state.lastRecipeKey = storageKey(ctx); state.scaleValue = defaultScaleValue(ctx); }
    var value = state.scaleValue;
    var preview = "", error = state.scaleError || ctx.scaleError || "";
    try {
      var numeric = Number(String(value).replace(",", "."));
      if (!Number.isFinite(numeric) || numeric <= 0) error = text("invalid");
      else if (state.scaleMode === "portions" && !Number.isInteger(numeric)) error = text("invalidPortions");
      else {
        var scaled = RI.scale(ctx.recipe, a, state.scaleMode, numeric, state.scaleBasis);
        preview = '<div class="ri-scaled-summary"><p>' + esc(text("scaledInput")) + ": <strong>" + mass(scaled.inputMass) + "</strong> · " + esc(text("scaledOutput")) + ": <strong>" + mass(scaled.outputMass) + "</strong> · " + esc(text("scaledPortions")) + ": <strong>" + (scaled.portions == null ? "—" : number(scaled.portions, 1)) + "</strong></p></div>" +
          '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("ingredient")) + '</th><th scope="col">' + esc(text("grams")) + '</th></tr></thead><tbody>' + scaled.ingredients.map(function (item) { return "<tr><td>" + esc(ingredientName(item)) + "</td><td>" + mass(item.grams) + "</td></tr>"; }).join("") + "</tbody></table>";
        ctx.previewScaled = scaled;
      }
    } catch (err) { error = text("invalid"); }
    var modes = [["mass", text("byMass")], ["factor", text("byFactor")], ["portions", text("byPortions")]];
    return '<h3>' + esc(text("scaling")) + "</h3>" +
      '<label>' + esc(text("mode")) + '<select data-scale-mode>' + modes.map(function (mode) { return '<option value="' + mode[0] + '"' + (state.scaleMode === mode[0] ? " selected" : "") + ">" + esc(mode[1]) + "</option>"; }).join("") + "</select></label>" +
      (state.scaleMode === "mass" ? '<label>' + esc(text("massBasis")) + '<select data-scale-basis><option value="input"' + (state.scaleBasis === "input" ? " selected" : "") + ">" + esc(text("basisInput")) + '</option><option value="output"' + (state.scaleBasis === "output" ? " selected" : "") + ">" + esc(text("basisOutput")) + "</option></select></label>" : "") +
      '<label>' + esc(text("value")) + '<input data-scale-value inputmode="decimal" value="' + esc(value) + '"></label>' +
      '<p class="ri-note">' + esc(text("copyHint")) + "</p>" + preview + (error ? '<p class="ri-error">' + esc(error) + "</p>" : "") +
      '<button type="button" class="btn" data-scale-copy' + (preview && !error ? "" : " disabled") + ">" + esc(text("createCopy")) + "</button>";
  }

  function compare(ctx) {
    var a = ctx.analysis;
    if (state.compareId && state.compareId === ctx.recipeId) state.compareId = "";
    var options = (ctx.saved || []).filter(function (entry) { return entry.recipe.id !== ctx.recipeId; }).map(function (entry) {
      return '<option value="' + esc(entry.recipe.id) + '"' + (state.compareId === entry.recipe.id ? " selected" : "") + ">" + esc((lang() === "de" && entry.recipe.de) || entry.recipe.ru) + "</option>";
    }).join("");
    if (!options) return '<p class="ri-note">' + esc(text("none")) + "</p>";
    var other = (ctx.saved || []).find(function (entry) { return entry.recipe.id === state.compareId && entry.recipe.id !== ctx.recipeId; });
    var body = "";
    if (other) {
      var rows = RI.compare(a, other.analysis);
      body = '<table class="ri-table"><thead><tr><th scope="col">' + esc(text("metric")) + '</th><th scope="col">' + esc(text("current")) + " (" + esc(text("per100")) + ')</th><th scope="col">' + esc(text("other")) + " (" + esc(text("per100")) + ")</th></tr></thead><tbody>" +
        rows.map(function (row) {
          var round = row.statusFirst ? rounded : oneDecimal; // macro rows carry no status
          var value = row.complete ? round(row.first) + " " + unit(row.unit) : "—";
          var otherValue = row.complete ? round(row.second) + " " + unit(row.unit) : "—";
          return "<tr><th scope=\"row\">" + esc(nutrientName(row.key)) + "</th><td>" + esc(value) + "</td><td>" + esc(otherValue) + "</td></tr>";
        }).join("") + "</tbody></table><p class=\"ri-note\">" + esc(text("onlyComplete")) + " " + esc(text("noJudgement")) + "</p>";
    }
    return '<h3>' + esc(text("compare")) + '</h3><label>' + esc(text("choose")) + '<select data-compare-id><option value="">—</option>' + options + "</select></label>" + body;
  }

  function render(container, ctx) {
    if (!container) return;
    if (!ctx || !ctx.recipe || !ctx.nutrition) { container.hidden = true; container.innerHTML = ""; return; }
    container.hidden = false;
    container.innerHTML = '<div class="ri-tabs" role="tablist">' + tabsMarkup() + '</div><div class="ri-panel" id="ri-panel" role="tabpanel" aria-labelledby="ri-tab-' + state.tab + '">' +
      (state.tab === "composition" ? composition(ctx) : state.tab === "nutrients" ? nutrients(ctx) : state.tab === "allergens" ? allergens(ctx) : state.tab === "scaling" ? scaling(ctx) : compare(ctx)) + "</div>";
    // A wide table scrolls inside the card, and the keyboard can scroll it too.
    container.querySelectorAll(".ri-table").forEach(function (table) {
      var box = document.createElement("div");
      box.className = "ri-scroll";
      box.tabIndex = 0;
      box.setAttribute("role", "region");
      box.setAttribute("aria-label", table.caption?.textContent || table.previousElementSibling?.textContent || I18N[lang()].tabs[state.tab]);
      table.replaceWith(box);
      box.appendChild(table);
    });
    root.MeloraRecipeIntelligenceUI.context = ctx;
    root.MeloraRecipeIntelligenceUI.state = state;
  }

  function handle(event) {
    var container = document.getElementById("dishIntelligence");
    if (!container) return;
    var ctx = root.MeloraRecipeIntelligenceUI.context;
    if (!ctx) return;
    var tab = event.target.closest && event.target.closest("[data-ri-tab]");
    if (tab) { state.tab = tab.getAttribute("data-ri-tab"); render(container, ctx); container.querySelector("[data-ri-tab='" + state.tab + "']")?.focus({ preventScroll: true }); return; }
    if (event.target.matches && event.target.matches("[data-allergen]")) { setAllergen(ctx, event.target.getAttribute("data-allergen"), event.target.value); return; }
    if (event.target.matches && event.target.matches("[data-scale-mode]")) {
      state.scaleMode = event.target.value;
      state.scaleError = "";
      state.scaleValue = defaultScaleValue(ctx);
      render(container, ctx); return;
    }
    if (event.target.matches && event.target.matches("[data-scale-basis]")) {
      state.scaleBasis = event.target.value;
      state.scaleError = "";
      if (state.scaleMode === "mass") state.scaleValue = defaultScaleValue(ctx);
      render(container, ctx); return;
    }
    if (event.target.matches && event.target.matches("[data-compare-id]")) { state.compareId = event.target.value; render(container, ctx); return; }
    var copy = event.target.closest && event.target.closest("[data-scale-copy]");
    if (copy && !copy.disabled) {
      var scaled = ctx.previewScaled;
      if (!scaled) return;
      var result = ctx.onScaleCopy(scaled);
      if (result && result.error) { var message = result.error === "limits" ? text("limitsError") : text("saveError"); state.scaleError = message; ctx.scaleError = message; render(container, ctx); return; }
      state.scaleError = "";
      ctx.scaleError = "";
      state.tab = "composition";
    }
  }
  document.addEventListener("keydown", function (event) {
    var tab = event.target.closest?.("[data-ri-tab]");
    if (!tab || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    var tabs = Array.from(tab.closest("[role=tablist]").querySelectorAll("[data-ri-tab]"));
    var index = tabs.indexOf(tab);
    var next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].click();
  });
  document.addEventListener("click", handle);
  document.addEventListener("change", handle);
  document.addEventListener("input", function (event) {
    if (!event.target.matches || !event.target.matches("[data-scale-value]")) return;
    state.scaleValue = event.target.value;
    state.scaleError = "";
    if (root.MeloraRecipeIntelligenceUI.context) root.MeloraRecipeIntelligenceUI.context.scaleError = "";
    var container = document.getElementById("dishIntelligence");
    var ctx = root.MeloraRecipeIntelligenceUI.context;
    if (container && ctx) {
      render(container, ctx);
      var field = container.querySelector("[data-scale-value]");
      if (field) { field.focus(); field.setSelectionRange(field.value.length, field.value.length); }
    }
  });
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest('[data-workspace="language"]')) {
      setTimeout(function () {
        var container = document.getElementById("dishIntelligence");
        if (container && root.MeloraRecipeIntelligenceUI.context) render(container, root.MeloraRecipeIntelligenceUI.context);
      }, 300);
    }
  });

  function onSaved(scope, draftKey, savedId) {
    if (!draftKey || !savedId) return;
    try {
      var all = JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}");
      var from = (scope || "guest") + "|" + draftKey;
      var to = (scope || "guest") + "|" + savedId;
      if (all[from]) { all[to] = all[from]; delete all[from]; localStorage.setItem(ALLERGEN_KEY, JSON.stringify(all)); }
    } catch (error) { /* ignore */ }
  }
  function onCancel(scope, draftKey) {
    if (!draftKey) return;
    try {
      var all = JSON.parse(localStorage.getItem(ALLERGEN_KEY) || "{}");
      delete all[(scope || "guest") + "|" + draftKey];
      localStorage.setItem(ALLERGEN_KEY, JSON.stringify(all));
    } catch (error) { /* ignore */ }
  }

  root.MeloraRecipeIntelligenceUI = { render: render, state: state, onSaved: onSaved, onCancel: onCancel };
})(typeof window !== "undefined" ? window : globalThis);
