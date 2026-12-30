/* MELORA Science UI: food technology list, articles, comparison and glossary. */
(function () {
  "use strict";
  var LOGIC = window.MeloraTechnologyLogic || {};
  var TECH = LOGIC.technologies || [];
  var GLOSSARY = LOGIC.glossary || [];
  var CATS = window.MELORA_TECH_CATEGORIES || [];
  var ARTICLES = window.MELORA_ARTICLES || {};
  var KEY = "melora-science-tech-v1";
  var state = { q: "", category: "all", compareA: "pasteurisation", compareB: "sterilisation", glossaryQ: "" };
  try { Object.assign(state, JSON.parse(sessionStorage.getItem(KEY) || "{}")); } catch (error) { /* ignore */ }

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* ignore */ } }
  function lang() { return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function tr(ru, de) { return lang() === "de" ? de : ru; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function catName(key) {
    var cat = CATS.find(function (item) { return item.key === key; });
    return cat ? cat[lang()] : key;
  }
  function byId(id) { return TECH.find(function (item) { return item.id === id; }); }
  function relatedLinks(ids) {
    return (ids || []).map(function (id) {
      var item = byId(id);
      return item ? '<a class="tech-related-link" href="#science/technology/' + esc(item.id) + '">' + esc(item.names[lang()]) + "</a>" : "";
    }).join("");
  }

  function day(iso) { return String(iso).split("-").reverse().join("."); }
  function statusText(value) { return value === "checked" ? tr("проверено", "geprüft") : value; }
  function sourceItems(sources) {
    return sources.map(function (source) {
      return '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.title) + "</a>" + (source.publisher ? "<br><small>" + esc(source.publisher) + "</small>" : "") + "</li>";
    }).join("");
  }
  function articleText(article, tag) {
    return (article ? article[lang()] : []).map(function (part) {
      return "<" + tag + ">" + esc(part[0]) + "</" + tag + "><p>" + esc(part[1]) + "</p>";
    }).join("");
  }
  function glossaryCard(term) {
    var article = ARTICLES["glossary/" + term.id];
    var more = article ? '<details class="glossary-more"><summary>' + esc(tr("Подробнее", "Mehr dazu")) + "</summary>" + articleText(article, "h4") +
      "<h4>" + esc(tr("Источники", "Quellen")) + '</h4><ul class="science-sources">' + sourceItems(article.sources) + "</ul></details>" : "";
    return '<article class="science-card glossary-card"><h3>' + esc(term[lang()]) + "</h3><p>" + esc(term.definition[lang()]) + "</p>" + more + '<p class="tech-related">' + relatedLinks(term.related) + "</p></article>";
  }

  /* Original SVG diagram per process, built from its own stages. */
  function diagram(item) {
    var stages = item.stages || [];
    var width = 60 + stages.length * 190;
    var height = 170;
    var boxes = stages.map(function (stage, index) {
      var x = 30 + index * 190;
      var text = stage[lang()];
      var words = text.split(" ");
      var lines = [];
      var line = "";
      words.forEach(function (word) {
        if ((line + " " + word).trim().length > 24) { lines.push(line.trim()); line = word; } else { line += " " + word; }
      });
      if (line.trim()) lines.push(line.trim());
      var label = lines.slice(0, 3).map(function (row, lineIndex) {
        return '<tspan x="' + (x + 80) + '" dy="' + (lineIndex === 0 ? 0 : 16) + '">' + esc(row) + "</tspan>";
      }).join("");
      var arrow = index < stages.length - 1 ? '<path d="M' + (x + 168) + ' 85 L' + (x + 186) + ' 85" stroke="#244B3C" stroke-width="2" marker-end="url(#arrow)"/>' : "";
      return '<g><rect x="' + x + '" y="55" width="160" height="60" rx="12" fill="#FFFFFF" stroke="#DDE3DD"/>' +
        '<text x="' + (x + 80) + '" y="' + (lines.length > 1 ? 78 : 90) + '" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#202723">' + label + "</text>" + arrow + "</g>";
    }).join("");
    return '<svg class="tech-diagram" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="' + esc(item.names[lang()]) + ': ' + esc(tr("схема процесса", "Prozessschema")) + '" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#244B3C"/></marker></defs>' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" fill="#F7F8F5"/>' + boxes + "</svg>";
  }

  function card(item) {
    return '<article class="science-card tech-card"><p class="science-e">' + esc(catName(item.category)) + '</p><h3><a href="#science/technology/' + esc(item.id) + '">' + esc(item.names[lang()]) + "</a></h3><p>" + esc(item.simple[lang()]) + "</p><p class=\"science-source\">" + esc(day(item.checkedAt)) + "</p></article>";
  }

  function pageHome() {
    var base = LOGIC.byCategory(TECH, state.category);
    var list = LOGIC.search(base, state.q, lang());
    var cats = '<button type="button" class="chip' + (state.category === "all" ? " active" : "") + '" data-tech-cat="all">' + esc(tr("Все", "Alle")) + "</button>" + CATS.map(function (cat) {
      return '<button type="button" class="chip' + (state.category === cat.key ? " active" : "") + '" data-tech-cat="' + cat.key + '">' + esc(cat[lang()]) + "</button>";
    }).join("");
    var recommended = ["pasteurisation", "fermentation", "cip"].map(byId).filter(Boolean).map(function (item) {
      return '<li><a href="#science/technology/' + esc(item.id) + '">' + esc(item.names[lang()]) + "</a></li>";
    }).join("");
    return '<div class="science-wrap"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Пищевые технологии", "Lebensmitteltechnologie")) + "</h1>" +
      '<p class="science-lead">' + esc(tr("Как устроены промышленные процессы обработки и сохранения пищевых продуктов. Материалы носят учебный характер и не являются производственными регламентами.", "Wie industrielle Verfahren zur Behandlung und Haltbarmachung von Lebensmitteln funktionieren. Die Inhalte sind didaktisch und keine Produktionsvorschriften.")) + "</p>" +
      '<form class="science-search" data-tech-search><label for="techSearch">' + esc(tr("Поиск по названию или синониму", "Suche nach Name oder Synonym")) + '</label><input id="techSearch" type="search" value="' + esc(state.q) + '" placeholder="' + esc(tr("пастеризация, ферментация, Trocknung", "Pasteurisation, Fermentation, Trocknung")) + '"><button type="submit">' + esc(tr("Найти", "Suchen")) + "</button></form>" +
      '<div class="tech-filters">' + cats + "</div>" +
      '<p class="science-count">' + esc(tr("Доступно материалов", "Verfügbare Materialien")) + ": " + TECH.length + " · " + esc(tr("найдено", "gefunden")) + ": " + list.length + "</p>" +
      (list.length ? '<div class="science-grid">' + list.map(card).join("") + "</div>" : '<p class="science-empty">' + esc(tr("Ничего не найдено. Попробуйте «пастеризация» или «Trocknung».", "Nichts gefunden. Versuchen Sie „Pasteurisation“ oder „Trocknung“.")) + '</p><p class="science-empty-actions"><button type="button" class="btn ghost" data-tech-reset>' + esc(tr("Показать всё", "Alles anzeigen")) + "</button></p>") +
      '<section class="tech-home-links"><div><a class="btn" href="#science/technology/compare">' + esc(tr("Сравнить технологии", "Verfahren vergleichen")) + '</a> <a class="btn ghost" href="#science/glossary">' + esc(tr("Глоссарий", "Glossar")) + '</a></div><div><h2>' + esc(tr("Рекомендуемые статьи", "Empfohlene Artikel")) + '</h2><ul class="science-quick">' + recommended + "</ul></div></section></div>";
  }

  function demoLink(id) {
    var demo = window.MeloraDemoData && window.MeloraDemoData.demos.find(function (row) { return row.article === id; });
    return demo ? '<p><a class="demo-open" href="#science/interactive/' + demo.id + '">' + esc(tr("Открыть интерактивную схему", "Interaktives Modell öffnen")) + ' <span aria-hidden="true">→</span></a></p>' : "";
  }

  function pageDetail(item) {
    var article = ARTICLES["technology/" + item.id] || ARTICLES["glossary/" + item.id];
    var sources = sourceItems((article ? article.sources : []).concat(item.sources));
    var list = function (value) {
      return Array.isArray(value) ? "<ul>" + value.map(function (row) { return "<li>" + esc(row[lang()]) + "</li>"; }).join("") + "</ul>" : "<p>" + esc(value[lang()]) + "</p>";
    };
    var stages = "<ol class=\"tech-stages\">" + item.stages.map(function (stage) { return "<li>" + esc(stage[lang()]) + "</li>"; }).join("") + "</ol>";
    return '<div class="science-wrap science-detail tech-detail"><p><a href="#science/technology">← ' + esc(tr("К списку технологий", "Zur Verfahrensliste")) + "</a></p>" +
      '<div class="science-detail-head"><p class="science-e">' + esc(catName(item.category)) + '</p><h1 id="scienceTitle">' + esc(item.names[lang()]) + "</h1></div>" +
      "<h2>" + esc(tr("Простое объяснение", "Einfach erklärt")) + "</h2><p>" + esc(item.simple[lang()]) + "</p>" + demoLink(item.id) + articleText(article, "h2") +
      "<h2>" + esc(tr("Принцип работы", "Funktionsprinzip")) + "</h2><p>" + esc(item.principle[lang()]) + "</p>" +
      '<h2 class="tech-diagram-title">' + esc(tr("Схема процесса", "Prozessschema")) + "</h2>" + diagram(item) +
      "<h2>" + esc(tr("Основные стадии", "Prozessschritte")) + "</h2>" + stages +
      "<h2>" + esc(tr("Назначение процесса", "Zweck des Verfahrens")) + "</h2><p>" + esc(item.purpose[lang()]) + "</p>" +
      "<h2>" + esc(tr("Оборудование", "Anlagen")) + "</h2>" + list(item.equipment) +
      "<h2>" + esc(tr("Контролируемые параметры", "Kontrollierte Parameter")) + "</h2>" + list(item.parameters) +
      '<p class="product-note">' + esc(tr("Параметры зависят от продукта и должны подтверждаться валидацией конкретного процесса; это не универсальные производственные нормы.", "Die Parameter sind produktspezifisch und durch die Validierung des jeweiligen Prozesses zu belegen; es handelt sich nicht um allgemeine Produktionsnormen.")) + "</p>" +
      "<h2>" + esc(tr("Промышленное применение", "Industrielle Anwendung")) + "</h2><p>" + esc(item.applications[lang()]) + "</p>" +
      "<h2>" + esc(tr("Влияние на продукт", "Einfluss auf das Produkt")) + "</h2><p>" + esc(item.effects[lang()]) + "</p>" +
      "<h2>" + esc(tr("Преимущества", "Vorteile")) + "</h2>" + list(item.advantages) +
      "<h2>" + esc(tr("Ограничения", "Grenzen")) + "</h2>" + list(item.limitations) +
      "<h2>" + esc(tr("Профессиональное описание", "Fachliche Beschreibung")) + "</h2><p>" + esc(item.professional[lang()]) + "</p>" +
      "<h2>" + esc(tr("Связанные технологии", "Verwandte Verfahren")) + '</h2><p class="tech-related">' + relatedLinks(item.related) + "</p>" +
      "<h2>" + esc(tr("Источники", "Quellen")) + '</h2><ul class="science-sources">' + sources + "</ul>" +
      '<p class="science-source">' + esc(tr("Дата проверки", "Prüfdatum")) + ": " + esc(day(item.checkedAt)) + " · " + esc(tr("статус", "Status")) + ": " + esc(statusText(item.editorialStatus)) + "</p></div>";
  }

  function pageCompare() {
    var options = TECH.map(function (item) {
      return '<option value="' + item.id + '">' + esc(item.names[lang()]) + "</option>";
    }).join("");
    var left = byId(state.compareA) || TECH[0];
    var right = byId(state.compareB) || TECH[1];
    var rows = LOGIC.compareRows(left, right).map(function (row) {
      var label = tr(row.ru, row.de);
      var cell = function (value) { return Array.isArray(value) ? "<ul>" + value.map(function (entry) { return "<li>" + esc(entry[lang()]) + "</li>"; }).join("") + "</ul>" : esc(value[lang()]); };
      return "<tr><th scope=\"row\">" + esc(label) + "</th><td>" + cell(row.left) + "</td><td>" + cell(row.right) + "</td></tr>";
    }).join("");
    return '<div class="science-wrap"><p><a href="#science/technology">← ' + esc(tr("К списку технологий", "Zur Verfahrensliste")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Сравнение технологий", "Verfahrensvergleich")) + "</h1>" +
      '<div class="tech-compare-controls"><label>' + esc(tr("Технология 1", "Verfahren 1")) + '<select data-tech-compare="a" id="techCompareA">' + options + '</select></label><label>' + esc(tr("Технология 2", "Verfahren 2")) + '<select data-tech-compare="b" id="techCompareB">' + options + "</select></label></div>" +
      '<div class="tech-compare-table"><table><caption class="visually-hidden">' + esc(tr("Сравнение технологических процессов", "Vergleich technologischer Verfahren")) + "</caption><thead><tr><th scope=\"col\">" + esc(tr("Параметр", "Parameter")) + '</th><th scope="col">' + esc(left.names[lang()]) + '</th><th scope="col">' + esc(right.names[lang()]) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div></div>";
  }

  function pageGlossary() {
    var list = LOGIC.glossarySearch(state.glossaryQ);
    return '<div class="science-wrap"><p><a href="#science/technology">← ' + esc(tr("Пищевые технологии", "Lebensmitteltechnologie")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Технологический глоссарий", "Technologisches Glossar")) + "</h1>" +
      '<p class="science-lead">' + esc(tr("30 профессиональных терминов с определениями и ссылками на статьи.", "30 Fachbegriffe mit Definitionen und Verweisen auf Artikel.")) + "</p>" +
      '<div class="science-filters"><label>' + esc(tr("Поиск термина", "Begriff suchen")) + '<input id="glossarySearch" data-glossary-search type="search" value="' + esc(state.glossaryQ) + '" placeholder="' + esc(tr("эмульсия, Viskosität", "Emulsion, Viskosität")) + '"></label></div>' +
      '<p class="science-count">' + esc(tr("Найдено", "Gefunden")) + ": " + list.length + "</p>" +
      '<div class="science-results glossary-grid">' + list.map(glossaryCard).join("") + "</div></div>";
  }

  function pageNotFound() {
    return '<div class="science-wrap"><p><a href="#science/technology">← ' + esc(tr("Пищевые технологии", "Lebensmitteltechnologie")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Материал не найден", "Material nicht gefunden")) + "</h1><p>" + esc(tr("Такого технологического материала нет в справочнике.", "Dieses Technologiematerial ist im Verzeichnis nicht vorhanden.")) + '</p><p><a class="btn" href="#science/technology">' + esc(tr("К списку", "Zur Liste")) + "</a></p></div>";
  }

  function route() {
    var hash = location.hash || "";
    if (hash.indexOf("#science/glossary") === 0) return { name: "glossary" };
    if (hash.indexOf("#science/technology/compare") === 0) return { name: "compare" };
    var detail = hash.match(/^#science\/technology\/([a-z0-9-]+)/);
    if (detail) { var item = byId(detail[1]); return item ? { name: "detail", item: item } : { name: "notfound" }; }
    if (hash.indexOf("#science/technology") === 0) return { name: "home" };
    return null;
  }

  function render() {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    var current = route();
    if (!current) return;
    var html = current.name === "home" ? pageHome() : current.name === "detail" ? pageDetail(current.item) : current.name === "compare" ? pageCompare() : current.name === "glossary" ? pageGlossary() : pageNotFound();
    page.innerHTML = html;
    page.hidden = false;
    document.body.classList.add("science-mode");
    var heading = page.querySelector("h1");
    if (heading) { heading.setAttribute("tabindex", "-1"); page.setAttribute("aria-label", heading.textContent); if (!document.documentElement.classList.contains("first-route")) heading.focus(); }
    document.title = (current.name === "home" ? tr("Пищевые технологии", "Lebensmitteltechnologie") : current.name === "compare" ? tr("Сравнение технологий", "Verfahrensvergleich") : current.name === "glossary" ? tr("Глоссарий", "Glossar") : current.name === "detail" ? current.item.names[lang()] : tr("Материал не найден", "Material nicht gefunden")) + " · MELORA";
  }

  function handles(hash) { return /^#science\/(technology|glossary)/.test(hash || ""); }

  function updateResults() {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    var logic = window.MeloraTechnologyLogic;
    var list = logic.search(logic.byCategory(TECH, state.category), state.q, lang());
    var count = page.querySelector(".science-count");
    if (count) count.textContent = tr("Доступно материалов", "Verfügbare Materialien") + ": " + TECH.length + " · " + tr("найдено", "gefunden") + ": " + list.length;
    var grid = page.querySelector(".science-grid");
    if (grid) grid.innerHTML = list.map(card).join("");
  }

  document.addEventListener("submit", function (event) {
    if (!event.target.matches || !event.target.matches("[data-tech-search]")) return;
    event.preventDefault();
    var input = event.target.querySelector("input");
    state.q = input ? input.value.trim() : "";
    save();
    render();
  });
  document.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("[data-tech-reset]")) {
      state.q = ""; state.category = "all"; save(); render();
      document.getElementById("techSearch")?.focus();
      return;
    }
    var chip = event.target.closest && event.target.closest("[data-tech-cat]");
    if (chip) { state.category = chip.getAttribute("data-tech-cat"); save(); render(); }
  });
  document.addEventListener("change", function (event) {
    if (event.target.matches && event.target.matches("[data-tech-compare]")) {
      state[event.target.getAttribute("data-tech-compare") === "a" ? "compareA" : "compareB"] = event.target.value;
      save(); render();
    }
  });
  document.addEventListener("input", function (event) {
    if (event.target.matches && event.target.matches("[data-glossary-search]")) {
      state.glossaryQ = event.target.value;
      save();
      var page = document.getElementById("sciencePage");
      if (page) {
        var list = LOGIC.glossarySearch(state.glossaryQ);
        var count = page.querySelector(".science-count");
        if (count) count.textContent = tr("Найдено", "Gefunden") + ": " + list.length;
        var results = page.querySelector(".glossary-grid");
        if (results) results.innerHTML = list.map(glossaryCard).join("");
      }
    }
  });
  window.MeloraTechnology = { data: TECH, glossary: GLOSSARY, handles: handles, render: render, route: route };
})();
