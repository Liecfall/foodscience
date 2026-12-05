/* Nutrient Explorer: filter, rank and compare micronutrients on 100 g basis. */
(function () {
  "use strict";

  var LABELS = {
    ru: {
      title: "Nutrient Explorer",
      hint: "Выберите нутриент, отсортируйте продукты и сравните до трёх из них. Значения — на 100 г.",
      nutrient: "Нутриент",
      onlyData: "Только с данными",
      sort: "Сортировка",
      desc: "По убыванию",
      asc: "По возрастанию",
      unknown: "Нет данных",
      compareTitle: "Сравнение",
      compareHint: "Отметьте до трёх продуктов в списке.",
      sources: "Источники",
      extended: "Расширенные данные",
      empty: "Нет продуктов с этим нутриентом.",
      per100: "на 100 г",
      search: "Найти продукт",
      noData: "Нет данных",
      allRows: "Все строки сравнения",
      bls: "BLS 4.0",
      usda: "USDA"
    },
    de: {
      title: "Nutrient Explorer",
      hint: "Nährstoff wählen, Produkte sortieren und bis zu drei vergleichen. Werte pro 100 g.",
      nutrient: "Nährstoff",
      onlyData: "Nur mit Daten",
      sort: "Sortierung",
      desc: "Absteigend",
      asc: "Aufsteigend",
      unknown: "Keine Daten",
      compareTitle: "Vergleich",
      compareHint: "Bis zu drei Produkte in der Liste markieren.",
      sources: "Quellen",
      extended: "Erweiterte Daten",
      empty: "Keine Produkte mit diesem Nährstoff.",
      per100: "pro 100 g",
      search: "Produkt suchen",
      noData: "Keine Daten",
      allRows: "Alle Vergleichszeilen",
      bls: "BLS 4.0",
      usda: "USDA"
    }
  };

  function labels(lang) { return LABELS[lang === "de" ? "de" : "ru"]; }

  function nutrientEntries() {
    var data = window.MELORA_NUTRIENTS || {};
    var out = [];
    var seen = {};
    for (var id in data) {
      var groups = data[id].groups || {};
      ["vitamins", "minerals", "fattyAcids", "other"].forEach(function (group) {
        var rows = groups[group] || {};
        for (var key in rows) {
          if (seen[group + "." + key]) continue;
          seen[group + "." + key] = true;
          out.push({ key: key, unit: rows[key].unit, group: group });
        }
      });
    }
    return out;
  }

  function valueOf(entry, key) {
    if (!entry) return null;
    var groups = entry.groups || {};
    for (var group in groups) {
      if (groups[group] && groups[group][key]) return groups[group][key];
    }
    return null;
  }

  function productName(food, lang) {
    return lang === "de" ? (food.de || food.ru) : (food.ru || food.de);
  }

  function sourceLabel(entry, lang) {
    if (!entry || !entry.source) return "";
    var source = entry.source;
    if (source.provider === "Max Rubner-Institut") return labels(lang).bls;
    return labels(lang).usda;
  }

  /* Pure: rank products for one nutrient. Unknown values never count as zero. */
  function ranking(foods, key, options) {
    options = options || {};
    var lang = options.lang;
    var onlyData = options.onlyData !== false;
    var direction = options.direction === "asc" ? 1 : -1;
    var rows = foods.map(function (food) {
      var entry = (window.MELORA_NUTRIENTS || {})[food.id];
      var nutrient = valueOf(entry, key);
      return {
        id: food.id,
        name: productName(food, lang),
        value: nutrient ? nutrient.value : null,
        unit: nutrient ? nutrient.unit : null,
        source: sourceLabel(entry, lang),
        hasData: Boolean(nutrient)
      };
    }).filter(function (row) { return onlyData ? row.hasData : true; });
    rows.sort(function (a, b) {
      if (a.value === null && b.value === null) return a.name.localeCompare(b.name, lang);
      if (a.value === null) return 1;
      if (b.value === null) return -1;
      if (a.value === b.value) return a.name.localeCompare(b.name, lang);
      return (a.value - b.value) * direction;
    });
    return rows;
  }

  /* Pure: matrix for up to three selected products. */
  function comparison(foods, ids, lang) {
    var selected = foods.filter(function (food) { return ids.indexOf(food.id) !== -1; });
    if (selected.length < 2) return null;
    var keys = [];
    selected.forEach(function (food) {
      var entry = (window.MELORA_NUTRIENTS || {})[food.id];
      if (!entry) return;
      ["vitamins", "minerals", "fattyAcids"].forEach(function (group) {
        Object.keys(entry.groups[group] || {}).forEach(function (key) {
          if (keys.indexOf(key) === -1) keys.push(key);
        });
      });
    });
    return {
      products: selected.map(function (food) { return { id: food.id, name: productName(food, lang) }; }),
      rows: keys.map(function (key) {
        return {
          key: key,
          cells: selected.map(function (food) {
            var value = valueOf((window.MELORA_NUTRIENTS || {})[food.id], key);
            return value ? { value: value.value, unit: value.unit } : null;
          })
        };
      })
    };
  }

  function format(value, unit) {
    if (value === null || value === undefined) return "";
    var text = Number(value).toLocaleString(undefined, { maximumFractionDigits: 4 });
    return text + " " + unit;
  }

  var state = { key: null, direction: "desc", onlyData: true, compare: [], search: "", ctx: null };

  function ensureShell() {
    var existing = document.getElementById("nutrientExplorer");
    if (existing) return existing;
    var products = document.getElementById("products");
    if (!products || !products.parentNode) return null;
    var shell = document.createElement("details");
    shell.id = "nutrientExplorer";
    shell.className = "nutrient-explorer";
    shell.setAttribute("aria-labelledby", "nutrientExplorerTitle");
    shell.innerHTML =
      '<summary class="ne-summary">' +
      '<svg class="ne-summary-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="3" y="10" width="5" height="11" rx="2"/><rect x="9.5" y="3" width="5" height="18" rx="2"/><rect x="16" y="7" width="5" height="14" rx="2"/></svg>' +
      '<span id="nutrientExplorerTitle"></span>' +
      '<svg class="ne-summary-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>' +
      '</summary><div class="ne-content"><p class="ne-hint"></p>' +
      '<div class="ne-controls">' +
      '<label class="ne-field"><span class="ne-label"></span><select id="neNutrient"></select></label>' +
      '<label class="ne-field"><span class="ne-label"></span><input type="search" id="neSearch" autocomplete="off"></label>' +
      '<label class="ne-field ne-check"><input type="checkbox" id="neOnlyData" checked><span class="ne-label"></span></label>' +
      '<label class="ne-field"><span class="ne-label"></span><select id="neSort"><option value="desc"></option><option value="asc"></option></select></label>' +
      '</div>' +
      '<ol class="ne-ranking" id="neRanking"></ol>' +
      '<div class="ne-compare" id="neCompare"></div></div>';
    shell.addEventListener("toggle", function () {
      if (shell.open) refresh();
    });
    products.parentNode.insertBefore(shell, products);
    return shell;
  }

  function refresh(ctx) {
    var contextChanged = !ctx || ctx !== state.ctx;
    if (ctx) state.ctx = ctx;
    var current = state.ctx;
    if (!current) return;
    var text = labels(current.lang);
    var existing = document.getElementById("nutrientExplorer");
    var shell = existing || ensureShell();
    if (!shell || (existing && !contextChanged)) return;
    shell.querySelector("#nutrientExplorerTitle").textContent = text.title;
    // No ranking, options or comparison DOM work when the disclosure is collapsed.
    if (!shell.open) return;
    shell.querySelector(".ne-hint").textContent = text.hint;
    var select = document.getElementById("neNutrient");
    var options = nutrientEntries();
    if (!state.key || !options.some(function (item) { return item.key === state.key; })) {
      state.key = options.some(function (item) { return item.key === "vitaminC"; }) ? "vitaminC" : (options[0] && options[0].key);
    }
    select.innerHTML = options.map(function (item) {
      return '<option value="' + item.key + '">' + (current.nameOf ? current.nameOf(item.key) : item.key) + "</option>";
    }).join("");
    select.value = state.key;
    var fields = shell.querySelectorAll(".ne-label");
    fields[0].textContent = text.nutrient;
    fields[1].textContent = text.search;
    fields[2].textContent = text.onlyData;
    fields[3].textContent = text.sort;
    var searchInput = document.getElementById("neSearch");
    searchInput.placeholder = text.search;
    searchInput.value = state.search;
    document.getElementById("neOnlyData").checked = state.onlyData;
    var sort = document.getElementById("neSort");
    sort.options[0].textContent = text.desc;
    sort.options[1].textContent = text.asc;
    sort.value = state.direction;
    renderRanking(text);
  }

  function renderRanking(text) {
    var ctx = state.ctx;
    var rows = ranking(ctx.data, state.key, { lang: ctx.lang, onlyData: state.onlyData, direction: state.direction });
    if (state.search) {
      var needle = state.search.toLowerCase();
      var matching = new Set(ctx.data.filter(function (food) {
        return [food.ru, food.de].some(function (name) { return (name || "").toLowerCase().includes(needle); });
      }).map(function (food) { return food.id; }));
      rows = rows.filter(function (row) { return matching.has(row.id); });
    }
    var list = document.getElementById("neRanking");
    if (!ctx.data.length || !rows.length) {
      list.innerHTML = '<li class="ne-empty">' + text.empty + "</li>";
      renderCompare(text);
      return;
    }
    var visible = state.search ? rows.slice(0, 50) : rows.slice(0, 12);
    list.innerHTML = visible.map(function (row) {
      var checked = state.compare.indexOf(row.id) !== -1;
      return '<li class="ne-row" data-id="' + row.id + '">' +
        '<label class="ne-pick"><input type="checkbox" class="ne-compare-toggle" data-id="' + row.id + '"' + (checked ? " checked" : "") + ' aria-label="' + row.name + '"></label>' +
        '<a class="ne-name" href="#product/' + encodeURIComponent(row.id) + '">' + row.name + "</a>" +
        '<span class="ne-value">' + (row.hasData ? format(row.value, row.unit) : text.unknown) + "</span>" +
        '<span class="ne-source">' + row.source + "</span></li>";
    }).join("");
    renderCompare(text);
  }

  function renderCompare(text) {
    var box = document.getElementById("neCompare");
    var matrix = comparison(state.ctx.data, state.compare, state.ctx.lang);
    if (!matrix) {
      box.innerHTML = '<h3>' + text.compareTitle + '</h3><p class="ne-hint">' + text.compareHint + "</p>";
      return;
    }
    var head = matrix.products.map(function (product) { return "<th scope=\"col\">" + product.name + "</th>"; }).join("");
    var body = matrix.rows.map(function (row) {
      var label = state.ctx.nameOf ? state.ctx.nameOf(row.key) : row.key;
      var cells = row.cells.map(function (cell) {
        return "<td>" + (cell ? format(cell.value, cell.unit) : text.unknown) + "</td>";
      }).join("");
      return "<tr><th scope=\"row\">" + label + "</th>" + cells + "</tr>";
    }).join("");
    box.innerHTML = '<h3>' + text.compareTitle + '</h3><table class="ne-table"><thead><tr><th scope="col"></th>' + head + "</tr></thead><tbody>" + body + "</tbody></table>";
  }

  function bind() {
    document.addEventListener("input", function (event) {
      if (event.target && event.target.id === "neSearch") {
        state.search = event.target.value.trim();
        renderRanking(labels(state.ctx.lang));
      }
    });
    document.addEventListener("change", function (event) {
      var target = event.target;
      if (!target || !target.id && !target.classList.contains("ne-compare-toggle")) return;
      if (target.id === "neNutrient") { state.key = target.value; renderRanking(labels(state.ctx.lang)); }
      if (target.id === "neSort") { state.direction = target.value; renderRanking(labels(state.ctx.lang)); }
      if (target.id === "neOnlyData") { state.onlyData = target.checked; renderRanking(labels(state.ctx.lang)); }
      if (target.classList.contains("ne-compare-toggle")) {
        var id = target.getAttribute("data-id");
        var index = state.compare.indexOf(id);
        if (target.checked && index === -1) state.compare.push(id);
        if (!target.checked && index !== -1) state.compare.splice(index, 1);
        if (state.compare.length > 3) { state.compare.shift(); }
        renderRanking(labels(state.ctx.lang));
        // Recreated rows must not drop keyboard focus.
        var replacement = Array.from(document.querySelectorAll(".ne-compare-toggle")).find(function (node) { return node.dataset.id === id; });
        if (replacement) replacement.focus({ preventScroll: true });
      }
    });
  }

  bind();
  window.MeloraNutrientExplorer = {
    ranking: ranking,
    comparison: comparison,
    format: format,
    nutrientEntries: nutrientEntries,
    valueOf: valueOf,
    refresh: refresh
  };
})();
