/* MELORA Science UI: allergen explorer (14 groups, Regulation (EU) 1169/2011 Annex II). */
(function () {
  "use strict";
  var DATA = window.MELORA_ALLERGENS || [];
  var SOURCE = window.MELORA_ALLERGEN_SOURCE || {};
  var KEY = "melora-science-allergen-filters-v1";
  var state = { q: "" };
  try { state.q = JSON.parse(sessionStorage.getItem(KEY) || "{}").q || ""; } catch (error) { /* ignore */ }

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* ignore */ } }
  function lang() { return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function tr(ru, de) { return lang() === "de" ? de : ru; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function matches(item, query) {
    var q = String(query || "").trim().toLowerCase();
    if (!q) return true;
    var haystack = [item.names.ru, item.names.de].concat(item.synonyms.ru || [], item.synonyms.de || []).join(" ").toLowerCase();
    return haystack.indexOf(q) !== -1;
  }
  function filtered() { return DATA.filter(function (item) { return matches(item, state.q); }); }

  function listHtml(list) {
    if (!list.length) {
      return '<p class="science-empty">' + esc(tr("Ничего не найдено. Попробуйте «молоко», «Sesam» или «сульфиты».", "Nichts gefunden. Versuchen Sie „Milch“, „Sesam“ oder „Sulfite“.")) + '</p><p class="science-empty-actions"><button type="button" class="btn ghost" data-allergen-reset>' + esc(tr("Показать всё", "Alles anzeigen")) + "</button></p>";
    }
    return '<div class="science-grid">' + list.map(function (item) {
      return '<article class="science-card allergen-card"><p class="science-e">' + esc(tr("Группа", "Gruppe")) + " " + item.number + '</p><h3><a href="#science/allergens/' + esc(item.id) + '">' + esc(item.names[lang()]) + "</a></h3><p>" + esc(item.description[lang()]) + "</p><p class=\"science-source\">" + esc(item.examples[lang()]) + "</p></article>";
    }).join("") + "</div>";
  }

  function pageList() {
    var list = filtered();
    return '<div class="science-wrap"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Аллергены", "Allergene")) + "</h1>" +
      '<p class="science-lead">' + esc(tr("14 групп, подлежащих обязательному указанию по Приложению II Регламента (ЕС) 1169/2011. Материалы не подтверждают отсутствие аллергена в продукте.", "14 Gruppen mit verpflichtender Angabe nach Anhang II der Verordnung (EU) 1169/2011. Die Materialien bestätigen nicht das Fehlen eines Allergens in einem Produkt.")) + "</p>" +
      '<div class="science-filters"><label>' + esc(tr("Поиск по названию или синониму", "Suche nach Name oder Synonym")) + '<input id="allergenSearch" data-allergen-search type="search" value="' + esc(state.q) + '" placeholder="' + esc(tr("молоко, лактоза, Sesam", "Milch, Laktose, Sesam")) + '"></label></div>' +
      '<p class="science-count">' + esc(tr("Найдено", "Gefunden")) + ": " + list.length + "</p>" +
      '<div class="science-results">' + listHtml(list) + "</div></div>";
  }

  function pageDetail(item) {
    var sources = [SOURCE.regulation, SOURCE.guidance].filter(Boolean).map(function (source) {
      return '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.title) + "</a><br><small>" + esc(source.publisher) + "</small></li>";
    }).join("");
    return '<div class="science-wrap science-detail"><p><a href="#science/allergens">← ' + esc(tr("К списку аллергенов", "Zur Allergenliste")) + "</a></p>" +
      '<div class="science-detail-head"><p class="science-e">' + esc(tr("Группа", "Gruppe")) + " " + item.number + '</p><h1 id="scienceTitle">' + esc(item.names[lang()]) + "</h1></div>" +
      "<h2>" + esc(tr("Описание", "Beschreibung")) + "</h2><p>" + esc(item.description[lang()]) + "</p>" +
      "<h2>" + esc(tr("Синонимы", "Synonyme")) + "</h2><p>" + esc((item.synonyms[lang()] || []).join(", ")) + "</p>" +
      "<h2>" + esc(tr("Примеры продуктов", "Beispiele für Lebensmittel")) + "</h2><p>" + esc(item.examples[lang()]) + "</p>" +
      "<h2>" + esc(tr("Пример маркировки", "Beispiel der Kennzeichnung")) + "</h2><p>" + esc(item.labeling[lang()]) + "</p>" +
      (window.MELORA_ALLERGEN_EXCEPTIONS && window.MELORA_ALLERGEN_EXCEPTIONS[item.id] ? "<h2>" + esc(tr("Исключения из маркировки", "Ausnahmen von der Kennzeichnung")) + "</h2><p>" + esc(window.MELORA_ALLERGEN_EXCEPTIONS[item.id][lang()]) + '</p><p class="product-note">' + esc(window.MELORA_ALLERGEN_EXCEPTION_NOTE[lang()]) + "</p>" : "") +
      "<h2>" + esc(tr("Источники", "Quellen")) + '</h2><ul class="science-sources">' + sources + "</ul>" +
      '<p class="science-source">' + esc(tr("Дата проверки", "Prüfdatum")) + ": 01.12.2026 · " + esc(tr("статус", "Status")) + ": " + esc(tr("проверено", "geprüft")) + "</p>" +
      '<p><a class="btn ghost" href="#science/allergens">' + esc(tr("Назад к списку", "Zurück zur Liste")) + "</a></p></div>";
  }

  function pageNotFound() {
    return '<div class="science-wrap"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Аллерген не найден", "Allergen nicht gefunden")) + '</h1><p>' + esc(tr("Такой группы нет в справочнике.", "Diese Gruppe ist im Verzeichnis nicht vorhanden.")) + '</p><p><a class="btn" href="#science/allergens">' + esc(tr("К списку аллергенов", "Zur Allergenliste")) + "</a></p></div>";
  }

  function render() {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    var hash = location.hash || "";
    var detail = hash.match(/^#science\/allergens\/([a-z0-9-]+)/);
    var content;
    if (detail) {
      var item = DATA.find(function (row) { return row.id === detail[1]; });
      content = item ? pageDetail(item) : pageNotFound();
      document.title = (item ? item.names[lang()] : tr("Аллерген не найден", "Allergen nicht gefunden")) + " · MELORA";
    } else {
      content = pageList();
      document.title = tr("Аллергены", "Allergene") + " · MELORA";
    }
    page.innerHTML = content;
    page.hidden = false;
    document.body.classList.add("science-mode");
    var heading = page.querySelector("h1");
    if (heading) { heading.setAttribute("tabindex", "-1"); page.setAttribute("aria-label", heading.textContent); if (!document.documentElement.classList.contains("first-route")) heading.focus(); }
  }

  function handles(hash) { return /^#science\/allergens(\/|$)/.test(hash || ""); }

  document.addEventListener("input", function (event) {
    if (!event.target.matches || !event.target.matches("[data-allergen-search]")) return;
    state.q = event.target.value;
    save();
    var box = document.querySelector(".science-results");
    if (box) box.innerHTML = listHtml(filtered());
    var count = document.querySelector(".science-count");
    if (count) count.textContent = tr("Найдено", "Gefunden") + ": " + filtered().length;
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest || !event.target.closest("[data-allergen-reset]")) return;
    state.q = ""; save(); render();
    document.querySelector("[data-allergen-search]")?.focus();
  });
  window.MeloraAllergens = { data: DATA, handles: handles, render: render, filtered: filtered, matches: matches };
})();
