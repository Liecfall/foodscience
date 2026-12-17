(function (root) {
  "use strict";
  const TEXT = {
    de: {
      title: "Quellen und Methodik",
      data: (total, ext, usda, bls) => "Alle " + total + " Lebensmittel haben Richtwerte für Energie, Eiweiß, Fett und Kohlenhydrate pro 100 g. " + ext + " davon haben ein erweitertes Profil mit Vitaminen, Mineralstoffen, Aminosäuren und Fettsäuren: " + usda + " aus USDA FoodData Central (SR Legacy, gemeinfrei CC0) und " + bls + " aus dem Bundeslebensmittelschlüssel BLS 4.0 (Max Rubner-Institut, CC BY 4.0).",
      doi: "BLS 4.0, DOI 10.25826/Data20251217-134202-0",
      methods: [
        "Alle Werte beziehen sich auf 100 g des Lebensmittels. Fehlende Werte bleiben leer und werden nicht geschätzt.",
        "Die Kästchen-Darstellung zeigt Eiweiß, Fett und Kohlenhydrate für jedes Lebensmittel und Wasser nur dort, wo es gemessen ist. Der Rest ist als nicht aufgeteilt gekennzeichnet.",
        "Ähnliche Lebensmittel und Alternativen werden über den Abstand von Eiweiß, Fett, Kohlenhydraten und Energie gefunden, nicht über Gesundheitsurteile.",
        "Die Energieverteilung nutzt die EU-Faktoren (Eiweiß und Kohlenhydrate 4 kcal, Fett 9 kcal pro Gramm).",
        "Prozentwerte bei Vitaminen und Mineralstoffen beziehen sich auf die EU-Referenzmengen für Erwachsene (Verordnung 1169/2011, Anhang XIII), kein persönlicher Bedarf.",
        "Die Zielberechnung im Tagebuch nutzt die Formel nach Mifflin-St Jeor als Richtwert für gesunde Erwachsene."
      ],
      riTitle: "EU-Referenzmengen (Anhang XIII)", riNote: "Referenzmengen für Erwachsene, pro Tag."
    },
    ru: {
      title: "Источники и методика",
      data: (total, ext, usda, bls) => "У всех " + total + " продуктов есть ориентировочные значения энергии, белков, жиров и углеводов на 100 г. У " + ext + " из них расширенный профиль с витаминами, минералами, аминокислотами и жирными кислотами: " + usda + " из USDA FoodData Central (SR Legacy, общественное достояние CC0) и " + bls + " из Bundeslebensmittelschlüssel BLS 4.0 (Max Rubner-Institut, CC BY 4.0).",
      doi: "BLS 4.0, DOI 10.25826/Data20251217-134202-0",
      methods: [
        "Все значения даны на 100 г продукта. Отсутствующие значения остаются пустыми и не оцениваются.",
        "Клеточное поле показывает белки, жиры и углеводы у каждого продукта, а воду только там, где она измерена. Остаток помечен как неразложенный.",
        "Похожие продукты и замены ищутся по расстоянию между белками, жирами, углеводами и энергией, без оценок «полезно» и «вредно».",
        "Распределение энергии считается по коэффициентам ЕС: белки и углеводы 4 ккал, жиры 9 ккал на грамм.",
        "Проценты у витаминов и минералов даны от референсных величин ЕС для взрослых (Регламент 1169/2011, приложение XIII), это не личная потребность.",
        "Расчёт цели в дневнике использует формулу Миффлина–Сан Жеора как ориентир для здоровых взрослых."
      ],
      riTitle: "Референсные величины ЕС (приложение XIII)", riNote: "Референсные величины для взрослых, на сутки."
    }
  };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  // node: <article id="methodologyCard">; total: catalogue size; nutrients: window.MELORA_NUTRIENTS; labels: names of nutrient keys.
  function render(node, lang, total, nutrients, names) {
    if (!node) return;
    lang = lang === "de" ? "de" : "ru";
    if (node.dataset.lang === lang) return;
    node.dataset.lang = lang;
    const text = TEXT[lang];
    const entries = Object.values(nutrients || {});
    const usda = entries.filter(item => item?.source?.provider === "USDA FoodData Central").length;
    const bls = entries.filter(item => item?.source?.provider === "Max Rubner-Institut").length;
    const ri = root.MeloralabRI ? root.MeloralabRI.RI : {};
    const number = new Intl.NumberFormat(lang === "de" ? "de-DE" : "ru-RU", { maximumFractionDigits: 1 });
    node.innerHTML = "<h3>" + esc(text.title) + "</h3><p>" + esc(text.data(total, usda + bls, usda, bls)) + "</p>"
      + '<p><a href="https://doi.org/10.25826/Data20251217-134202-0" target="_blank" rel="noopener noreferrer">' + esc(text.doi) + "</a></p>"
      + "<ul>" + text.methods.map(line => "<li>" + esc(line) + "</li>").join("") + "</ul>"
      + "<details><summary>" + esc(text.riTitle) + "</summary><p>" + esc(text.riNote) + '</p><dl class="nutrient-list">'
      + Object.entries(ri).filter(([key]) => key !== "vitaminK1" && key !== "folateDFE").map(([key, [value, unit]]) => "<dt>" + esc((names && names[key]) || key) + "</dt><dd>" + esc(number.format(value) + " " + unit) + "</dd>").join("")
      + "</dl></details>";
  }

  const api = { render };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabMethodology = api;
})(globalThis);
