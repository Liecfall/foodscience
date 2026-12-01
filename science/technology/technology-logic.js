/* MELORA Science logic: food technology search, comparison and glossary. */
(function () {
  "use strict";
  var TECH = window.MELORA_TECHNOLOGIES || [];
  var GLOSSARY = window.MELORA_GLOSSARY || [];

  function normalize(value) {
    return String(value == null ? "" : value)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss")
      .replace(/[^a-z0-9äöüßа-яё]+/gi, " ")
      .trim();
  }

  function search(list, query, lang) {
    var q = normalize(query);
    if (!q) return list.slice();
    return list.filter(function (item) {
      var text = [item.names.ru, item.names.de]
        .concat(item.synonyms.ru || [], item.synonyms.de || [], [item.simple.ru, item.simple.de, item.professional.ru, item.professional.de])
        .join(" ");
      return normalize(text).indexOf(q) !== -1;
    });
  }

  function byCategory(list, category) {
    return category && category !== "all" ? list.filter(function (item) { return item.category === category; }) : list.slice();
  }

  function relatedTitle(id) {
    var item = TECH.find(function (row) { return row.id === id; });
    return item || null;
  }

  function compareRows(left, right) {
    if (!left || !right) return [];
    return [
      { key: "purpose", ru: "Назначение", de: "Zweck", left: left.purpose, right: right.purpose },
      { key: "principle", ru: "Принцип действия", de: "Wirkprinzip", left: left.principle, right: right.principle },
      { key: "equipment", ru: "Оборудование", de: "Anlagen", left: left.equipment, right: right.equipment },
      { key: "parameters", ru: "Контролируемые параметры", de: "Kontrollierte Parameter", left: left.parameters, right: right.parameters },
      { key: "advantages", ru: "Преимущества", de: "Vorteile", left: left.advantages, right: right.advantages },
      { key: "limitations", ru: "Ограничения", de: "Grenzen", left: left.limitations, right: right.limitations }
    ];
  }

  function glossarySearch(query) {
    var q = normalize(query);
    if (!q) return GLOSSARY.slice();
    return GLOSSARY.filter(function (term) {
      return normalize([term.ru, term.de, term.definition.ru, term.definition.de].join(" ")).indexOf(q) !== -1;
    });
  }

  window.MeloraTechnologyLogic = {
    technologies: TECH,
    glossary: GLOSSARY,
    normalize: normalize,
    search: search,
    byCategory: byCategory,
    compareRows: compareRows,
    glossarySearch: glossarySearch,
    relatedTitle: relatedTitle
  };
})();
