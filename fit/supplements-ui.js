(function (root) {
  "use strict";

  // Supplement cards: list with search and comparison, one card with its explanation, and the form.
  const logic = root.MeloraFitSupplements;
  const data = root.MeloraFitSupplementData;
  const BASE = "#fit/supplements";
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const show = value => value == null ? "" : String(value).replace(".", ",");

  root.MeloraFitSupplementScreens = function (ui) {
    const { h, t, head, backLink, say, act, controller, lang, redraw, syncBox } = ui;
    let draft = null; // The card in the form. Kept in memory only.
    let query = "";
    let chosen = ""; // The substance being compared.
    let savedId = ""; // The card just saved: its screen says so.

    const field = (label, control) => h("label", { class: "fit-label" }, h("span", null, label), control);
    const button = (label, onclick, quiet, extra) => h("button", { class: quiet ? "fit-btn fit-btn-quiet" : "fit-btn", type: "button", onclick, ...extra }, label);
    const link = (label, href) => h("a", { class: "fit-link", href }, label);
    const unitName = unit => t("supUnit" + (unit === "µg" ? "Mcg" : unit === "IU" ? "Iu" : cap(unit)));
    const formName = form => t("supForm" + cap(form));
    const typeName = type => t("supType" + cap(type));
    const amountText = (amount, unit, less) => amount == null ? "?" : (less ? "< " : "") + show(amount) + " " + unitName(unit);
    const servingText = card => card.count ? show(card.count) + " " + formName(card.form) : "";

    const stored = () => controller.records("personal_product")?.filter(record => record.category === "supplement");
    const cards = () => stored()?.map(logic.normalize).sort((a, b) => a.name.localeCompare(b.name, lang()));

    // Used by the conflict card too, where two versions of one card are compared.
    function describe(record) {
      const card = logic.normalize(record);
      return h("p", null, [card.name, card.brand, servingText(card), ...card.items.map(item => item.name + " " + amountText(item.amount, item.unit, item.less))].filter(Boolean).join(" · "));
    }

    // ---- List, search, comparison ----

    function item(card) {
      return h("li", { class: "fit-card" },
        h("h2", null, card.name),
        h("p", null, [card.brand, typeName(card.type), servingText(card)].filter(Boolean).join(" · ")),
        card.items.length ? h("p", null, card.items.slice(0, 4).map(entry => entry.name + " " + amountText(entry.amount, entry.unit, entry.less)).join(", ")) : null,
        h("div", { class: "fit-actions" },
          h("a", { class: "fit-btn", href: BASE + "/" + card.id, "aria-label": t("open") + ": " + card.name }, t("open")),
          button(t("productDelete"), () => {
            if (!root.confirm(t("supDeleteConfirm"))) return;
            if (!act(() => controller.removeRecord("personal_product", card.id))) return say(t("storageError"));
            if (draft?.id === card.id) draft = null;
            redraw();
            say(t("supDeleted"));
          }, true, { "aria-label": t("productDelete") + ": " + card.name })));
    }

    function comparison(all) {
      const options = logic.comparable(all);
      if (!options.length) return all.length ? h("p", { class: "fit-hint" }, t("supCompareNone")) : null;
      if (!options.some(option => option.key === chosen)) chosen = "";
      const out = h("div", { class: "fit-block", id: "fitCompare" });
      const label = option => data.get(option.key)?.[lang()] || option.name;
      const table = (rows, caption) => rows.length ? h("table", { class: "fit-table" },
        h("caption", { class: "fit-hint" }, caption),
        h("thead", null, h("tr", null, [t("supProduct"), t("supServing"), t("supAmount")].map(name => h("th", { scope: "col" }, name)))),
        h("tbody", null, rows.map(row => h("tr", null,
          h("th", { scope: "row" }, h("a", { class: "fit-link", href: BASE + "/" + row.card.id }, row.card.name)),
          h("td", null, servingText(row.card) || "?"),
          h("td", null, amountText(row.amount, row.unit, row.item.less)))))) : null;
      const draw = () => {
        const result = chosen ? logic.compare(all, chosen) : { mass: [], iu: [] };
        out.replaceChildren(...[table(result.mass, t("supPerServing")), table(result.iu, t("supPerServing") + " · " + unitName("IU"))].filter(Boolean));
      };
      const select = h("select", { class: "fit-input", id: "fitCompareSelect" },
        h("option", { value: "" }, t("supChoose")),
        options.map(option => h("option", { value: option.key, selected: option.key === chosen }, label(option))));
      select.addEventListener("change", () => { chosen = select.value; draw(); });
      draw();
      return h("section", { class: "fit-card", "aria-labelledby": "fitCompareHead" },
        h("h2", { id: "fitCompareHead" }, t("supCompare")),
        h("p", null, t("supCompareHint")),
        field(t("supSubstance"), select),
        out);
    }

    function list() {
      savedId = "";
      const all = cards();
      const results = h("ul", { class: "fit-list", id: "fitSupplements" });
      const none = h("p", { class: "fit-card", role: "status" });
      const fill = () => {
        const found = (all || []).filter(card => logic.matches(card, query));
        results.replaceChildren(...found.map(item));
        none.textContent = found.length ? "" : t(all.length ? "supNoMatch" : "supEmpty");
        none.hidden = found.length > 0;
      };
      const search = h("input", { class: "fit-input", type: "search", id: "fitSupSearch", value: query, autocomplete: "off" });
      search.addEventListener("input", () => { query = search.value; fill(); });
      if (all) fill();
      return [
        head(t("supTitle"), t("supIntro"), false),
        syncBox(),
        h("div", { class: "fit-actions" }, button(t("supNew"), () => { draft = null; root.location.hash = BASE + "/new"; })),
        !all ? h("p", { class: "fit-card" }, t("productsDamaged"))
          : [all.length ? field(t("supSearch"), search) : null, none, results, comparison(all)],
        h("p", { class: "fit-hint" }, t("supSafety")),
        backLink()
      ];
    }

    // ---- One card ----

    function composition(card) {
      const pieces = card.items.some(entry => logic.perPiece(card, entry) !== null);
      const columns = [t("supSubstance"), servingText(card) ? t("supPerServing") + " (" + servingText(card) + ")" : t("supPerServing")];
      if (pieces) columns.push(t("supPiece" + cap(card.form)));
      return h("table", { class: "fit-table" },
        h("thead", null, h("tr", null, columns.map(name => h("th", { scope: "col" }, name)))),
        h("tbody", null, card.items.map(entry => h("tr", null,
          h("th", { scope: "row" }, entry.name),
          h("td", null, amountText(entry.amount, entry.unit, entry.less)),
          pieces ? h("td", null, amountText(logic.perPiece(card, entry), entry.unit, entry.less)) : null))));
    }

    // What the EU allows to be claimed about each substance of the card; nothing about the product itself.
    function about(card) {
      const seen = new Map();
      for (const entry of card.items) {
        const known = logic.substance(entry.name);
        const key = known?.id || entry.name;
        if (!seen.has(key)) seen.set(key, { known, name: known ? known[lang()] : entry.name });
      }
      if (!seen.size) return null;
      const block = ({ known, name }) => {
        const body = !known ? h("p", null, t("supUnknown"))
          : !known.claims.length ? h("p", null, t("supNoClaim"))
            : h("ul", { class: "fit-claims" }, known.claims.map(claim => h("li", null,
              h("span", null, claim[lang()]),
              h("span", { class: "fit-hint" }, data.CONDITIONS[claim.condition][lang()]))));
        return h("div", { class: "fit-block" }, h("h3", null, name), body);
      };
      return h("section", { class: "fit-card", "aria-labelledby": "fitAboutHead" },
        h("h2", { id: "fitAboutHead" }, t("supAbout")),
        h("p", null, t("supAboutNote")),
        [...seen.values()].map(block),
        h("p", null, h("a", { class: "fit-link", href: data.SOURCE.url, target: "_blank", rel: "noopener noreferrer" }, t("supSource"))));
    }

    function view(id) {
      const record = stored()?.find(entry => entry.id === id);
      if (!record) return [head(t("supTitle"), t("supMissing"), false), h("p", null, link(t("supList"), BASE)), backLink()];
      const card = logic.normalize(record);
      // Editing starts from what is shown here, not from changes left unsaved earlier.
      if (draft?.key === id) draft = null;
      const said = savedId === id;
      savedId = "";
      const date = card.confirmedAt ? new Date(card.confirmedAt).toLocaleDateString(lang() === "de" ? "de-DE" : "ru-RU") : "";
      const printed = (title, text) => text ? h("div", { class: "fit-block" }, h("h3", null, title), h("p", { class: "fit-recognised" }, text)) : null;
      return [
        head(card.name, [card.brand, typeName(card.type)].filter(Boolean).join(" · "), false),
        syncBox(),
        h("section", { class: "fit-card", "aria-labelledby": "fitItemsHead" },
          h("h2", { id: "fitItemsHead" }, t("supItems")),
          said ? h("p", { class: "fit-note", role: "status" }, t("supSaved")) : null,
          h("p", { class: "fit-hint" }, date ? t("supVerified") + " " + date : t("supUnverified")),
          card.gtin ? h("p", { class: "fit-hint" }, t("barcode") + ": " + card.gtin) : null,
          card.items.length ? composition(card) : h("p", null, t("supNoItems")),
          printed(t("supWarnings"), card.warnings),
          printed(t("supIngredients"), card.ingredients),
          h("div", { class: "fit-actions" }, h("a", { class: "fit-btn", href: BASE + "/" + card.id + "/edit" }, t("edit")))),
        about(card),
        h("p", { class: "fit-hint" }, t("supSafety")),
        h("p", null, link(t("supList"), BASE)),
        backLink()
      ];
    }

    // ---- Form ----

    const emptyRow = () => ({ name: "", amount: "", unit: "mg" });

    function draftFrom(card, key) {
      const rows = (card.items || []).map(entry => ({ name: entry.name, amount: (entry.less ? "<" : "") + show(entry.amount), unit: entry.unit }));
      return {
        scope: controller.scope(), key, id: card.id || null, name: card.name || "", brand: card.brand || "", gtin: card.gtin || "",
        type: card.type || "other", count: show(card.count), form: card.form || "capsule", rows: rows.length ? rows : [emptyRow()],
        ingredients: card.ingredients || "", warnings: card.warnings || "", checked: Boolean(card.confirmedAt)
      };
    }

    // Name, brand, barcode and ingredients of a scanned product start a supplement card.
    function prefill(card) {
      draft = draftFrom({ name: card.name, brand: card.brand, gtin: card.gtin, ingredients: card.ingredients }, "new");
      root.location.hash = BASE + "/new";
    }

    function edit(id) {
      const key = id || "new";
      if (!draft || draft.key !== key || draft.scope !== controller.scope()) {
        const record = id ? stored()?.find(entry => entry.id === id) : null;
        if (id && !record) return view(id);
        draft = draftFrom(record ? logic.normalize(record) : {}, key);
      }
      const current = draft;
      const note = h("p", { class: "fit-note", role: "status", id: "fitSupNote" });
      const rows = h("ul", { class: "fit-sup-rows", id: "fitRows" });
      const inputs = {};

      const bind = (node, target, name) => {
        node.addEventListener("input", () => { target[name] = node.type === "checkbox" ? node.checked : node.value; note.textContent = ""; });
        return node;
      };
      const text = (name, attrs) => (inputs[name] = bind(h("input", { class: "fit-input", name, value: current[name], autocomplete: "off", ...attrs }), current, name));
      const select = (target, name, options, attrs) => bind(h("select", { class: "fit-input", name, ...attrs },
        options.map(([key, label]) => h("option", { value: key, selected: key === target[name] }, label))), target, name);
      const area = (name, max) => bind(h("textarea", { class: "fit-input", name, rows: "3", maxlength: max }, current[name]), current, name);

      function row(entry, index) {
        const number = " " + (index + 1);
        return h("li", { class: "fit-sup-row" },
          field(t("supSubstance") + number, bind(h("input", { class: "fit-input", name: "item", value: entry.name, maxlength: "60", list: "fitSubstances", autocomplete: "off" }), entry, "name")),
          field(t("supAmount") + number, bind(h("input", { class: "fit-input", name: "amount", value: entry.amount, inputmode: "decimal", autocomplete: "off" }), entry, "amount")),
          field(t("supUnit") + number, select(entry, "unit", logic.UNITS.map(unit => [unit, unitName(unit)]))),
          button("×", () => {
            current.rows.splice(index, 1);
            if (!current.rows.length) current.rows.push(emptyRow());
            fill();
            add.focus();
          }, true, { "aria-label": t("supRemoveItem") + number }));
      }
      const fill = () => {
        rows.replaceChildren(...current.rows.map(row));
        add.disabled = current.rows.length >= logic.MAX_ITEMS;
      };
      const add = button(t("supAddItem"), () => {
        current.rows.push(emptyRow());
        fill();
        rows.lastElementChild.querySelector("input").focus();
      }, true, { id: "fitAddRow" });
      fill();

      function save(event) {
        event.preventDefault();
        const { card, errors } = logic.read(current);
        if (errors.length) {
          const first = errors[0];
          note.textContent = first.field === "row" ? t("supErrRow") + " " + first.row : t(first.field === "name" ? "err_name" : "err_serving");
          (first.field === "row" ? rows.children[first.row - 1].querySelector("input") : inputs[first.field]).focus();
          return;
        }
        const record = {
          ...card, id: current.id || root.MeloraFitStore.newId(), kind: "personal_product", category: "supplement",
          confirmedAt: current.checked ? new Date().toISOString() : ""
        };
        if (!act(() => controller.saveRecord(record))) {
          note.textContent = t("storageError");
          return;
        }
        // A second tap before the screen changes rewrites this card instead of adding another.
        current.id = savedId = record.id;
        draft = null;
        root.location.hash = BASE + "/" + record.id;
      }

      const form = h("form", { class: "fit-card fit-form", id: "fitSupForm", novalidate: true },
        h("div", { class: "fit-grid" },
          field(t("nameLabel"), text("name", { maxlength: "80" })),
          field(t("brandLabel"), text("brand", { maxlength: "60" })),
          field(t("supType"), select(current, "type", logic.TYPES.map(type => [type, typeName(type)]))),
          field(t("supCount"), text("count", { inputmode: "decimal" })),
          field(t("supForm"), select(current, "form", logic.FORMS.map(key => [key, formName(key)])))),
        current.gtin ? h("p", { class: "fit-hint" }, t("barcode") + ": " + current.gtin) : null,
        h("fieldset", { class: "fit-field" }, h("legend", null, t("supItems")),
          h("p", { class: "fit-hint" }, t("supItemsHint")),
          rows,
          h("div", { class: "fit-actions" }, add),
          h("datalist", { id: "fitSubstances" }, data.ALL.map(entry => h("option", { value: entry[lang()] })))),
        field(t("supWarnings"), area("warnings", "1000")),
        field(t("supIngredients"), area("ingredients", "2000")),
        h("label", { class: "fit-choice" }, bind(h("input", { type: "checkbox", id: "fitSupChecked", checked: current.checked }), current, "checked"), h("span", null, t("checkedLabel"))),
        h("div", { class: "fit-actions" }, h("button", { class: "fit-btn", type: "submit" }, t("supSave"))),
        note);
      form.addEventListener("submit", save);

      return [
        head(t(current.id ? "supEdit" : "supNew"), t("supSafety"), false),
        syncBox(),
        form,
        h("p", null, link(t("supList"), BASE)),
        backLink()
      ];
    }

    return {
      describe, prefill,
      screen([first, second]) {
        if (!first) return { key: "supplements", title: "supTitle", body: list() };
        if (first === "new") return { key: "supplements-new", title: "supNew", body: edit(null) };
        if (second === "edit") return { key: "supplements-edit", title: "supEdit", body: edit(first) };
        return { key: "supplements-card", title: "supTitle", body: view(first) };
      },
      // What the list shows; the form keeps what is typed and is not redrawn for new data.
      watched: ([first, second]) => first === "new" || second === "edit" ? null : stored(),
      reset() {
        draft = null;
        query = chosen = savedId = "";
      }
    };
  };
})(globalThis);
