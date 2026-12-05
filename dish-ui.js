(function (root) {
  "use strict";

  const words = {
    create: ["Создать блюдо", "Gericht erstellen"],
    dishes: ["Мои блюда", "Meine Gerichte"],
    own: ["Моё блюдо", "Eigenes Gericht"],
    back: ["Назад к списку", "Zurück zur Liste"],
    intro: ["Сохранённые рецептуры: состав, масса и пищевая ценность. Хранятся в этом браузере и входят в экспорт данных аккаунта.", "Gespeicherte Rezepte: Zutaten, Gewicht und Nährwerte. Sie liegen in diesem Browser und sind im Datenexport des Kontos enthalten."],
    search: ["Поиск по блюдам", "Gerichte suchen"],
    searchEmpty: ["Ничего не найдено. Измени запрос.", "Nichts gefunden. Ändere die Suche."],
    ingredientsCount: ["ингредиентов", "Zutaten"],
    perPortionShort: ["на порцию", "pro Portion"],
    noEnergy: ["нет данных", "keine Angaben"],
    ru: ["Название (RU)", "Name (RU)"],
    de: ["Название (DE, необязательно)", "Name (DE, optional)"],
    ingredients: ["Ингредиенты", "Zutaten"],
    catalog: ["Найти продукт…", "Lebensmittel suchen …"],
    noProduct: ["Подходящих продуктов нет.", "Keine passenden Lebensmittel."],
    ownName: ["Название ингредиента", "Name der Zutat"],
    catalogAdd: ["Продукт из каталога", "Lebensmittel aus dem Katalog"],
    customAdd: ["Свой ингредиент", "Eigene Zutat"],
    removeIngredient: ["Убрать ингредиент", "Zutat entfernen"],
    grams: ["Масса ингредиента, г", "Gewicht der Zutat, g"],
    cookedMass: ["Масса готового блюда, г (необязательно)", "Gewicht des fertigen Gerichts, g (optional)"],
    cookedHint: ["Если при готовке вес меняется, укажи вес готового блюда.", "Falls sich das Gewicht beim Kochen ändert, gib das Gewicht des fertigen Gerichts an."],
    portionMode: ["Размер порции по", "Portionsgröße nach"],
    count: ["Числу порций", "Anzahl der Portionen"],
    weight: ["Массе порции", "Portionsgewicht"],
    portions: ["Число порций", "Anzahl der Portionen"],
    portionMass: ["Масса порции, г", "Portionsgewicht, g"],
    save: ["Сохранить блюдо", "Gericht speichern"],
    saveUse: ["Сохранить и добавить в дневник", "Speichern und zum Tagebuch hinzufügen"],
    use: ["Добавить в дневник", "Zum Tagebuch hinzufügen"],
    edit: ["Изменить", "Bearbeiten"],
    editTitle: ["Изменить блюдо", "Gericht bearbeiten"],
    duplicate: ["Дублировать", "Duplizieren"],
    remove: ["Удалить", "Löschen"],
    undo: ["Отменить удаление", "Löschen rückgängig machen"],
    export: ["Экспорт JSON", "JSON exportieren"],
    import: ["Импорт JSON", "JSON importieren"],
    empty: ["Здесь появятся сохранённые блюда.", "Hier erscheinen deine gespeicherten Gerichte."],
    stored: ["Блюдо сохранено в этом браузере.", "Das Gericht wurde in diesem Browser gespeichert."],
    deleted: ["Блюдо удалено.", "Das Gericht wurde gelöscht."],
    restored: ["Блюдо восстановлено.", "Das Gericht wurde wiederhergestellt."],
    imported: ["Импортировано блюд", "Importierte Gerichte"],
    importError: ["Проверь файл и повтори импорт. Подходит JSON из раздела «Мои блюда».", "Prüfe die Datei und versuche es erneut. Verwende JSON aus „Meine Gerichte“."],
    copyCreated: ["Копия создана", "Kopie erstellt"],
      saveError: ["Не удалось сохранить блюдо. Проверь доступность хранилища браузера.", "Das Gericht konnte nicht gespeichert werden. Prüfe den Browserspeicher."],
    readError: ["Не удалось прочитать сохранённые блюда.", "Die gespeicherten Gerichte konnten nicht gelesen werden."],
    nameError: ["Введи название длиной от 1 до 80 символов.", "Gib einen Namen mit 1 bis 80 Zeichen ein."],
    ingredientError: ["Выбери продукт из списка.", "Wähle ein Lebensmittel aus der Liste."],
    ingredientRequired: ["Добавь от 1 до 100 ингредиентов.", "Füge 1 bis 100 Zutaten hinzu."],
    massError: ["Введи массу от 0,01 до 100 000 г.", "Gib ein Gewicht zwischen 0,01 und 100.000 g ein."],
    countError: ["Введи целое число от 1 до 1000.", "Gib eine ganze Zahl zwischen 1 und 1.000 ein."],
    countRangeError: ["Число порций должно давать от 0,001 до 5000 г на порцию.", "Die Anzahl muss ein Gewicht zwischen 0,001 und 5.000 g pro Portion ergeben."],
    portionError: ["Введи от 0,001 до 5000 г. Порция не может быть тяжелее блюда.", "Gib 0,001 bis 5.000 g ein. Die Portion darf nicht schwerer als das Gericht sein."],
    energyError: ["Введи число от 0 до 1000 ккал.", "Gib einen Wert zwischen 0 und 1.000 kcal ein."],
    nutrientError: ["Введи число от 0 до 100 г.", "Gib einen Wert zwischen 0 und 100 g ein."],
    optional: ["необязательно", "optional"],
    table: ["Средняя пищевая ценность", "Durchschnittliche Nährwerte"],
    tableMetric: ["Показатель", "Nährwert"],
    ingredientMetrics: ["Значения на 100 г ингредиента", "Angaben pro 100 g Zutat"],
    per100: ["На 100 г", "Pro 100 g"],
    perPortion: ["На порцию", "Pro Portion"],
    totalGrams: ["Готовое блюдо", "Fertiges Gericht"],
    kcal: ["Энергетическая ценность", "Brennwert"],
    fat: ["Жиры", "Fett"],
    saturated: ["из них насыщенные жирные кислоты", "davon gesättigte Fettsäuren"],
    carb: ["Углеводы", "Kohlenhydrate"],
    sugars: ["из них сахара", "davon Zucker"],
    p: ["Белки", "Eiweiß"],
    fiber: ["Клетчатка", "Ballaststoffe"],
    salt: ["Соль", "Salz"],
    energyUnit: ["ккал", "kcal"],
    kj: ["кДж", "kJ"],
    gramsUnit: ["г", "g"],
    computed: ["кДж рассчитаны из ккал по коэффициенту 4,184.", "kJ aus kcal mit dem Faktor 4,184 berechnet."],
    partial: ["Частичные данные", "Unvollständige Angaben"],
    missing: ["Нет данных у", "Keine Angaben für"],
    estimate: ["Значения рассчитаны по справочным данным и ориентировочны. Они не заменяют лабораторный анализ и официальную маркировку.", "Die anhand von Referenzdaten berechneten Werte dienen zur Orientierung. Sie ersetzen weder eine Laboranalyse noch eine offizielle Kennzeichnung."]
  };

  function label(key, language) {
    return words[key][language === "de" ? 1 : 0];
  }

  function mount({ storage, products, searchProducts, getLanguage, getScope, openCalculator, drawer, escape }) {
    const logic = root.MeloralabDishLogic;
    const store = logic.createDishStore(storage);
    const builder = document.getElementById("dishBuilder");
    const listView = document.getElementById("dishListView");
    const search = document.getElementById("dishSearch");
    const emptyState = document.getElementById("dishEmpty");
    const calculator = document.getElementById("calculatorView");
    const list = document.getElementById("dishList");
    const listStatus = document.getElementById("dishListStatus");
    const form = document.getElementById("dishForm");
    const ingredients = document.getElementById("dishIngredients");
    const preview = document.getElementById("dishNutrition");
 const intelligence = document.getElementById("dishIntelligence");
    const builderStatus = document.getElementById("dishBuilderStatus");
    const fileInput = document.getElementById("dishImportFile");
    const drawerEntry = document.getElementById("dishCreateInCalculator");
    const rows = new Map();
    let nextRow = 0, editId = null, draftKey = null, validateNow = false, originalTrigger = null;
    let scope = getScope(), cachedRaw, cachedProducts = [];
    const t = key => label(key, getLanguage());
    const number = value => value.toLocaleString(getLanguage(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const mass = value => value.toLocaleString(getLanguage(), { maximumFractionDigits: 3 }) + " " + t("gramsUnit");
    const ingredientName = ingredient => getLanguage() === "de" ? ingredient.de || ingredient.name : ingredient.name;
    const recipeName = dish => getLanguage() === "de" ? dish.de || dish.ru : dish.ru;
    const report = (element, key) => { element.textContent = key ? t(key) : ""; };

    function calculatorProducts() {
      try {
        const raw = storage.getItem(logic.storageKey);
        if (raw !== cachedRaw) {
          cachedProducts = store.read().items.map(logic.asCalculatorProduct);
          cachedRaw = raw;
        }
        return cachedProducts;
      } catch {
        return [];
      }
    }

    function refreshLabels(element) {
      for (const node of element.querySelectorAll("[data-dish-t]")) {
        node.textContent = t(node.dataset.dishT);
      }
      for (const row of rows.values()) {
        if (row.input) {
          row.input.placeholder = t("catalog");
          row.selectedText.textContent = row.selected ? ingredientName(row.selected) : "";
          if (row.open) row.renderOptions();
        }
      }
    }

    function localizedText(key) {
      return '<span data-dish-t="' + key + '">' + escape(t(key)) + '</span>';
    }

    function fieldMarkup(prefix, key, labelKey, inputmode, optional = false, unit) {
      const id = prefix + key;
      return '<label for="' + id + '">' + localizedText(labelKey)
        + (unit ? " (" + localizedText(unit) + ")" : "")
        + (optional ? ' <small>(' + localizedText("optional") + ')</small>' : "")
        + '</label><input id="' + id + '" data-dish-field="' + key + '" aria-describedby="' + id + '-error"'
        + (inputmode ? ' inputmode="decimal"' : ' maxlength="80"')
        + '><small id="' + id + '-error" class="calculator-error"></small>';
    }

    function makeRow(initial = {}, custom = false) {
      const key = "dish-row-" + ++nextRow + "-";
      const fieldset = document.createElement("fieldset");
      const row = { element: fieldset, selected: custom ? null : (initial.productId ? initial : null), custom, active: -1, options: [], open: false };
      fieldset.className = "dish-ingredient";
      const itemLabel = custom ? "customAdd" : "catalogAdd";
      const fields = custom
        ? '<div class="dish-field">' + fieldMarkup(key, "name", "ownName") + '</div>'
          + '<p class="calculator-note">' + localizedText("ingredientMetrics") + '</p><div class="dish-manual-grid">' + logic.metricKeys.map(metric =>
            '<div class="dish-field">' + fieldMarkup(key, metric, metric, true, !logic.requiredMetrics.includes(metric), metric === "kcal" ? "energyUnit" : "gramsUnit") + '</div>'
          ).join("") + '</div>'
        : '<div class="dish-field"><label id="' + key + 'label" for="' + key + 'name">' + localizedText("catalogAdd") + '</label>'
          + '<input id="' + key + 'name" data-dish-field="name" type="text" role="combobox" aria-autocomplete="list"'
          + ' aria-expanded="false" aria-controls="' + key + 'options" aria-describedby="' + key + 'selected ' + key + 'name-error" autocomplete="off">'
          + '<ul id="' + key + 'options" role="listbox" aria-labelledby="' + key + 'label' + '" class="calculator-options" hidden></ul>'
          + '<small role="status" class="calculator-note"></small><small id="' + key + 'selected" class="calculator-note"></small>'
          + '<small id="' + key + 'name-error" class="calculator-error"></small></div>';
      fieldset.innerHTML = '<legend>' + localizedText(itemLabel) + '</legend>' + fields
        + '<div class="dish-field">' + fieldMarkup(key, "grams", "grams", true) + '</div>'
        + '<button class="btn ghost" type="button" data-dish-remove-row>' + localizedText("removeIngredient") + '</button>';
      const readField = name => fieldset.querySelector('[data-dish-field="' + name + '"]');
      readField("grams").value = initial.grams ?? "";
      if (custom) {
        readField("name").value = initial.name || "";
        for (const metric of logic.metricKeys) readField(metric).value = initial.per100?.[metric] ?? "";
      } else {
        row.input = readField("name");
        row.selectedText = fieldset.querySelector("#" + key + "selected");
        const options = fieldset.querySelector("ul");
        const searchStatus = fieldset.querySelector('[role="status"]');
        row.input.placeholder = t("catalog");
        row.selectedText.textContent = row.selected ? ingredientName(row.selected) : "";
        row.renderOptions = () => {
          row.options = row.open ? searchProducts(products, row.input.value, getLanguage()) : [];
          row.active = -1;
          options.innerHTML = row.options.map((product, index) =>
            '<li id="' + key + 'option-' + index + '" role="option" aria-selected="false" data-index="' + index + '">'
            + escape(product[getLanguage()]) + '</li>'
          ).join("");
          options.hidden = !row.options.length;
          row.input.setAttribute("aria-expanded", String(row.options.length > 0));
          row.input.removeAttribute("aria-activedescendant");
          report(searchStatus, row.open && !row.options.length ? "noProduct" : "");
        };
        const open = () => { row.open = true; row.renderOptions(); };
        const close = () => { row.open = false; row.renderOptions(); };
        const choose = index => {
          const product = row.options[index];
          if (!product) return;
          row.selected = logic.catalogIngredient(product);
          row.selectedText.textContent = ingredientName(row.selected);
          row.input.value = "";
          readField("grams").focus();
          updatePreview();
        };
        row.input.addEventListener("focus", open);
        row.input.addEventListener("click", () => { if (!row.open) open(); });
        row.input.addEventListener("input", open);
        row.input.addEventListener("blur", close);
        options.addEventListener("pointerdown", event => event.preventDefault());
        options.addEventListener("click", event => {
          const option = event.target.closest("[data-index]");
          if (option) choose(Number(option.dataset.index));
        });
        row.input.addEventListener("keydown", event => {
          if (event.isComposing) return;
          if (event.key === "Escape" && (row.open || row.input.value)) {
            event.preventDefault();
            row.input.value = "";
            close();
            updatePreview();
          }
          if (event.key === "Enter") {
            event.preventDefault();
            choose(row.active >= 0 ? row.active : row.input.value.trim() ? 0 : -1);
          }
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          if (!row.open) open();
          const count = row.options.length;
          if (!count) return;
          row.active = event.key === "ArrowDown" ? (row.active + 1) % count : (row.active <= 0 ? count - 1 : row.active - 1);
          [...options.children].forEach((option, index) => option.setAttribute("aria-selected", String(index === row.active)));
          const option = options.children[row.active];
          row.input.setAttribute("aria-activedescendant", option.id);
          option.scrollIntoView({ block: "nearest" });
        });
      }
      row.read = () => custom
        ? { name: readField("name").value, grams: readField("grams").value,
          per100: Object.fromEntries(logic.metricKeys.map(metric => [metric, readField(metric).value])) }
        : { ...(!row.input.value.trim() && row.selected), grams: readField("grams").value };
      rows.set(fieldset, row);
      ingredients.append(fieldset);
      return readField("name");
    }

    function currentDraft() {
      return {
        id: editId, ru: form.elements.ru.value, de: form.elements.de.value,
        cookedMass: form.elements.cookedMass.value, portionMode: form.elements.portionMode.value,
        portions: form.elements.portions.value, portionMass: form.elements.portionMass.value,
        ingredients: [...rows.values()].map(row => row.read())
      };
    }

    function fieldErrors(container, errors) {
      for (const input of container.querySelectorAll("[data-dish-field]")) {
        if (container === form && ingredients.contains(input)) continue;
        const error = errors[input.dataset.dishField];
        input.setAttribute("aria-invalid", String(Boolean(error)));
        report(document.getElementById(input.id + "-error"), error);
      }
    }

    function renderNutrition(result) {
      if (!result) {
        preview.innerHTML = "";
        return;
      }
      const formatMetric = (value, key) => {
        if (value === null) return "—";
        if (key === "kcal") return number(value * 4.184) + " " + t("kj") + " / " + number(value) + " " + t("energyUnit");
        return number(value) + " " + t("gramsUnit");
      };
      const rows = logic.metricKeys.filter(key => result.per100[key] !== null || logic.requiredMetrics.includes(key)).map(key => {
        const isSubrow = key === "saturated" || key === "sugars";
        return '<tr' + (isSubrow ? ' class="dish-subrow"' : '') + '><th scope="row">' + escape(t(key)) + '</th><td>'
          + escape(formatMetric(result.per100[key], key)) + '</td><td>' + escape(formatMetric(result.perPortion[key], key)) + '</td></tr>';
      }).join("");
      const missing = Object.entries(result.missing).filter(([, names]) => names.length).map(([key, names]) =>
        '<li><strong>' + escape(t(key)) + '</strong> — ' + escape(t("missing")) + ' '
        + escape([...new Set(names.map(ingredientName))].join(", ")) + '</li>'
      ).join("");
      const missingOpen = Boolean(preview.querySelector("details[open]"));
      preview.innerHTML = '<table><caption>' + escape(t("table")) + '</caption><thead><tr><th scope="col">'
        + escape(t("tableMetric")) + '</th><th scope="col">' + escape(t("per100"))
        + '</th><th scope="col">' + escape(t("perPortion")) + '<small>' + escape(mass(result.portionGrams))
        + '</small></th></tr></thead><tbody>' + rows + '</tbody></table>'
        + '<p>' + escape(t("totalGrams") + " · " + mass(result.totalGrams)) + '</p>'
        + (result.per100.kcal === null ? "" : '<p>' + escape(t("computed")) + '</p>')
        + (missing ? '<details' + (missingOpen ? " open" : "") + '><summary>' + escape(t("partial")) + '</summary><ul>' + missing + '</ul></details>' : "")
        + '<p>' + escape(t("estimate")) + '</p>';
    }

    function updatePreview() {
      const draft = currentDraft();
      const byWeight = draft.portionMode === "weight";
      form.elements.portionMass.closest(".dish-field").hidden = !byWeight;
      form.elements.portions.closest(".dish-field").hidden = byWeight;
      const { recipe, nutrition, errors } = logic.buildRecipe(draft);
      if (validateNow) {
        fieldErrors(form, errors);
        [...rows.keys()].forEach((row, index) => fieldErrors(row, errors.ingredients[index]));
        report(document.getElementById("dishIngredientError"), errors.list);
      }
      for (const button of form.querySelectorAll("[data-dish-add-row]")) button.disabled = rows.size >= logic.maxIngredients;
      renderNutrition(nutrition);
      if (root.MeloraRecipeIntelligence && root.MeloraRecipeIntelligenceUI && intelligence) {
        if (recipe && nutrition) {
          const analysis = root.MeloraRecipeIntelligence.analyze(recipe, nutrition);
          const saved = store.read().items.map(item => {
            const built = logic.buildRecipe(item);
            return built.nutrition ? { recipe: item, nutrition: built.nutrition, analysis: root.MeloraRecipeIntelligence.analyze(item, built.nutrition) } : null;
          }).filter(Boolean);
          root.MeloraRecipeIntelligenceUI.render(intelligence, {
            recipe, nutrition, analysis, lang: getLanguage(), saved,
            recipeId: editId,
            draftKey,
            scope,
            onScaleCopy: scaled => {
              const built = logic.buildRecipe({ ...scaled, id: undefined });
              if (!built.recipe) return { error: "limits" };
              try {
                const savedCopy = store.save({ ...scaled, id: undefined });
                renderList();
                report(builderStatus, "copyCreated");
                updatePreview();
                return { saved: savedCopy };
              } catch (error) {
                return { error: "save" };
              }
            }
          });
        } else {
          intelligence.hidden = true;
          intelligence.innerHTML = "";
        }
      }
      return recipe;
    }

    function show(recipe, trigger) {
      root.MeloralabNavigation.showRecipes();
      if (document.getElementById("nutritionDrawer")?.classList.contains("open")) root.MeloralabNavigation.closeDrawer();
      originalTrigger = trigger;
      editId = recipe?.id ?? null;
      draftKey = editId ? null : "draft:" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
      const heading = document.getElementById("dishBuilderTitle");
      heading.dataset.dishT = editId ? "editTitle" : "create";
      heading.textContent = t(heading.dataset.dishT);
      validateNow = false;
      form.reset();
      report(builderStatus);
      fieldErrors(form, {});
      report(document.getElementById("dishIngredientError"));
      ingredients.replaceChildren();
      rows.clear();
      for (const key of ["ru", "de", "cookedMass", "portionMode", "portions", "portionMass"]) {
        if (recipe?.[key] != null) form.elements[key].value = recipe[key];
      }
      for (const ingredient of recipe?.ingredients || [{}]) makeRow(ingredient, ingredient.productId === null);
      listView.hidden = true;
      builder.hidden = false;
      updatePreview();
      // Don't steal focus if the user has already started entering a title or an
      // ingredient before this deferred autofocus runs (and close its suggestions).
      requestAnimationFrame(() => {
        if (!builder.hidden && !builder.contains(document.activeElement)) form.elements.ru.focus();
      });
    }

    function close(restoreFocus = false) {
      if (builder.hidden) return;
      if (root.MeloraRecipeIntelligenceUI && draftKey) root.MeloraRecipeIntelligenceUI.onCancel(scope, draftKey);
      draftKey = null;
      builder.hidden = true;
      listView.hidden = false;
      if (restoreFocus) {
        const target = originalTrigger && document.contains(originalTrigger) && !originalTrigger.hidden
          ? originalTrigger : document.getElementById("dishCreateInDiary");
        target?.focus();
      }
      ingredients.replaceChildren();
      rows.clear();
      preview.replaceChildren();
      originalTrigger = null;
    }

    function use(dish, trigger) {
      const product = logic.asCalculatorProduct(dish);
      close();
      openCalculator({ productId: product.id, grams: product.portionGrams, focusMass: true, trigger,
        ...(document.getElementById("diaryPage").hidden ? {} : { returnTo: "diary" }) });
    }

    const listActions = ["use", "edit", "duplicate", "remove"];

    function dishMeta(dish) {
      const parts = [];
      const { nutrition } = logic.buildRecipe(dish);
      if (nutrition) {
        parts.push(mass(nutrition.totalGrams));
        const kcal = nutrition.perPortion.kcal;
        parts.push((kcal === null ? t("noEnergy") : number(kcal) + " " + t("energyUnit")) + " " + t("perPortionShort"));
      }
      parts.push(t("ingredientsCount") + ": " + (dish.ingredients?.length || 0));
      return parts.join(" · ");
    }

    function renderList() {
      try {
        const { items, undo } = store.read();
        document.getElementById("dishUndo").hidden = !undo;
        document.getElementById("dishExport").disabled = !items.length;
        const language = getLanguage();
        const query = (search?.value || "").trim().toLocaleLowerCase(language);
        const visible = query
          ? items.filter(dish => [dish.ru, dish.de].filter(Boolean)
              .some(name => name.toLocaleLowerCase(language).includes(query)))
          : items;
        list.replaceChildren();
        for (const dish of visible) {
          const row = document.createElement("li");
          row.dataset.dishId = dish.id;
          row.innerHTML = "<div class=\"dish-row-main\"><strong class=\"dish-name\"></strong><p class=\"dish-meta\"></p></div><div class=\"dish-actions\">"
            + listActions.map(action => '<button class="btn ghost" type="button" data-dish-action="' + action + '" data-dish-t="' + action + '"></button>').join("")
            + "</div>";
          row.querySelector(".dish-name").textContent = recipeName(dish);
          row.querySelector(".dish-meta").textContent = dishMeta(dish);
          for (const button of row.querySelectorAll("button")) {
            button.textContent = t(button.dataset.dishT);
            button.setAttribute("aria-label", button.textContent + " · " + recipeName(dish));
          }
          list.append(row);
        }
        if (emptyState) {
          emptyState.hidden = visible.length > 0;
          emptyState.textContent = query ? t("searchEmpty") : t("empty");
        }
        listStatus.textContent = "";
      } catch {
        document.getElementById("dishUndo").hidden = true;
        document.getElementById("dishExport").disabled = true;
        list.replaceChildren();
        if (emptyState) emptyState.hidden = false;
        report(listStatus, "readError");
      }
    }

    function notifyChanged() { root.dispatchEvent(new Event("meloralab:dishes-changed")); }
    root.addEventListener("meloralab:account-data-loaded", () => { if (builder.hidden) renderList(); });

    form.addEventListener("input", event => {
      if (event.target.hasAttribute("data-dish-field") || event.target === form.elements.portionMode) updatePreview();
    });
    form.addEventListener("click", event => {
      const addButton = event.target.closest("[data-dish-add-row]");
      const removeButton = event.target.closest("[data-dish-remove-row]");
      if (addButton && rows.size < logic.maxIngredients) makeRow({}, addButton.dataset.dishAddRow === "custom").focus();
      if (removeButton) {
        const row = removeButton.closest("fieldset");
        rows.delete(row);
        row.remove();
        form.querySelector("[data-dish-add-row]").focus();
      }
      if (addButton || removeButton) updatePreview();
    });
    form.addEventListener("submit", event => {
      event.preventDefault();
      validateNow = true;
      const recipe = updatePreview();
      if (!recipe) {
        (form.querySelector('[aria-invalid="true"]:not([disabled])') || form.querySelector("[data-dish-add-row]")).focus();
        return;
      }
      try {
        const saved = store.save({ ...recipe, id: editId });
        if (root.MeloraRecipeIntelligenceUI && draftKey) root.MeloraRecipeIntelligenceUI.onSaved(scope, draftKey, saved.id);
        draftKey = null;
        editId = saved.id;
        renderList();
        notifyChanged();
        if (event.submitter?.id === "dishSaveUse") use(saved, originalTrigger);
        else {
          close();
          list.querySelector('[data-dish-id="' + saved.id + '"] [data-dish-action="edit"]')?.focus();
          report(listStatus, "stored");
        }
      } catch {
        report(builderStatus, "saveError");
      }
    });
    if (search) search.addEventListener("input", renderList);
    document.getElementById("dishBack").addEventListener("click", () => close(true));
    for (const entry of [drawerEntry, document.getElementById("dishCreateInDiary")]) {
      entry.addEventListener("click", () => show(null, entry));
    }
    list.addEventListener("click", event => {
      const button = event.target.closest("[data-dish-action]");
      if (!button) return;
      try {
        const id = button.closest("[data-dish-id]").dataset.dishId;
        const dish = store.read().items.find(item => item.id === id);
        if (!dish) return renderList();
        switch (button.dataset.dishAction) {
          case "use": use(dish, button); break;
          case "edit": show(dish, button); break;
          case "duplicate": {
            const duplicate = store.duplicate(dish.id);
            renderList();
            notifyChanged();
            list.querySelector('[data-dish-id="' + duplicate.id + '"] [data-dish-action="edit"]').focus();
            report(listStatus, "stored");
            break;
          }
          case "remove":
            store.remove(dish.id);
            renderList();
            notifyChanged();
            document.getElementById("dishUndo").focus();
            report(listStatus, "deleted");
            break;
        }
      } catch {
        report(listStatus, "saveError");
      }
    });
    document.getElementById("dishUndo").addEventListener("click", () => {
      try {
        const restored = store.restore();
        if (restored && root.MeloraDishSync) (() => { const scope = root.MeloralabAccountSync?.getState?.().scope || "guest"; const revision = root.MeloraDishSync.revisionFor(storage, scope, restored.id); if (revision) root.MeloraDishSync.markRestore(storage, scope, restored.id, revision); })();
        renderList();
        if (restored) notifyChanged();
        if (restored) {
          list.querySelector('[data-dish-id="' + restored.id + '"] button').focus();
          report(listStatus, "restored");
        }
      } catch {
        report(listStatus, "saveError");
      }
    });
    document.getElementById("dishExport").addEventListener("click", () => {
      try {
        const url = URL.createObjectURL(new Blob([store.exportRecipes()], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "melora-dishes.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch { report(listStatus, "readError"); }
    });
    document.getElementById("dishImport").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      if (!file) return;
      const initialScope = getScope();
      fileInput.value = "";
      try {
        if (file.size > 1_000_000) throw new Error("Invalid dishes import");
        const raw = await file.text();
        if (initialScope !== getScope()) return;
        const count = store.importRecipes(raw);
        renderList();
        notifyChanged();
        listStatus.textContent = t("imported") + " · " + count.toLocaleString(getLanguage());
      } catch { report(listStatus, "importError"); }
    });

    function onScopeChange() {
      const nextScope = getScope();
      if (scope === nextScope) return false;
      // A draft belongs to the account that opened it, even during a scope switch.
      close(true);
      scope = nextScope;
      cachedRaw = undefined;
      report(listStatus);
      renderList();
      return true;
    }

    function localize() {
      refreshLabels(document);
      if (search) {
        search.placeholder = t("search");
        search.setAttribute("aria-label", t("search"));
      }
      report(listStatus);
      report(builderStatus);
      renderList();
      if (!builder.hidden) updatePreview();
    }
    localize();
    function listRecipes() { try { return store.read().items; } catch { return []; } }
    return { calculatorProducts, close, localize, onScopeChange, listRecipes, create: trigger => show(null, trigger) };
  }

  root.MeloralabDishUI = { mount, label };
})(globalThis);
