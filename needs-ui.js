(function (root) {
  "use strict";
  const logic = root.MeloralabNeeds;
  const KEY = "melora-needs-profile-v1";
  const TEXT = {
    de: {
      title: "Ziel aus deinen Angaben berechnen",
      sex: "Geschlecht", sexOptions: { "": "Bitte wählen", f: "Frau", m: "Mann" },
      age: "Alter (Jahre)", height: "Größe (cm)", weight: "Gewicht (kg)",
      pal: "Aktivität", palOptions: { 1.4: "Überwiegend sitzend", 1.6: "Leicht aktiv", 1.8: "Mäßig aktiv", 2.0: "Sehr aktiv" },
      goal: "Ziel", goalOptions: { keep: "Gewicht halten", lose: "Abnehmen", gain: "Zunehmen" },
      proteinPerKg: "Eiweiß (g pro kg Körpergewicht)",
      calculate: "Berechnen", apply: "Als Ziel übernehmen", reset: "Meine Angaben löschen",
      errors: "Bitte prüfe: ", range: (min, max) => min + "–" + max,
      result: r => "Grundumsatz ca. " + r.bmr + " kcal, mit Aktivität ca. " + r.tdee + " kcal. Zielwert: " + r.kcal + " kcal pro Tag, Eiweiß " + r.protein + " g, Fett " + r.fat + " g, Kohlenhydrate " + r.carbs + " g.",
      applied: (kcal, protein) => "Übernommen: " + kcal + " kcal pro Tag und " + protein + " g Eiweiß.",
      note: "Richtwert nach Mifflin-St Jeor für gesunde Erwachsene, keine medizinische Empfehlung. Bei Schwangerschaft, Krankheit oder Leistungssport frage Ärztin, Arzt oder Ernährungsberatung. Die Angaben bleiben nur auf diesem Gerät und werden nicht synchronisiert.",
      fields: { sex: "Geschlecht", age: "Alter", height: "Größe", weight: "Gewicht", pal: "Aktivität", goal: "Ziel", proteinPerKg: "Eiweiß pro kg" }
    },
    ru: {
      title: "Рассчитать цель по параметрам",
      sex: "Пол", sexOptions: { "": "Выберите", f: "Женщина", m: "Мужчина" },
      age: "Возраст (лет)", height: "Рост (см)", weight: "Вес (кг)",
      pal: "Активность", palOptions: { 1.4: "Преимущественно сидячая", 1.6: "Лёгкая активность", 1.8: "Умеренная активность", 2.0: "Высокая активность" },
      goal: "Цель", goalOptions: { keep: "Поддерживать вес", lose: "Снизить вес", gain: "Набрать вес" },
      proteinPerKg: "Белок (г на кг веса)",
      calculate: "Рассчитать", apply: "Сделать целью", reset: "Удалить мои данные",
      errors: "Проверь: ", range: (min, max) => min + "–" + max,
      result: r => "Основной обмен около " + r.bmr + " ккал, с активностью около " + r.tdee + " ккал. Цель: " + r.kcal + " ккал в день, белок " + r.protein + " г, жиры " + r.fat + " г, углеводы " + r.carbs + " г.",
      applied: (kcal, protein) => "Принято: " + kcal + " ккал в день и " + protein + " г белка.",
      note: "Ориентир по формуле Миффлина–Сан Жеора для здоровых взрослых, не медицинская рекомендация. При беременности, болезнях и в спорте спроси врача или диетолога. Данные хранятся только на этом устройстве и не синхронизируются.",
      fields: { sex: "Пол", age: "Возраст", height: "Рост", weight: "Вес", pal: "Активность", goal: "Цель", proteinPerKg: "Белок на кг" }
    }
  };
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const store = () => root.MeloralabStore || root.localStorage;

  // Saved shape: { profile, applied: { kcal, protein } | null }. Anything invalid is ignored.
  function read() {
    try {
      const saved = JSON.parse(store().getItem(KEY));
      if (!saved || !logic) return { profile: null, applied: null };
      const profile = logic.problems(saved.profile).length ? null : saved.profile;
      const applied = saved.applied && Number.isFinite(saved.applied.protein) && saved.applied.protein > 0 ? { kcal: Number(saved.applied.kcal), protein: Number(saved.applied.protein) } : null;
      return { profile, applied };
    } catch { return { profile: null, applied: null }; }
  }
  function write(state) { try { store().setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
  function clear() { try { store().removeItem(KEY); } catch { /* storage unavailable: nothing to remove */ } }
  // The person's own protein target in g, or null (the diary then uses the EU reference).
  function proteinTarget() { return read().applied?.protein ?? null; }

  function field(id, label, input) { return '<div class="needs-field"><label for="' + id + '">' + esc(label) + "</label>" + input + "</div>"; }
  function number(id, label, limits, value) {
    return field(id, label + " " + String(limits[0]).replace(".", ",") + "–" + String(limits[1]).replace(".", ","), '<input id="' + id + '" name="' + id + '" type="number" inputmode="decimal" min="' + limits[0] + '" max="' + limits[1] + '" step="any" value="' + esc(value ?? "") + '">');
  }
  function select(id, label, options, selected) {
    return field(id, label, '<select id="' + id + '" name="' + id + '">' + Object.entries(options).map(([value, text]) => '<option value="' + esc(value) + '"' + (String(selected) === value ? " selected" : "") + ">" + esc(text) + "</option>").join("") + "</select>");
  }
  function resultMarkup(text, profile) {
    const result = profile ? logic.dailyNeeds(profile) : null;
    return result ? "<p>" + esc(text.result(result)) + '</p><button type="button" class="needs-apply" data-needs-apply>' + esc(text.apply) + "</button>" : "";
  }

  // node: <details id="diaryNeeds"> with a summary and a .diary-needs-body. Rebuilds only when the language changes,
  // so a half-typed form is never wiped by a diary redraw.
  function render(node, lang) {
    if (!node || !logic) return;
    lang = lang === "de" ? "de" : "ru";
    if (node.dataset.lang === lang) return;
    node.dataset.lang = lang;
    const text = TEXT[lang], { profile, applied } = read();
    const p = profile || { pal: 1.6, goal: "keep", proteinPerKg: 1.2 };
    node.querySelector("summary").textContent = text.title;
    node.querySelector(".diary-needs-body").innerHTML =
      '<form class="needs-form" novalidate>'
      + select("needsSex", text.sex, text.sexOptions, p.sex || "")
      + number("needsAge", text.age, logic.LIMITS.age, p.age)
      + number("needsHeight", text.height, logic.LIMITS.height, p.height)
      + number("needsWeight", text.weight, logic.LIMITS.weight, p.weight)
      + select("needsPal", text.pal, text.palOptions, p.pal)
      + select("needsGoal", text.goal, text.goalOptions, p.goal)
      + number("needsProtein", text.proteinPerKg, logic.LIMITS.proteinPerKg, p.proteinPerKg)
      + '<div class="needs-actions"><button type="submit">' + esc(text.calculate) + "</button>"
      + (profile || applied ? '<button type="button" data-needs-reset>' + esc(text.reset) + "</button>" : "") + "</div></form>"
      + '<div class="needs-result" role="status" aria-live="polite">' + resultMarkup(text, profile)
      + (applied ? "<p>" + esc(text.applied(applied.kcal, applied.protein)) + "</p>" : "") + "</div>"
      + '<p class="needs-note">' + esc(text.note) + "</p>";
  }

  function readForm(form) {
    const value = id => form.elements[id].value.trim();
    const num = id => value(id) === "" ? NaN : Number(value(id));
    return { sex: value("needsSex"), age: num("needsAge"), height: num("needsHeight"), weight: num("needsWeight"), pal: num("needsPal"), goal: value("needsGoal"), proteinPerKg: num("needsProtein") };
  }
  const FIELD_IDS = { sex: "needsSex", age: "needsAge", height: "needsHeight", weight: "needsWeight", pal: "needsPal", goal: "needsGoal", proteinPerKg: "needsProtein" };

  // deps: { onApply(kcal) -> sets the diary calorie goal, refresh() -> redraws the diary, lang() -> "ru" | "de" }
  function init(node, deps) {
    if (!node || !logic || node.dataset.needsReady) return;
    node.dataset.needsReady = "1";
    const body = node.querySelector(".diary-needs-body");
    const text = () => TEXT[deps.lang() === "de" ? "de" : "ru"];
    const result = () => body.querySelector(".needs-result");
    body.addEventListener("submit", event => {
      event.preventDefault();
      const form = event.target, profile = readForm(form), bad = logic.problems(profile);
      for (const [key, id] of Object.entries(FIELD_IDS)) form.elements[id].setAttribute("aria-invalid", String(bad.includes(key)));
      if (bad.length) {
        result().innerHTML = '<p class="needs-error">' + esc(text().errors + bad.map(key => text().fields[key]).join(", ")) + "</p>";
        form.elements[FIELD_IDS[bad[0]]].focus();
        return;
      }
      write({ profile, applied: read().applied });
      result().innerHTML = resultMarkup(text(), profile);
    });
    body.addEventListener("click", event => {
      if (event.target.closest("[data-needs-apply]")) {
        const saved = read(), needs = saved.profile && logic.dailyNeeds(saved.profile);
        if (!needs) return;
        deps.onApply(needs.kcal);
        write({ profile: saved.profile, applied: { kcal: needs.kcal, protein: needs.protein } });
        result().innerHTML = resultMarkup(text(), saved.profile) + "<p>" + esc(text().applied(needs.kcal, needs.protein)) + "</p>";
        deps.refresh();
      } else if (event.target.closest("[data-needs-reset]")) {
        clear();
        delete node.dataset.lang;
        render(node, deps.lang());
        deps.refresh();
      }
    });
  }

  const api = { KEY, read, proteinTarget, render, init };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloralabNeedsUI = api;
})(globalThis);
