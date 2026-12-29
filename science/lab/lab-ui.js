/* MELORA Lab UI: 8 calculators (5.9 excluded). Math is in lab-math.js, formatting in lab-format.js. */
(function () {
  "use strict";
  var F = window.MeloraLabFormat;
  var M = window.MeloraLabMath;
  var CATALOG = window.MELORA_LAB_CALCULATORS || [];
  var CATS = window.MELORA_LAB_CATEGORIES || [];
  var I18N = window.MELORA_LAB_I18N;
  var EXAMPLES = window.MELORA_LAB_EXAMPLES || {};
  var RECENT_KEY = "melora-lab-recent-v1";
  var DRAFTS_KEY = "melora-lab-drafts-v1";
  var state = { q: "", category: "all" };
  try { Object.assign(state, JSON.parse(sessionStorage.getItem("melora-lab-state-v1") || "{}")); } catch (error) { /* ignore */ }

  function lang() { return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function ui(key) { return I18N.ui[lang()][key]; }
  function t(id, key) { return I18N.calcs[id][lang()][key]; }
  function fieldLabel(id, key) { return I18N.calcs[id][lang()].fields[key] || key; }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function catName(key) { var c = CATS.find(function (item) { return item.key === key; }); return c ? c[lang()] : key; }
  function errorText(code) { return (I18N.errors[lang()] || {})[code] || I18N.errors[lang()].calc_error; }
  function byId(id) { return CATALOG.find(function (item) { return item.id === id; }); }
  function save() { try { sessionStorage.setItem("melora-lab-state-v1", JSON.stringify(state)); } catch (error) { /* ignore */ } }
  function drafts() { try { return JSON.parse(sessionStorage.getItem(DRAFTS_KEY) || "{}"); } catch (error) { return {}; } }
  function savedDraft(id) { return drafts()[id] || null; }
  function saveDraft(id, data) { var all = drafts(); all[id] = data; try { sessionStorage.setItem(DRAFTS_KEY, JSON.stringify(all)); } catch (error) { /* ignore */ } }
  function clearDraft(id) { var all = drafts(); delete all[id]; try { sessionStorage.setItem(DRAFTS_KEY, JSON.stringify(all)); } catch (error) { /* ignore */ } }

  function recent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter(byId).slice(0, 4); } catch (error) { return []; }
  }
  function pushRecent(id) {
    var list = recent().filter(function (item) { return item !== id; });
    list.unshift(id);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4))); } catch (error) { /* ignore */ }
  }

  function unitSelect(key, value) {
    return '<select data-unit="' + key + '" aria-label="' + esc(ui("massUnit")) + '">' + ["g", "kg", "t"].map(function (unit) {
      return '<option value="' + unit + '"' + (value === unit ? " selected" : "") + ">" + unit + "</option>";
    }).join("") + "</select>";
  }
  function massField(id, key, unitKey, labelKey, value, unit) {
    return '<label class="lab-field"><span>' + esc(fieldLabel(id, labelKey)) + "</span><span class=\"lab-inline\"><input data-field=\"" + key + "\" inputmode=\"decimal\" value=\"" + esc(value || "") + "\">" + unitSelect(unitKey, unit || "kg") + "</span></label>";
  }
  function numberField(id, key, labelKey, value, suffix) {
    return '<label class="lab-field"><span>' + esc(fieldLabel(id, labelKey)) + "</span><span class=\"lab-inline\"><input data-field=\"" + key + "\" inputmode=\"decimal\" value=\"" + esc(value || "") + "\">" + (suffix ? '<em class="lab-suffix">' + suffix + "</em>" : "") + "</span></label>";
  }
  function ingredientRows(kind, rows) {
    return '<div class="lab-rows" data-rows="' + kind + '">' + (rows || []).map(function (row, index) {
      return '<div class="lab-row" data-row>' +
        '<label class="lab-field"><span>' + esc(ui("name")) + '</span><input data-field="name" value="' + esc(row.name || "") + '"></label>' +
        '<label class="lab-field"><span>' + esc(ui("mass")) + '</span><span class="lab-inline"><input data-field="mass" inputmode="decimal" value="' + esc(row.mass || "") + '">' + unitSelect("unit", row.unit || "kg") + "</span></label>" +
        (kind === "cost" ? '<label class="lab-field"><span>' + esc(ui("price")) + '</span><input data-field="price" inputmode="decimal" value="' + esc(row.price || "") + '"></label>' : "") +
        '<button type="button" class="lab-row-remove" data-lab-action="remove-row" aria-label="' + esc(ui("remove")) + '">×</button></div>';
    }).join("") + '</div><button type="button" class="lab-add" data-lab-action="add-row" data-kind="' + kind + '">+ ' + esc(ui("addIngredient")) + "</button>";
  }

  function fieldsHtml(id, data) {
    if (id === "scaling") {
      return massField(id, "baseMass", "baseUnit", "baseMass", data.baseMass, data.baseUnit) +
        massField(id, "targetMass", "targetUnit", "targetMass", data.targetMass, data.targetUnit) +
        '<h3 class="lab-subhead">' + esc(t(id, "fields").ingredients) + "</h3>" + ingredientRows("scaling", data.ingredients);
    }
    if (id === "mass-fraction") {
      return massField(id, "componentMass", "componentUnit", "componentMass", data.componentMass, data.componentUnit) +
        massField(id, "totalMass", "totalUnit", "totalMass", data.totalMass, data.totalUnit) +
        numberField(id, "targetPercent", "targetPercent", data.targetPercent, "%");
    }
    if (id === "dilution") {
      return massField(id, "solutionMass", "solutionUnit", "solutionMass", data.solutionMass, data.solutionUnit) +
        numberField(id, "initialPercent", "initialPercent", data.initialPercent, "%") +
        massField(id, "solution2Mass", "solution2Unit", "solution2Mass", data.solution2Mass, data.solution2Unit) +
        numberField(id, "secondPercent", "secondPercent", data.secondPercent, "%") +
        massField(id, "addedWater", "addedWaterUnit", "addedWater", data.addedWater, data.addedWaterUnit) +
        numberField(id, "targetPercent", "targetPercent", data.targetPercent, "%");
    }
    if (id === "dry-matter") {
      return massField(id, "productMass", "productUnit", "productMass", data.productMass, data.productUnit) +
        numberField(id, "moisture", "moisture", data.moisture, "%") +
        numberField(id, "targetMoisture", "targetMoisture", data.targetMoisture, "%");
    }
    if (id === "material-balance") {
      return massField(id, "inputs", "inputsUnit", "inputs", data.inputs, data.inputsUnit) +
        massField(id, "additional", "additionalUnit", "additional", data.additional, data.additionalUnit) +
        massField(id, "product", "productUnit", "product", data.product, data.productUnit) +
        massField(id, "waste", "wasteUnit", "waste", data.waste, data.wasteUnit) +
        massField(id, "residual", "residualUnit", "residual", data.residual, data.residualUnit);
    }
    if (id === "yield") {
      return massField(id, "inputMass", "inputUnit", "inputMass", data.inputMass, data.inputUnit) +
        massField(id, "outputMass", "outputUnit", "outputMass", data.outputMass, data.outputUnit) +
        massField(id, "addedMass", "addedUnit", "addedMass", data.addedMass, data.addedUnit);
    }
    if (id === "raw-material") {
      return massField(id, "targetOutput", "targetUnit", "targetOutput", data.targetOutput, data.targetUnit) +
        numberField(id, "yieldPercent", "yieldPercent", data.yieldPercent, "%");
    }
    return '<h3 class="lab-subhead">' + esc(t(id, "fields").ingredients) + "</h3>" + ingredientRows("cost", data.ingredients) +
      numberField(id, "additionalCost", "additionalCost", data.additionalCost, "EUR") +
      massField(id, "outputMass", "outputUnit", "outputMass", data.outputMass, data.outputUnit) +
      numberField(id, "unitCount", "unitCount", data.unitCount, "");
  }

  function pageCalc(id, prefill) {
    var item = byId(id);
    if (!item) return pageNotFound();
    var data = prefill || savedDraft(id) || {};
    return '<div class="science-wrap lab-wrap"><p><a href="#lab">' + esc(ui("back")) + '</a></p><h1 id="scienceTitle">' + esc(t(id, "title")) + "</h1>" +
      '<p class="science-lead">' + esc(t(id, "desc")) + "</p>" +
      '<div class="lab-formula"><strong>' + esc(ui("formula")) + ":</strong> " + esc(t(id, "formula")) + "</div>" +
      '<form id="labForm" class="lab-form" data-calc="' + id + '" novalidate>' + fieldsHtml(id, data) + "</form>" +
      '<div class="lab-actions"><button type="submit" form="labForm" class="btn">' + esc(ui("calculate")) + '</button><button type="button" class="btn ghost" data-lab-action="example">' + esc(ui("example")) + '</button><button type="button" class="btn ghost" data-lab-action="reset">' + esc(ui("reset")) + '</button><button type="button" class="btn ghost" data-lab-action="copy" disabled>' + esc(ui("copy")) + "</button></div>" +
      '<div id="labResult" class="lab-result" aria-live="polite"></div>' +
      '<p class="product-note">' + esc(ui("explanation")) + ": " + esc(t(id, "explanation")) + "</p>" +
      '<p class="product-note">' + esc(ui("assumptions")) + ": " + esc(lang() === "de" ? "Die Rechner dienen der Schätzung und ersetzen keine Produktionsvorschriften oder Sicherheitsentscheidungen." : "Калькуляторы предназначены для оценки и планирования и не заменяют производственные регламенты и решения о безопасности.") + "</p></div>";
  }

  function fieldOf(key) { return document.querySelector('[data-field="' + key + '"]'); }
  function readField(key) { var el = fieldOf(key); return el ? el.value : ""; }
  function fail(error, input) { throw { code: error.code, input: input }; }
  function readMass(key, unitKey, optional) {
    var raw = readField(key);
    if (raw === "" && optional) return null;
    if (raw === "") fail({ code: "required" }, fieldOf(key));
    var unit = document.querySelector('[data-unit="' + unitKey + '"]');
    var checked = F.validateMass(raw, unit ? unit.value : "kg");
    if (!checked.ok) fail(checked, fieldOf(key));
    return checked.value;
  }
  function readPercent(key, optional) {
    var raw = readField(key);
    if (raw === "" && optional) return null;
    if (raw === "") fail({ code: "required" }, fieldOf(key));
    var checked = F.validatePercent(raw);
    if (!checked.ok) fail(checked, fieldOf(key));
    return checked.value;
  }
  function readMoney(key, optional) {
    var raw = readField(key);
    if (raw === "" && optional) return 0;
    if (raw === "") fail({ code: "required" }, fieldOf(key));
    var checked = F.validateMoney(raw);
    if (!checked.ok) fail(checked, fieldOf(key));
    return checked.value;
  }
  function ingredientData(kind) {
    var box = document.querySelector('[data-rows="' + kind + '"]');
    return Array.prototype.slice.call(box ? box.querySelectorAll("[data-row]") : []).map(function (row) {
      var name = row.querySelector('[data-field="name"]').value;
      var massRaw = row.querySelector('[data-field="mass"]').value;
      var unit = row.querySelector('[data-unit="unit"]').value;
      var mass = F.validateMass(massRaw, unit);
      if (!mass.ok) fail(mass, row.querySelector('[data-field="mass"]'));
      var item = { name: name, mass: mass.value };
      if (kind === "cost") {
        var price = F.validateMoney(row.querySelector('[data-field="price"]').value);
        if (!price.ok) fail(price, row.querySelector('[data-field="price"]'));
        item.pricePerKg = price.value;
      }
      return item;
    });
  }

  function rows(result, labels) {
    return result.map(function (row) { return '<div class="lab-result-row"><span>' + esc(row[0]) + "</span><strong>" + esc(row[1]) + "</strong></div>"; }).join("");
  }
  function massText(kg) { return F.formatMass(kg, lang(), 3); }
  function money(value) { return F.formatNumber(value, lang(), 2) + " " + ui("currency"); }

  function compute(id) {
    var L = ui("resultLabels");
    var result;
    try {
      if (id === "scaling") {
        var base = readMass("baseMass", "baseUnit");
        var target = readMass("targetMass", "targetUnit");
        var items = ingredientData("scaling");
        if (!items.length) throw { code: "no_ingredients" };
        result = M.scaleRecipe(base, target, items);
        var warnings = Math.abs(result.baseMismatch) > 1e-6 ? [ui("warnings").baseMismatch.replace("{value}", massText(Math.abs(result.baseMismatch)))] : [];
        return { title: t(id, "title"), warnings: warnings, rows: [[L.factor, F.formatNumber(result.factor, lang(), 4)], [L.total, massText(result.total)], [L.target, massText(result.target)], [L.difference, massText(result.difference)]].concat(result.rows.map(function (row) { return [row.name || ui("ingredient"), massText(row.mass)]; })) };
      }
      if (id === "mass-fraction") {
        var total = readMass("totalMass", "totalUnit");
        var out = [];
        var component = readMass("componentMass", "componentUnit", true);
        if (component != null && component > total) fail({ code: "component_exceeds_total" }, fieldOf("componentMass"));
        if (component != null) { var fraction = M.massFraction(component, total); out.push([L.percent, F.formatNumber(fraction.percent, lang(), 3) + " %"]); }
        var targetPercent = readPercent("targetPercent", true);
        if (targetPercent != null) { var reverse = M.massForFraction(targetPercent, total); out.push([L.reverseMass, massText(reverse.componentMass)]); }
        if (!out.length) throw { code: "required" };
        return { title: t(id, "title"), rows: out };
      }
      if (id === "dilution") {
        var solution = readMass("solutionMass", "solutionUnit");
        var initial = readPercent("initialPercent");
        var water = readMass("addedWater", "addedWaterUnit", true) || 0;
        var second = readMass("solution2Mass", "solution2Unit", true);
        var secondPercent = readPercent("secondPercent", true);
        var out = [], warnings = [];
        var baseMass = solution, basePercent = initial;
        if (second != null && secondPercent != null) {
          var mixed = M.mixSolutions(solution, initial, second, secondPercent);
          baseMass = mixed.totalMass; basePercent = mixed.percent;
          out.push([L.finalPercent, F.formatNumber(mixed.percent, lang(), 3) + " %"], [L.soluteMass, massText(mixed.soluteMass)], [L.totalMass, massText(mixed.totalMass)]);
        } else if ((second == null) !== (secondPercent == null)) {
          warnings.push(ui("warnings").secondSolutionPartial);
        }
        if (water > 0) { var diluted = M.dilutedConcentration(baseMass, basePercent, water); out.push([L.finalPercent, F.formatNumber(diluted.percent, lang(), 3) + " %"], [L.totalMass, massText(diluted.totalMass)]); }
        var target = readPercent("targetPercent", true);
        if (target != null) { var need = M.waterToReachConcentration(baseMass, basePercent, target); out.push([L.waterNeeded, massText(need.waterMass)], [L.finalMass, massText(need.finalMass)]); }
        if (!out.length) throw { code: "required" };
        return { title: t(id, "title"), warnings: warnings, rows: out };
      }
      if (id === "dry-matter") {
        var product = readMass("productMass", "productUnit");
        var moisture = readPercent("moisture");
        var base = M.dryMatter(product, moisture);
        var out = [[L.dryMass, massText(base.dryMass)], [L.waterMass, massText(base.waterMass)], [L.dryPercent, F.formatNumber(base.dryPercent, lang(), 2) + " %"]];
        var targetMoisture = readPercent("targetMoisture", true);
        if (targetMoisture != null) { var removed = M.massAfterWaterRemoval(product, moisture, targetMoisture); out.push([L.finalMass, massText(removed.finalMass)], [L.removedWater, massText(removed.removedWater)]); }
        return { title: t(id, "title"), rows: out };
      }
      if (id === "material-balance") {
        var balance = M.materialBalance({
          inputs: [{ mass: readMass("inputs", "inputsUnit") }],
          additional: [{ mass: readMass("additional", "additionalUnit", true) || 0 }],
          product: [{ mass: readMass("product", "productUnit", true) || 0 }],
          waste: [{ mass: readMass("waste", "wasteUnit", true) || 0 }],
          residual: [{ mass: readMass("residual", "residualUnit", true) || 0 }]
        });
        return { title: t(id, "title"), rows: [[L.totalIn, massText(balance.totalIn)], [L.totalOut, massText(balance.totalOut)], [L.difference, massText(balance.difference)], [L.unexplained, massText(balance.unexplained)], [L.balanced, balance.balanced ? L.balancedYes : L.balancedNo]] };
      }
      if (id === "yield") {
        var input = readMass("inputMass", "inputUnit");
        var output = readMass("outputMass", "outputUnit");
        var added = readMass("addedMass", "addedUnit", true) || 0;
        var y = M.yieldAndLoss(input, output, added);
        var warnings = y.exceedsInput ? [ui("warnings").yieldExceeds] : [];
        return { title: t(id, "title"), warnings: warnings, rows: [[L.totalIn, massText(y.totalIn)], [L.yieldPercent, F.formatNumber(y.yieldPercent, lang(), 2) + " %"], [L.difference, massText(y.difference)], [L.added, massText(y.addedMass)]] };
      }
      if (id === "raw-material") {
        var target2 = readMass("targetOutput", "targetUnit");
        var yp = readPercent("yieldPercent");
        var need = M.rawMaterialNeed(target2, yp);
        return { title: t(id, "title"), rows: [[L.inputMass, massText(need.inputMass)], [L.losses, massText(need.losses)], [L.yieldPercent, F.formatNumber(need.yieldPercent, lang(), 2) + " %"]] };
      }
      var ingredients = ingredientData("cost");
      if (!ingredients.length) throw { code: "no_ingredients" };
      var additional = readMoney("additionalCost", true);
      var outputMass = readMass("outputMass", "outputUnit");
      var unitsRaw = readField("unitCount");
      var unitCount = unitsRaw === "" ? null : F.validateNumber(F.parseNumber(unitsRaw), { min: 1, integer: true, code: unitsRaw.trim() === "" ? "required" : "unit_count_integer" });
      if (unitCount && !unitCount.ok) fail({ code: unitCount.code === "not_integer" ? "unit_count_integer" : unitCount.code }, fieldOf("unitCount"));
      var c = M.cost(ingredients, additional, outputMass, unitCount ? unitCount.value : null);
      var resultRows = [[L.materialCost, money(c.materialCost)], [L.additionalCost, money(c.additionalCost)], [L.totalCost, money(c.totalCost)], [L.costPerKg, money(c.costPerKg)]];
      if (c.costPerUnit != null) resultRows.push([L.costPerUnit, money(c.costPerUnit)]);
      return { title: t(id, "title"), rows: resultRows };
    } catch (error) {
      var code = error && error.code ? error.code : "calc_error";
      renderError(errorText(code), error && error.input);
      return null;
    }
  }

  function clearFieldError() {
    var note = document.getElementById("labFieldError");
    if (note) note.remove();
    document.querySelectorAll("#labForm [aria-invalid]").forEach(function (input) { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); });
  }
  function clearResult() {
    clearFieldError();
    var box = document.getElementById("labResult");
    if (box) { box.className = "lab-result"; box.innerHTML = ""; delete box.dataset.copy; }
    var copy = document.querySelector('[data-lab-action="copy"]');
    if (copy) copy.disabled = true;
  }
  function collectDraft(id) {
    var form = document.getElementById("labForm");
    if (!form) return null;
    var data = {};
    form.querySelectorAll("[data-field]").forEach(function (input) { data[input.getAttribute("data-field")] = input.value; });
    form.querySelectorAll("[data-unit]").forEach(function (select) { data[select.getAttribute("data-unit")] = select.value; });
    var rowsBox = form.querySelector("[data-rows]");
    if (rowsBox) {
      data.ingredients = Array.prototype.slice.call(rowsBox.querySelectorAll("[data-row]")).map(function (row) {
        var entry = { name: row.querySelector('[data-field="name"]').value, mass: row.querySelector('[data-field="mass"]').value, unit: row.querySelector('[data-unit="unit"]').value };
        var price = row.querySelector('[data-field="price"]');
        if (price) entry.price = price.value;
        return entry;
      });
    }
    return data;
  }
  function renderError(message, input) {
    var box = document.getElementById("labResult");
    if (!box) return;
    clearFieldError();
    var label = input && input.closest("label");
    if (label) message = label.querySelector("span").textContent + ": " + message;
    box.className = "lab-result lab-error";
    box.innerHTML = "<strong>" + esc(ui("errorTitle")) + "</strong><p>" + esc(message) + "</p>";
    // The message stands by the field, where the reader is; the result box below may be off screen.
    if (!label) return void box.scrollIntoView({ block: "nearest" });
    label.insertAdjacentHTML("afterend", '<p class="lab-field-error" id="labFieldError">' + esc(message) + "</p>");
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", "labFieldError");
    input.focus();
  }
  function renderResult(result) {
    var box = document.getElementById("labResult");
    if (!box) return;
    clearFieldError();
    box.className = "lab-result lab-success";
    box.innerHTML = "<h2>" + esc(ui("result")) + "</h2>" + (result.warnings && result.warnings.length ? result.warnings.map(function (warning) { return '<p class="lab-warning">' + esc(warning) + "</p>"; }).join("") : "") + rows(result.rows) + '<p class="product-note">' + esc(ui("explanation")) + ": " + esc(t(document.getElementById("labForm").getAttribute("data-calc"), "explanation")) + "</p>";
    var copy = document.querySelector('[data-lab-action="copy"]');
    if (copy) copy.disabled = false;
    box.dataset.copy = (result.warnings || []).concat(result.rows.map(function (row) { return row[0] + ": " + row[1]; })).join("\n");
  }

  function pageHome() {
    var recentIds = recent();
    var recentHtml = recentIds.length ? '<section class="lab-recent"><h2>' + esc(ui("recent")) + '</h2><ul class="science-quick">' + recentIds.map(function (id) { var item = byId(id); return '<li><a href="#lab/' + esc(id) + '">' + esc(t(id, "title")) + "</a></li>"; }).join("") + "</ul></section>" : '<p class="science-source">' + esc(ui("recentEmpty")) + "</p>";
    var list = CATALOG.filter(function (item) {
      if (state.category !== "all" && item.category !== state.category) return false;
      var q = state.q.toLowerCase().trim();
      return !q || (t(item.id, "title") + " " + t(item.id, "desc")).toLowerCase().indexOf(q) !== -1;
    });
    var chips = '<button type="button" class="chip ' + (state.category === "all" ? "active" : "") + '" data-lab-cat="all">' + esc(ui("all")) + "</button>" + CATS.map(function (cat) {
      return '<button type="button" class="chip ' + (state.category === cat.key ? "active" : "") + '" data-lab-cat="' + cat.key + '">' + esc(cat[lang()]) + "</button>";
    }).join("");
    return '<div class="science-wrap lab-wrap"><h1 id="scienceTitle">' + esc(ui("title")) + '</h1><p class="science-lead">' + esc(ui("subtitle")) + "</p>" +
      '<form class="science-search" data-lab-search><label for="labSearch">' + esc(ui("search")) + '</label><input id="labSearch" type="search" value="' + esc(state.q) + '" placeholder="' + esc(lang() === "de" ? "Skalierung, Kosten, Trockenmasse" : "масштабирование, себестоимость, сухое вещество") + '"><button type="submit">' + esc(lang() === "de" ? "Suchen" : "Найти") + "</button></form>" +
      '<div class="tech-filters">' + chips + "</div>" + recentHtml +
      '<section><h2>' + esc(ui("calculators")) + " (" + CATALOG.length + ")</h2>" +
      (list.length ? '<div class="science-grid">' + list.map(function (item) {
        return '<article class="science-card lab-card"><p class="science-e">' + esc(catName(item.category)) + '</p><h3><a href="#lab/' + esc(item.id) + '">' + esc(t(item.id, "title")) + "</a></h3><p>" + esc(t(item.id, "desc")) + "</p></article>";
      }).join("") + "</div>" : '<p class="science-empty">' + esc(ui("noResults")) + '</p><p class="science-empty-actions"><button type="button" class="btn ghost" data-lab-showall>' + esc(lang() === "de" ? "Alles anzeigen" : "Показать всё") + "</button></p>") + "</section></div>";
  }

  function pageNotFound() {
    return '<div class="science-wrap lab-wrap"><p><a href="#lab">' + esc(ui("back")) + '</a></p><h1 id="scienceTitle">' + esc(ui("notFoundTitle")) + "</h1><p>" + esc(ui("notFoundText")) + '</p><p><a class="btn" href="#lab">' + esc(ui("toHome")) + "</a></p></div>";
  }

  function route() {
    var hash = location.hash || "";
    if (hash === "#lab" || hash === "#lab/") return { name: "home" };
    var detail = hash.match(/^#lab\/([a-z0-9-]+)\/?$/);
    if (detail) return byId(detail[1]) ? { name: "calc", id: detail[1] } : { name: "notfound" };
    return handles(hash) ? { name: "notfound" } : null;
  }

  function render() {
    var page = document.getElementById("sciencePage");
    var current = route();
    if (!page || !current) return;
    page.innerHTML = current.name === "home" ? pageHome() : current.name === "calc" ? pageCalc(current.id) : pageNotFound();
    page.hidden = false;
    document.body.classList.add("science-mode");
    var heading = page.querySelector("h1");
    if (heading) { heading.setAttribute("tabindex", "-1"); page.setAttribute("aria-label", heading.textContent); if (!document.documentElement.classList.contains("first-route")) heading.focus(); }
    document.title = (current.name === "home" ? ui("title") : current.name === "calc" ? t(current.id, "title") : ui("notFoundTitle")) + " · MELORA";
  }

  function handles(hash) { return /^#lab(\/|$)/.test(hash || ""); }

  document.addEventListener("input", function (event) {
    var form = document.getElementById("labForm");
    if (!form || !form.contains(event.target)) return;
    clearResult();
    saveDraft(form.getAttribute("data-calc"), collectDraft(form.getAttribute("data-calc")));
  });
  document.addEventListener("change", function (event) {
    var form = document.getElementById("labForm");
    if (!form || !form.contains(event.target)) return;
    clearResult();
    saveDraft(form.getAttribute("data-calc"), collectDraft(form.getAttribute("data-calc")));
  });
  document.addEventListener("submit", function (event) {
    if (event.target.matches("[data-lab-search]")) {
      event.preventDefault();
      var input = event.target.querySelector("input");
      state.q = input ? input.value : "";
      save(); render(); return;
    }
    if (event.target.id === "labForm") {
      event.preventDefault();
      var id = event.target.getAttribute("data-calc");
      var result = compute(id);
      if (result) { pushRecent(id); renderResult(result); }
    }
  });
  document.addEventListener("click", function (event) {
    var cat = event.target.closest && event.target.closest("[data-lab-cat]");
    if (cat) { state.category = cat.getAttribute("data-lab-cat"); save(); render(); return; }
    var action = event.target.closest && event.target.closest("[data-lab-action]");
    if (!action) return;
    var kind = action.getAttribute("data-lab-action");
    if (kind === "add-row") {
      var box = document.querySelector('[data-rows="' + action.getAttribute("data-kind") + '"]');
      if (box) box.insertAdjacentHTML("beforeend", '<div class="lab-row" data-row><label class="lab-field"><span>' + esc(ui("name")) + '</span><input data-field="name"></label><label class="lab-field"><span>' + esc(ui("mass")) + '</span><span class="lab-inline"><input data-field="mass" inputmode="decimal">' + unitSelect("unit", "kg") + '</span></label>' + (action.getAttribute("data-kind") === "cost" ? '<label class="lab-field"><span>' + esc(ui("price")) + '</span><input data-field="price" inputmode="decimal"></label>' : "") + '<button type="button" class="lab-row-remove" data-lab-action="remove-row" aria-label="' + esc(ui("remove")) + '">×</button></div>');
      if (box) {
        var addForm = document.getElementById("labForm");
        clearResult();
        saveDraft(addForm.dataset.calc, collectDraft(addForm.dataset.calc));
        box.lastElementChild?.querySelector("input")?.focus();
      }
      return;
    }
    if (kind === "remove-row") {
      var row = action.closest("[data-row]");
      if (row) {
        var rowForm = document.getElementById("labForm");
        var focus = row.nextElementSibling?.querySelector("input") || row.previousElementSibling?.querySelector("input") || rowForm.querySelector('[data-lab-action="add-row"]');
        row.remove();
        clearResult();
        saveDraft(rowForm.dataset.calc, collectDraft(rowForm.dataset.calc));
        focus?.focus();
      }
      return;
    }
    var formId = document.getElementById("labForm");
    if (!formId) return;
    var calc = formId.getAttribute("data-calc");
    if (kind === "example") { pushRecent(calc); clearDraft(calc); render(); fillExample(calc); saveDraft(calc, collectDraft(calc)); return; }
    if (kind === "reset") { clearDraft(calc); render(); return; }
    if (kind === "copy") {
      var box = document.getElementById("labResult");
      var text = box && box.dataset.copy ? box.dataset.copy : "";
      if (!text) return;
      var done = function () { action.textContent = ui("copied"); setTimeout(function () { action.textContent = ui("copy"); }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      else { fallbackCopy(text); done(); }
    }
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest || !event.target.closest("[data-lab-showall]")) return;
    state.q = ""; state.category = "all"; save(); render();
    document.getElementById("labSearch")?.focus();
  });
  // A language change redraws the page: calculate again, so that the result does not vanish.
  window.addEventListener("meloralab:account-language", function () {
    if (!document.querySelector("#labResult.lab-success")) return;
    setTimeout(function () {
      var form = document.getElementById("labForm");
      var result = form && compute(form.dataset.calc);
      if (result) renderResult(result);
    }, 0);
  }, true);
  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text; area.setAttribute("readonly", "");
    area.style.position = "fixed"; area.style.opacity = "0";
    document.body.appendChild(area); area.select();
    try { document.execCommand("copy"); } catch (error) { /* ignore */ }
    area.remove();
  }
  function fillExample(id) {
    var form = document.getElementById("labForm");
    if (!form) return;
    var data = EXAMPLES[id] || {};
    Object.keys(data).forEach(function (key) {
      if (key === "ingredients") return;
      var input = form.querySelector('[data-field="' + key + '"]');
      if (input) input.value = data[key];
      var unit = form.querySelector('[data-unit="' + key + '"]');
      if (unit) unit.value = data[key];
    });
    if (data.ingredients) {
      var box = form.querySelector('[data-rows]');
      if (box) {
        box.innerHTML = "";
        var kind = box.getAttribute("data-rows");
        data.ingredients.forEach(function (row) {
          box.insertAdjacentHTML("beforeend", '<div class="lab-row" data-row><label class="lab-field"><span>' + esc(ui("name")) + '</span><input data-field="name" value="' + esc(row.name?.[lang()] ?? (row.name || "")) + '"></label><label class="lab-field"><span>' + esc(ui("mass")) + '</span><span class="lab-inline"><input data-field="mass" inputmode="decimal" value="' + esc(row.mass || "") + '">' + unitSelect("unit", row.unit || "kg") + '</span></label>' + (kind === "cost" ? '<label class="lab-field"><span>' + esc(ui("price")) + '</span><input data-field="price" inputmode="decimal" value="' + esc(row.price || "") + '"></label>' : "") + '<button type="button" class="lab-row-remove" data-lab-action="remove-row" aria-label="' + esc(ui("remove")) + '">×</button></div>');
        });
      }
    }
  }

  window.MeloraLab = { data: CATALOG, handles: handles, render: render, route: route };
})();
