/* MELORA Science UI: food additives directory. Data is in science-data.js. */
(function () {
  "use strict";
  var DATA = window.MELORA_ADDITIVES || [];
  var CATS = window.MELORA_ADDITIVE_CATEGORIES || [];
  var KEY = "melora-science-filters-v1";
  var state = { q: "", category: "all", sort: "asc" };
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY) || "{}");
    state.q = saved.q || "";
    state.category = saved.category || "all";
    state.sort = saved.sort || "asc";
  } catch (error) { /* storage unavailable */ }

  function day(iso) { return String(iso).split("-").reverse().join("."); }
  function additives(count) {
    var forms = lang() === "de" ? { one: "Zusatzstoff", other: "Zusatzstoffe" } : { one: "добавка", few: "добавки", many: "добавок" };
    return count + " " + (forms[new Intl.PluralRules(lang()).select(count)] || forms.other);
  }

  function save() {
    try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (error) { /* ignore */ }
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function lang() {
    return (document.documentElement.lang || localStorage.getItem("foodlab-lang") || "ru").slice(0, 2) === "de" ? "de" : "ru";
  }
  function tr(ru, de) { return lang() === "de" ? de : ru; }
  function catName(key) {
    var cat = CATS.find(function (item) { return item.key === key; });
    return cat ? cat[lang()] : key;
  }
  function eKey(item) {
    var match = canonical(item.eNumber).match(/^(\d+)([a-z]?)$/);
    return match ? [Number(match[1]), match[2] || ""] : [99999, ""];
  }
  function canonical(value) {
    return String(value || "").trim().toLowerCase().replace(/^e[\s-]*/, "").replace(/\s+/g, "");
  }
  function queryMatches(additive, query) {
    var q = canonical(query);
    if (!q) return true;
    if (canonical(additive.eNumber) === q || canonical(additive.id) === q) return true;
    var haystack = [additive.names.ru, additive.names.de]
      .concat(additive.synonyms.ru || [], additive.synonyms.de || [])
      .join(" ").toLowerCase();
    if (haystack.indexOf(String(query).trim().toLowerCase()) !== -1) return true;
    return haystack.indexOf(q) !== -1;
  }
  function filtered() {
    return DATA.filter(function (item) {
      if (state.category !== "all" && item.category !== state.category) return false;
      return queryMatches(item, state.q);
    }).sort(function (a, b) {
      var left = eKey(a), right = eKey(b);
      var compare = left[0] - right[0] || left[1].localeCompare(right[1]);
      return state.sort === "desc" ? -compare : compare;
    });
  }

  function pageHome() {
    var cards = CATS.map(function (cat) {
      var count = DATA.filter(function (item) { return item.category === cat.key; }).length;
      return '<a class="science-cat" href="#science/additives" data-science-category="' + esc(cat.key) + '"><h3>' + esc(cat[lang()]) + '</h3><p>' + esc(additives(count)) + '</p></a>';
    }).join("");
    var planned = [["chemistry", "Пищевая химия", "Lebensmittelchemie"], ["microbiology", "Микробиология", "Mikrobiologie"], ["articles", "Научные статьи", "Wissenschaftliche Artikel"], ["nutrients", "Нутриенты", "Nährstoffe"]]
      .map(function (row) { return '<li><span>' + esc(row[lang() === "de" ? 2 : 1]) + '</span><small>' + esc(tr("в разработке", "in Vorbereitung")) + "</small></li>"; }).join("");
    return '<div class="science-wrap">' +
      '<div class="science-hero"><p class="kicker">MELORA SCIENCE</p><h1 id="scienceTitle">' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + "</h1><p>" + esc(tr("Справочные материалы о составе, аллергенах и технологиях пищевых продуктов.", "Nachschlagewerke zu Zusammensetzung, Allergenen und Technologie von Lebensmitteln.")) + "</p>" +
      '<nav class="science-destinations" aria-label="' + esc(tr("Разделы науки о пище", "Bereiche der Lebensmittelwissenschaft")) + '">' +
      [["#science/additives", "Добавки", "Zusatzstoffe"], ["#science/allergens", "Аллергены", "Allergene"], ["#science/technology", "Технологии", "Technologien"], ["#science/glossary", "Глоссарий", "Glossar"], ["#science/interactive", "Интерактивные схемы", "Interaktive Modelle"]].map(function (item) { return '<a href="' + item[0] + '"' + (item[0] === '#science/additives' ? ' data-science-category="all"' : '') + '>' + esc(item[lang() === "de" ? 2 : 1]) + ' <span aria-hidden="true">→</span></a>'; }).join("") + '</nav>' +
      '<form class="science-search" data-science-search><label for="scienceHomeSearch">' + esc(tr("Поиск добавок по названию или E-номеру", "Zusatzstoffe nach Name oder E-Nummer suchen")) + '</label><input id="scienceHomeSearch" name="q" type="search" placeholder="' + esc(tr("E330, лимонная кислота", "E330, Citronensäure")) + '" value="' + esc(state.q) + '"><button type="submit">' + esc(tr("Найти", "Suchen")) + "</button></form></div>" +
      '<section aria-labelledby="scienceCatsTitle"><h2 id="scienceCatsTitle">' + esc(tr("Категории материалов", "Materialkategorien")) + '</h2><div class="science-cats">' + cards + "</div></section>" +
      '<section class="science-feature"><div><h2>' + esc(tr("Интерактивные схемы", "Interaktive Modelle")) + "</h2><p>" + esc(tr("Эмульсия, реакция Майяра, денатурация белка и ферментация: меняйте условия и смотрите, что происходит.", "Emulsion, Maillard-Reaktion, Proteindenaturierung und Fermentation: Bedingungen ändern und zusehen.")) + '</p></div><a class="btn" href="#science/interactive">' + esc(tr("Открыть схемы", "Modelle öffnen")) + "</a></section>" +
      '<section class="science-feature" aria-labelledby="scienceDirTitle"><div><h2 id="scienceDirTitle">' + esc(tr("Справочник пищевых добавок", "Verzeichnis der Lebensmittelzusatzstoffe")) + "</h2><p>" + DATA.length + " " + esc(tr("проверенных записей с источниками и датой проверки.", "geprüfte Einträge mit Quellen und Prüfdatum.")) + '</p></div><a class="btn" href="#science/additives" data-science-category="all">' + esc(tr("Открыть справочник", "Verzeichnis öffnen")) + "</a></section>" +
      '<section class="science-feature"><div><h2>' + esc(tr("Пищевые технологии", "Lebensmitteltechnologie")) + "</h2><p>" + ((window.MELORA_TECHNOLOGIES || []).length) + " " + esc(tr("проверенных материалов о промышленных процессах.", "geprüfte Materialien zu industriellen Verfahren.")) + '</p></div><a class="btn" href="#science/technology">' + esc(tr("Открыть раздел", "Bereich öffnen")) + '</a></section>' +
      '<section class="science-feature"><div><h2>' + esc(tr("Справочник аллергенов", "Allergenverzeichnis")) + "</h2><p>" + ((window.MELORA_ALLERGENS || []).length) + " " + esc(tr("групп по Приложению II Регламента (ЕС) 1169/2011.", "Gruppen nach Anhang II der Verordnung (EU) 1169/2011.")) + '</p></div><a class="btn" href="#science/allergens">' + esc(tr("Открыть справочник", "Verzeichnis öffnen")) + "</a></section>" +
      '<section><h2>' + esc(tr("Материалы для быстрого перехода", "Schnellzugriff")) + '</h2><ul class="science-quick">' + ["e330", "e300", "e621"].map(function (id) {
        var item = DATA.find(function (row) { return row.id === id; });
        return item ? '<li><a href="#science/additives/' + esc(item.eNumber.replace(/\s/g, "")) + '">' + esc(item.eNumber) + " · " + esc(item.names[lang()]) + "</a></li>" : "";
      }).join("") + "</ul></section>" +
      '<section class="science-planned"><h2>' + esc(tr("В планах", "Geplant")) + '</h2><ul>' + planned + "</ul></section>" +
      "</div>";
  }

  function card(item) {
    return '<article class="science-card"><p class="science-e">' + esc(item.eNumber) + '</p><h3><a href="#science/additives/' + esc(item.eNumber.replace(/\s/g, "")) + '">' + esc(item.names[lang()]) + "</a></h3><p class=\"science-cat-label\">" + esc(catName(item.category)) + "</p><p>" + esc(item.description[lang()]) + "</p><p class=\"science-source\">" + esc(tr("Проверено", "Geprüft")) + ": " + esc(day(item.checkedAt)) + "</p></article>";
  }

  function resultsHtml(list) {
    return list.length
      ? '<div class="science-grid">' + list.map(card).join("") + "</div>"
      : '<p class="science-empty">' + esc(tr("Ничего не найдено. Попробуйте E330, E 330 или 330.", "Nichts gefunden. Versuchen Sie E330, E 330 oder 330.")) + '</p><p class="science-empty-actions"><button type="button" class="btn ghost" data-science-reset>' + esc(tr("Показать всё", "Alles anzeigen")) + "</button></p>";
  }

  function pageList() {
    var list = filtered();
    var options = '<option value="all">' + esc(tr("Все категории", "Alle Kategorien")) + "</option>" + CATS.map(function (cat) {
      return '<option value="' + cat.key + '"' + (state.category === cat.key ? " selected" : "") + ">" + esc(cat[lang()]) + "</option>";
    }).join("");
    return '<div class="science-wrap"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Пищевые добавки", "Lebensmittelzusatzstoffe")) + "</h1>" +
      '<div class="science-filters"><label>' + esc(tr("Поиск", "Suche")) + '<input data-science-filter-input type="search" id="scienceListSearch" value="' + esc(state.q) + '" placeholder="E330 / E 330 / 330"></label><label>' + esc(tr("Категория", "Kategorie")) + '<select data-science-filter-cat id="scienceListCategory">' + options + "</select></label><label>" + esc(tr("Сортировка", "Sortierung")) + '<select data-science-filter-sort id="scienceListSort"><option value="asc"' + (state.sort === "asc" ? " selected" : "") + ">E 100 → E 621</option><option value=\"desc\"" + (state.sort === "desc" ? " selected" : "") + ">E 621 → E 100</option></select></label></div>" +
      '<p class="science-count">' + esc(tr("Найдено", "Gefunden")) + ": " + list.length + "</p>" +
      '<div class="science-results">' + resultsHtml(list) + "</div></div>";
  }

  function pageNotFound() {
    return '<div class="science-wrap"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + '</a></p><h1 id="scienceTitle">' + esc(tr("Добавка не найдена", "Zusatzstoff nicht gefunden")) + "</h1><p>" + esc(tr("Такой E-номер отсутствует в справочнике. Вернитесь к списку проверенных добавок.", "Diese E-Nummer ist im Verzeichnis nicht vorhanden. Kehren Sie zur Liste geprüfter Zusatzstoffe zurück.")) + '</p><p><a class="btn" href="#science/additives" data-science-category="all">' + esc(tr("К списку добавок", "Zur Liste der Zusatzstoffe")) + "</a></p></div>";
  }

  function pageDetail(item) {
    var sources = item.sources.map(function (source) {
      return '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.title) + "</a><br><small>" + esc(source.publisher) + "</small></li>";
    }).join("");
    function block(title, value) { return value ? "<h2>" + esc(title) + "</h2><p>" + esc(value) + "</p>" : ""; }
    return '<div class="science-wrap science-detail"><p><a href="#science/additives" data-science-back>← ' + esc(tr("К списку добавок", "Zur Liste")) + "</a></p>" +
      '<div class="science-detail-head"><p class="science-e">' + esc(item.eNumber) + '</p><h1 id="scienceTitle">' + esc(item.names[lang()]) + '</h1><p class="science-cat-label">' + esc(catName(item.category)) + "</p></div>" +
      block(tr("Краткое описание", "Kurzbeschreibung"), item.description[lang()]) +
      block(tr("Технологическая функция", "Technologische Funktion"), item.function[lang()]) +
      block(tr("Типичные области применения", "Typische Anwendungen"), item.uses[lang()]) +
      block(tr("Механизм действия", "Wirkmechanismus"), item.mechanism ? item.mechanism[lang()] : "") +
      block(tr("Особенности применения", "Hinweise zur Anwendung"), item.notes[lang()]) +
      "<h2>" + esc(tr("Регуляторная информация", "Regulatorische Informationen")) + "</h2><p>" + esc(tr(item.regulatory.statusRu, item.regulatory.statusDe)) + "</p>" +
      "<h2>" + esc(tr("Синонимы", "Synonyme")) + "</h2><p>" + esc((item.synonyms[lang()] || []).join(", ")) + "</p>" +
      "<h2>" + esc(tr("Источники", "Quellen")) + "</h2><ul class=\"science-sources\">" + sources + "</ul>" +
      '<p class="science-source">' + esc(tr("Дата проверки", "Prüfdatum")) + ": " + esc(day(item.checkedAt)) + " · " + esc(tr("статус", "Status")) + ": " + esc(item.editorialStatus === "checked" ? tr("проверено", "geprüft") : item.editorialStatus) + '</p><p><a class="btn ghost" href="#science/additives" data-science-back>' + esc(tr("Назад к списку", "Zurück zur Liste")) + "</a></p></div>";
  }

  function route() {
    var hash = location.hash || "";
    if (!hash || hash === "#") return null;
    var match = hash.match(/^#science\/additives\/([A-Za-z0-9]+)/);
    if (match) {
      var id = canonical(match[1]);
      var item = DATA.find(function (row) { return canonical(row.eNumber) === id || canonical(row.id) === id; });
      return item ? { name: "detail", item: item } : { name: "notfound" };
    }
    if (hash.indexOf("#science/additives") === 0) return { name: "list" };
    if (hash.indexOf("#science") === 0) return { name: "home" };
    return null;
  }

  function showPage(active) {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    page.hidden = !active;
    document.body.classList.toggle("science-mode", active);
    if (active) {
      var heading = page.querySelector("h1");
      if (heading) { heading.setAttribute("tabindex", "-1"); page.setAttribute("aria-label", heading.textContent); if (!document.documentElement.classList.contains("first-route")) heading.focus(); }
    }
  }

  function render() {
    if (window.MeloraAllergens && window.MeloraAllergens.handles(location.hash)) { window.MeloraAllergens.render(); return; }
    if (window.MeloraTechnology && window.MeloraTechnology.handles(location.hash)) { window.MeloraTechnology.render(); return; }
    if (window.MeloraLab && window.MeloraLab.handles(location.hash)) { window.MeloraLab.render(); return; }
    if (window.MeloraDemos && window.MeloraDemos.handles(location.hash)) { window.MeloraDemos.render(); return; }
    var current = route();
    if (!current) { showPage(false); return; }
    var page = document.getElementById("sciencePage");
    if (!page) return;
    page.innerHTML = current.name === "home" ? pageHome() : current.name === "list" ? pageList() : current.name === "detail" ? pageDetail(current.item) : current.name === "notfound" ? pageNotFound() : pageHome();
    showPage(true);
    var pageTitle = current.name === "home" ? tr("Наука о пище", "Lebensmittelwissenschaft") : current.name === "list" ? tr("Пищевые добавки", "Lebensmittelzusatzstoffe") : current.name === "notfound" ? tr("Добавка не найдена", "Zusatzstoff nicht gefunden") : current.item.names[lang()];
    document.title = pageTitle + " · MELORA";
  }

  document.addEventListener("click", function (event) {
    var category = event.target.closest && event.target.closest("[data-science-category]");
    if (category) {
      state.category = category.dataset.scienceCategory;
      state.q = "";
      save();
    }
    if (event.target.closest && event.target.closest("[data-science-reset]")) {
      state.q = ""; state.category = "all"; save(); render();
      document.querySelector("[data-science-filter-input]")?.focus();
    }
    var back = event.target.closest && event.target.closest("[data-science-back]");
    if (back) { save(); }
  });
  document.addEventListener("input", function (event) {
    if (event.target.matches && event.target.matches("[data-science-filter-input]")) { state.q = event.target.value; save(); refreshList(); }
  });
  document.addEventListener("change", function (event) {
    if (event.target.matches && event.target.matches("[data-science-filter-cat]")) { state.category = event.target.value; save(); refreshList(); }
    if (event.target.matches && event.target.matches("[data-science-filter-sort]")) { state.sort = event.target.value; save(); refreshList(); }
  });
  document.addEventListener("submit", function (event) {
    if (!event.target.matches("[data-science-search]")) return;
    event.preventDefault();
    var input = event.target.querySelector("input");
    state.q = input ? input.value : "";
    state.category = "all";
    save();
    location.hash = "#science/additives";
  });
  window.addEventListener("meloralab:account-language", function () {
    if (!/^#(?:science|lab)(?:\/|$)/.test(location.hash)) return;
    var active = document.activeElement;
    render();
    if (active && active.isConnected && !active.closest("[hidden]")) active.focus({ preventScroll: true });
  });
  function refreshList() {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    var list = filtered();
    var count = page.querySelector(".science-count");
    if (count) count.textContent = tr("Найдено", "Gefunden") + ": " + list.length;
    var results = page.querySelector(".science-results");
    if (results) results.innerHTML = resultsHtml(list);
  }

  window.MeloraScience = { data: DATA, categories: CATS, filtered: filtered, queryMatches: queryMatches, canonical: canonical, state: state, render: render };
  function initialRoute() {
    if (/^#(?:science|lab)(?:\/|$)/.test(location.hash)) window.MeloralabNavigation.showKnowledge(location.hash);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialRoute); else initialRoute();
})();
