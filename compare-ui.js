function createComparison({products, nameOf, art, escape, language, calculate}) {
  const {restore, toggle, buildRows} = window.MeloralabCompareLogic;
  const key = "foodlab-compare-v1";
  const known = new Map(products.map(food => [food.id, food]));
  let ids = [];
  try { ids = restore(sessionStorage.getItem(key), new Set(known.keys())); } catch { /* Selection still works in this tab. */ }
  const panel = document.querySelector("#comparePanel"), dialog = document.querySelector("#compareDialog");
  const openButton = panel.querySelector("[data-compare-open]");
  const status = panel.querySelector("[role=status]");
  const text = (ru,de) => language() === "de" ? de : ru;
  const label = () => text("Сравнить","Vergleichen");
  function cardButton(food) {
    const active = ids.includes(food.id);
    return '<button type="button" class="portion-action" data-compare-id="'+escape(food.id)+'" aria-label="'+escape(label()+" · "+nameOf(food))+'" aria-pressed="'+active+'">'+(active?"✓ ":"")+label()+'</button>';
  }
  function compactButton(food) {
    const active = ids.includes(food.id);
    const name = escape(label()+" · "+nameOf(food));
    return '<button type="button" class="compare-mini" data-compare-id="'+escape(food.id)+'" data-compare-compact aria-label="'+name+'" title="'+escape(label())+'" aria-pressed="'+active+'"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="3" y="4" width="7" height="16" rx="1.6"/><rect x="14" y="4" width="7" height="16" rx="1.6"/></svg></button>';
  }
  function refresh() {
    panel.hidden = !ids.length;
    if (ids.length >= 2) document.querySelector("#compareStartHint").hidden = true;
    openButton.disabled = ids.length < 2;
    openButton.textContent = label();
    panel.querySelector("[data-compare-clear]").textContent = text("Очистить","Auswahl leeren");
    status.textContent = text("Выбрано: ","Ausgewählt: ")+ids.length+text(" из 3"," von 3");
  }
  function persist() {
    try { sessionStorage.setItem(key, JSON.stringify({version:1, ids})); } catch { /* Keep in memory. */ }
    for (const button of document.querySelectorAll("[data-compare-id]")) {
      const active = ids.includes(button.dataset.compareId);
      button.setAttribute("aria-pressed", String(active));
      if (button.hasAttribute("data-compare-compact")) {
        const food = known.get(button.dataset.compareId);
        const state = active ? text("Убрать из сравнения","Aus Vergleich entfernen") : label();
        button.setAttribute("aria-label", food ? state+" · "+nameOf(food) : state);
        button.title = state;
      } else {
        button.textContent = (active?"✓ ":"")+label();
      }
    }
    refresh();
  }
  function change(id) {
    if (!known.has(id)) return;
    const result = toggle(ids,id);
    if (result.limited) {status.textContent = text("Можно сравнить до трёх продуктов.","Du kannst bis zu drei Produkte vergleichen."); return}
    ids = result.ids; persist();
  }
  function close() {
    window.MeloralabModalFocus.release(dialog);
    dialog.close();
    (openButton.disabled || panel.hidden ? document.querySelector("[data-compare-id]") || document.querySelector("#search") : openButton).focus({preventScroll:true});
  }
  function table() {
    const foods = ids.map(id=>known.get(id));
    const captions = {cal:text("Энергия, ккал","Energie, kcal"),p:text("Белки, г","Eiweiß, g"),fat:text("Жиры, г","Fett, g"),carb:text("Углеводы, г","Kohlenhydrate, g"),density:text("Белок на 100 ккал, г","Eiweiß je 100 kcal, g")};
    const number = new Intl.NumberFormat(language(),{maximumFractionDigits:1});
    // The bar takes the colour of its substance, as everywhere else; energy is not a substance.
    const parts = {cal:"energy",p:"protein",fat:"fat",carb:"carb",density:"protein"};
    dialog.querySelector("h2").textContent = text("Сравнение продуктов","Lebensmittel\u00ADvergleich");
    dialog.querySelector("[data-close]").textContent = text("Закрыть","Schließen");
    dialog.querySelector("p").textContent = text("Сравнивай сопоставимые продукты: сырой и готовый вид могут сильно отличаться.","Vergleiche ähnliche Lebensmittel: rohe und gegarte Produkte können sich deutlich unterscheiden.");
    const hint = dialog.querySelector(".compare-hint");
    hint.hidden = foods.length !== 3;
    hint.textContent = text("На узком экране листай таблицу вбок.", "Auf schmalen Bildschirmen lässt sich die Tabelle seitlich verschieben.");
    const headings = foods.map(food => `<th scope="col">${art(food)}${escape(nameOf(food))}</th>`);
    const rasterUI = window.MeloralabRasterUI, lang = language() === "de" ? "de" : "ru";
    const rasterRow = rasterUI ? `<tr class="compare-raster-row"><th scope="row">${text("Состав 100 г", "Zusammensetzung 100 g")}</th>${foods.map(food => `<td>${rasterUI.mini(food, window.MELORA_NUTRIENTS?.[food.id] || null, lang, false)}</td>`).join("")}</tr>` : "";
    const rows = buildRows(foods).map(({ field, values, largest }) => {
      const rowMax = Math.max(0, ...values.filter(Number.isFinite)) || 1;
      const cells = values.map((value, index) => {
        const marker = largest[index] ? `<small>↑ ${text("больше", "höher")}</small>` : "";
        const bar = Number.isFinite(value) && value >= 0 ? '<span class="compare-metric-track" aria-hidden="true"><span style="--amount:' + Math.min(100, value / rowMax * 100) + '%"></span></span>' : "";
        const shown = value === null ? '<span aria-hidden="true">—</span><span class="visually-hidden">' + text("нет данных", "keine Daten") + '</span>' : number.format(value);
        return `<td>${shown}${marker}${bar}</td>`;
      });
      return `<tr data-part="${parts[field]}"><th scope="row">${captions[field]}</th>${cells.join("")}</tr>`;
    });
    const actions = foods.map(food => `<td>
      <button type="button" data-remove="${escape(food.id)}">${text("Убрать", "Entfernen")}</button>
      <button type="button" data-portion="${escape(food.id)}">${text("Рассчитать порцию", "Portion berechnen")}</button>
    </td>`);
    const scroll = dialog.querySelector(".compare-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", text("Таблица сравнения", "Vergleichstabelle"));
    scroll.innerHTML = `<table class="compare-${foods.length}">
      <caption>${text("Значения на 100 г, справочные.", "Richtwerte pro 100 g.")}<small class="compare-scale-note">${text("Полосы сравнивают значения внутри каждой строки.", "Die Balken vergleichen die Werte innerhalb jeder Zeile.")}</small></caption>
      <thead><tr><th scope="col">${text("Показатель", "Nährwert")}</th>${headings.join("")}</tr></thead>
      <tbody>${rasterRow}${rows.join("")}<tr><th scope="row">${text("Действия", "Aktionen")}</th>${actions.join("")}</tr></tbody>
    </table>${rasterUI ? rasterUI.keyLine(lang) : ""}`;
  }
  openButton.onclick = () => {
    table();
    dialog.showModal();
    window.MeloralabModalFocus.open(dialog, openButton);
    dialog.querySelector("[data-close]").focus();
  };
  panel.querySelector("[data-compare-clear]").onclick = () => {ids=[];persist();document.querySelector("#search").focus()};
  dialog.addEventListener("click",e=>{
    const button=e.target.closest("button"); if(!button)return;
    if(button.hasAttribute("data-close"))close();
    if (button.dataset.remove) {
      change(button.dataset.remove);
      if (ids.length < 2) close();
      else {
        table();
        dialog.querySelector("[data-remove]").focus();
      }
    }
    if(button.dataset.portion){const id=button.dataset.portion;close();calculate(id,openButton)}
  });
  dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
  return {refresh,cardButton,compactButton,change};
}
