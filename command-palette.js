(function (root) {
  "use strict";
  // Quick search and jump (Ctrl/Cmd+K or "/"): sections and products from anywhere in the app.
  const TEXT = {
    de: { title: "Schnellsuche", label: "Lebensmittel oder Bereich suchen", placeholder: "Lebensmittel oder Bereich suchen …", hint: "↑↓ wählen · Enter öffnen · Esc schließen", sections: "Bereiche", foods: "Lebensmittel", none: "Nichts gefunden.", close: "Schließen" },
    ru: { title: "Быстрый поиск", label: "Найти продукт или раздел", placeholder: "Найти продукт или раздел …", hint: "↑↓ выбрать · Enter открыть · Esc закрыть", sections: "Разделы", foods: "Продукты", none: "Ничего не найдено.", close: "Закрыть" }
  };
  const SKIP = new Set(["language", "account"]);
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const lang = () => (root.document.documentElement.lang === "de" ? "de" : "ru");

  // Pure part, testable without a browser: foods = catalogue rows, sections = [{id,label}].
  function search(query, foods, sections, language, search) {
    const words = search.normalize(query).split(" ").filter(Boolean);
    if (!words.length) return { sections, foods: [] };
    const hit = field => { const text = search.normalize(field); return words.every(word => search.matches(text, word) || search.near(text, word)); };
    const index = language === "de" ? 4 : 3;
    const startsWith = name => search.normalize(name).startsWith(words[0]);
    const found = foods.filter(row => hit(row[3] + " " + row[4]))
      .sort((a, b) => startsWith(b[index]) - startsWith(a[index]) || String(a[index]).localeCompare(String(b[index]), language));
    return { sections: sections.filter(item => hit(item.label)), foods: found.slice(0, 8) };
  }

  function init() {
    const doc = root.document, find = root.MeloralabTextSearch;
    if (!doc || !find || !root.MELORALAB_FOODS) return;
    const dialog = doc.createElement("dialog");
    dialog.className = "palette";
    dialog.id = "commandPalette";
    dialog.setAttribute("aria-labelledby", "paletteTitle");
    dialog.innerHTML = '<h2 class="palette-title" id="paletteTitle"></h2><input class="palette-input" type="text" enterkeyhint="search" role="combobox" aria-expanded="true" aria-controls="paletteList" aria-autocomplete="list" autocomplete="off" spellcheck="false"><ul class="palette-list" id="paletteList" role="listbox"></ul><p class="palette-hint"></p><button type="button" class="palette-close" data-palette-close></button>';
    doc.body.append(dialog);
    const input = dialog.querySelector("input"), list = dialog.querySelector("ul");
    let trigger = null, items = [], active = 0;

    const sections = () => [...doc.querySelectorAll("#workspaceSidebar .workspace-link[data-workspace]")]
      .filter(button => !SKIP.has(button.dataset.workspace) && !button.hidden)
      .map(button => ({ id: button.dataset.workspace, label: button.dataset[lang() === "de" ? "workspaceDe" : "workspaceRu"] || button.textContent.trim() }));

    function draw() {
      const text = TEXT[lang()], language = lang();
      const result = search(input.value, root.MELORALAB_FOODS.filter(row => !root.MeloraAliases?.isAlias(row[0])), sections(), language, find);
      items = [
        ...result.sections.map(item => ({ kind: "section", id: item.id, label: item.label })),
        ...result.foods.map(row => ({ kind: "food", id: row[0], label: row[language === "de" ? 4 : 3], note: row[10] + (language === "de" ? " kcal" : " ккал") }))
      ];
      active = Math.min(active, Math.max(0, items.length - 1));
      let html = "", last = "";
      for (const [index, item] of items.entries()) {
        if (item.kind !== last) { last = item.kind; html += '<li role="presentation" class="palette-group">' + esc(item.kind === "section" ? text.sections : text.foods) + "</li>"; }
        html += '<li role="option" id="palette-' + index + '" class="palette-item" data-index="' + index + '" aria-selected="' + (index === active) + '"><span>' + esc(item.label) + "</span>" + (item.note ? "<small>" + esc(item.note) + "</small>" : "") + "</li>";
      }
      list.innerHTML = html || '<li role="presentation" class="palette-empty">' + esc(text.none) + "</li>";
      input.setAttribute("aria-activedescendant", items.length ? "palette-" + active : "");
    }
    function move(step) {
      if (!items.length) return;
      active = (active + step + items.length) % items.length;
      list.querySelectorAll("[role=option]").forEach(node => node.setAttribute("aria-selected", String(Number(node.dataset.index) === active)));
      input.setAttribute("aria-activedescendant", "palette-" + active);
      list.querySelector("#palette-" + active)?.scrollIntoView({ block: "nearest" });
    }
    function close() {
      root.MeloralabModalFocus?.release(dialog);
      if (dialog.open) dialog.close();
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    }
    function choose(index) {
      const item = items[index];
      if (!item) return;
      close();
      if (item.kind === "food") root.location.hash = "#product/" + encodeURIComponent("catalog:" + item.id);
      else doc.querySelector('#workspaceSidebar .workspace-link[data-workspace="' + item.id + '"]')?.click();
    }
    function open(from) {
      if (dialog.open) return;
      const text = TEXT[lang()];
      trigger = from || doc.activeElement;
      dialog.querySelector("h2").textContent = text.title;
      dialog.querySelector(".palette-hint").textContent = text.hint;
      dialog.querySelector("[data-palette-close]").textContent = text.close;
      input.placeholder = text.placeholder;
      input.setAttribute("aria-label", text.label);
      input.value = ""; active = 0; draw();
      dialog.showModal();
      root.MeloralabModalFocus?.open(dialog, trigger);
      input.focus();
    }

    input.addEventListener("input", () => { active = 0; draw(); });
    input.addEventListener("keydown", event => {
      if (event.key === "ArrowDown") { event.preventDefault(); move(1); }
      else if (event.key === "ArrowUp") { event.preventDefault(); move(-1); }
      else if (event.key === "Enter") { event.preventDefault(); choose(active); }
    });
    list.addEventListener("click", event => { const node = event.target.closest("[data-index]"); if (node) choose(Number(node.dataset.index)); });
    dialog.addEventListener("click", event => { if (event.target === dialog || event.target.closest("[data-palette-close]")) close(); });
    dialog.addEventListener("cancel", event => { event.preventDefault(); close(); });
    doc.addEventListener("click", event => { const button = event.target.closest("[data-palette-open]"); if (button) open(button); });
    doc.addEventListener("keydown", event => {
      if (event.defaultPrevented || dialog.open) return;
      const typing = event.target.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']");
      const shortcut = (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey && !typing;
      if (!shortcut && !slash) return;
      // On the overview page Ctrl+K keeps its old job: focus the page's own search box.
      if (shortcut && doc.querySelector("#overviewPage") && !doc.querySelector("#overviewPage").hidden) return;
      event.preventDefault();
      open();
    });
  }

  const api = { search };
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.MeloralabPalette = api; if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", init); else init(); }
})(globalThis);
