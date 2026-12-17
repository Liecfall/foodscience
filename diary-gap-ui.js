(function (root) {
  "use strict";
  const logic = root.MeloralabDiaryGapLogic;
  const TEXT = {
    de: {
      title: "Was fehlt heute?",
      summary: (eaten, left, target) => "Eiweiß heute: " + eaten + " g von " + target + " g. Noch offen: " + left + " g.",
      done: (eaten, target, personal) => "Eiweiß heute: " + eaten + " g. " + (personal ? "Dein Ziel von " + target + " g ist erreicht." : "Die EU-Referenzmenge von " + target + " g ist erreicht."),
      note: personal => (personal ? "Das Eiweißziel stammt aus deiner Berechnung im Tagebuch, ein Richtwert. " : "Die 50 g sind die EU-Referenzmenge für Nährwertangaben, kein persönlicher Bedarf. ") + "Portionen passen in dein Kalorienziel, falls eines gesetzt ist.",
      grams: (g, protein, kcal) => g + " g · +" + protein + " g Eiweiß · " + kcal + " kcal",
      empty: "Füge Einträge mit Nährwerten hinzu, dann siehst du hier Vorschläge.",
      none: "Mit deinem Kalorienziel bleibt kein Platz für weitere Vorschläge."
    },
    ru: {
      title: "Чего не хватает сегодня?",
      summary: (eaten, left, target) => "Белок сегодня: " + eaten + " г из " + target + " г. Осталось: " + left + " г.",
      done: (eaten, target, personal) => "Белок сегодня: " + eaten + " г. " + (personal ? "Твоя цель " + target + " г достигнута." : "Референсная норма ЕС " + target + " г достигнута."),
      note: personal => (personal ? "Цель по белку взята из твоего расчёта в дневнике, это ориентир. " : "50 г: референсная величина ЕС для маркировки, а не личная потребность. ") + "Порции подбираются под твою цель по калориям, если она задана.",
      grams: (g, protein, kcal) => g + " г · +" + protein + " г белка · " + kcal + " ккал",
      empty: "Добавь записи с питательными значениями, и здесь появятся подсказки.",
      none: "С такой целью по калориям места для подсказок не осталось."
    }
  };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

  // node: <details id="diaryGap">; hasRows: the selected day has entries; foods: catalogue.
  function render(node, totals, hasRows, goal, foods, lang, proteinTarget) {
    if (!node || !logic) return;
    lang = lang === "de" ? "de" : "ru";
    const text = TEXT[lang], number = new Intl.NumberFormat(lang === "de" ? "de-DE" : "ru-RU", { maximumFractionDigits: 0 });
    const open = hasRows ? logic.gap(totals, goal, proteinTarget) : null;
    node.hidden = !open;
    if (!open) { node.querySelector(".diary-gap-body").innerHTML = ""; return; }
    node.querySelector("summary").textContent = text.title;
    const list = logic.suggest(foods, open);
    let html;
    if (open.left <= 0) html = "<p>" + esc(text.done(number.format(open.eaten), number.format(open.target), open.personal)) + "</p>";
    else {
      html = "<p>" + esc(text.summary(number.format(open.eaten), number.format(open.left), number.format(open.target))) + "</p>";
      html += list.length ? '<ul class="diary-gap-list">' + list.map(item =>
        '<li><a href="#product/' + encodeURIComponent("catalog:" + item.food.id) + '"><strong>' + esc(lang === "de" ? item.food.de : item.food.ru) + "</strong><small>"
        + esc(text.grams(number.format(item.grams), number.format(item.protein), number.format(item.kcal))) + "</small></a></li>").join("") + "</ul>"
        : "<p>" + esc(open.kcalLeft === 0 ? text.none : text.empty) + "</p>";
    }
    node.querySelector(".diary-gap-body").innerHTML = html + '<p class="diary-gap-note">' + esc(text.note(open.personal)) + "</p>";
  }

  const api = { render };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabDiaryGap = api;
})(globalThis);
