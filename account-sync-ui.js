(function (root) {
  "use strict";

  const copy = {
    ru: {
      labels: { local: "На устройстве", pending: "Ожидает отправки", synced: "В аккаунте", unavailable: "Облачное хранилище недоступно", error: "Ошибка", conflict: "Конфликт версий" },
      details: {
        local: "Без входа записи сохраняются только в этом браузере. Войди, чтобы переносить их между устройствами.",
        pending: "Данные остаются в этом браузере до подтверждения синхронизации.",
        synced: "Данные сохранены в аккаунте.",
        error: "Синхронизация не завершилась. Сохранённые данные остались в этом браузере.",
        conflict: "Обе версии доступны ниже. Выбери, какую оставить.", unavailable: "Рецептуры останутся на этом устройстве, пока таблица недоступна."
      },
      localNoteError: "Не удалось сохранить изменения в браузере. Текст пока остаётся в поле.",
      types: { diary: "Запись дневника", notes: "Блокнот", settings: "Цель калорий", favorites: "Избранное", dishes: "Блюдо" },
      meals: { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин", snack: "Перекус" },
      device: "На устройстве", account: "В аккаунте", fromDevice: "Оставить с устройства", fromAccount: "Оставить из аккаунта",
      different: "Версии на устройстве и в аккаунте различаются.", review: "Посмотреть версии",
      absentEntry: "Записи нет", absentFavorite: "Нет в избранном", presentFavorite: "В избранном",
      emptyNotes: "Блокнот пуст", noGoal: "Цель не задана", noDate: "Без даты", noMeal: "Приём пищи не указан",
      kcal: "ккал", grams: "г", macros: ["Белки", "Жиры", "Углеводы"],
      checking: "Проверяю актуальную версию в аккаунте…",
      resolved: "Выбранная версия сохранена.",
      changed: "Версия изменилась. Проверь актуальные данные и выбери снова.",
      pending: "Выбор сохранён в этом браузере и ожидает подтверждения синхронизации.",
      error: "Выбор не удалось подтвердить. Сохранённые версии можно сравнить снова."
    },
    de: {
      labels: { local: "Auf diesem Gerät", pending: "Übertragung ausstehend", synced: "Im Konto", unavailable: "Cloud-Speicher nicht verfügbar", error: "Fehler", conflict: "Versionskonflikt" },
      details: {
        local: "Ohne Anmeldung werden Einträge nur in diesem Browser gespeichert. Melde dich an, um sie zwischen Geräten zu übertragen.",
        pending: "Die Daten bleiben in diesem Browser, bis die Synchronisierung bestätigt ist.",
        synced: "Die Daten wurden im Konto gespeichert.",
        error: "Die Synchronisierung ist fehlgeschlagen. Gespeicherte Daten bleiben in diesem Browser.",
        conflict: "Beide Versionen stehen unten. Wähle, welche du behalten möchtest.", unavailable: "Gerichte bleiben auf diesem Gerät, bis die Tabelle verfügbar ist."
      },
      localNoteError: "Die Änderungen konnten nicht im Browser gespeichert werden. Der Text steht noch im Eingabefeld.",
      types: { diary: "Tagebucheintrag", notes: "Notizbuch", settings: "Kalorienziel", favorites: "Favoriten", dishes: "Gericht" },
      meals: { breakfast: "Frühstück", lunch: "Mittagessen", dinner: "Abendessen", snack: "Snack" },
      device: "Auf diesem Gerät", account: "Im Konto", fromDevice: "Version vom Gerät behalten", fromAccount: "Version aus dem Konto behalten",
      different: "Die Versionen auf dem Gerät und im Konto unterscheiden sich.", review: "Versionen ansehen",
      absentEntry: "Kein Eintrag", absentFavorite: "Nicht in Favoriten", presentFavorite: "In Favoriten",
      emptyNotes: "Notizbuch leer", noGoal: "Kein Ziel festgelegt", noDate: "Ohne Datum", noMeal: "Keine Mahlzeit angegeben",
      kcal: "kcal", grams: "g", macros: ["Eiweiß", "Fett", "Kohlenhydrate"],
      checking: "Die aktuelle Version im Konto wird geprüft…",
      resolved: "Die gewählte Version wurde gespeichert.",
      changed: "Die Version hat sich geändert. Prüfe die aktuellen Daten und wähle erneut.",
      pending: "Die Auswahl wurde in diesem Browser gespeichert und wartet auf die Bestätigung.",
      error: "Die Auswahl konnte nicht bestätigt werden. Du kannst die gespeicherten Versionen erneut vergleichen."
    }
  };

  function number(value, unit, language) {
    return Number.isFinite(value) ? value.toLocaleString(language, { maximumSignificantDigits: 16 }) + " " + unit : "—";
  }

  function formatVersion(dataset, value, language) {
    const text = copy[language];
    if (dataset === "notes") return typeof value === "string" && value.length ? value : text.emptyNotes;
    if (dataset === "settings") return Number.isFinite(value?.goal) ? number(value.goal, text.kcal, language) : text.noGoal;
    if (dataset === "favorites") return value ? text.presentFavorite : text.absentFavorite;
    if (!value) return text.absentEntry;
    const date = typeof value.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.day) ? value.day : text.noDate;
    const nutrients = [value.p, value.fat, value.carb].map((metric, index) => text.macros[index] + ": " + number(metric, text.grams, language));
    const meal = Object.hasOwn(text.meals, value.meal) ? text.meals[value.meal] : text.noMeal;
    return [value.name || text.types[dataset] || text.types.diary,
      number(value.grams, text.grams, language) + " · " + number(value.kcal, text.kcal, language),
      date + " · " + meal, nutrients.join(" · ")].join("\n");
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { formatVersion };
    return;
  }

  const $ = id => document.getElementById(id);
  const panel = $("meloralabSyncPanel");
  const list = $("syncConflicts");
  if (!panel || !list) return;
  const emptyState = { scope: null, signedIn: false, datasets: {}, conflicts: [] };
  const account = () => root.MeloralabAccountSync;
  const language = () => document.documentElement.lang === "de" ? "de" : "ru";
  let state = account()?.getState() || emptyState;
  let busy = false;
  let outcome = "";
  let noteWriteFailed = false;
  let lastPreview = "";

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function renderStatus(dataset, text) {
    const status = dataset === "notes" && noteWriteFailed ? "error" :
      state.datasets?.[dataset] || (state.signedIn ? "pending" : "local");
    const badge = $(dataset + "SaveBadge");
    const detail = $(dataset + "SaveDetail");
    badge.dataset.state = status;
    setText(badge, text.labels[status] || text.labels.local);
    setText(detail, dataset === "notes" && noteWriteFailed ? text.localNoteError : (text.details[status] || text.details.local));
  }

  function conflictTitle(conflict, lang) {
    const type = copy[lang].types[conflict.dataset];
    if (conflict.dataset !== "favorites") return type;
    const product = root.MELORALAB_FOODS?.find(row => row[0] === conflict.id);
    return product ? type + " · " + product[lang === "de" ? 4 : 3] : type;
  }

  async function choose(conflict, choice) {
    if (busy || !account()) return;
    const scope = state.scope;
    busy = true;
    outcome = "checking";
    render();
    let result;
    try {
      result = await account().resolveConflict(conflict, choice);
    } catch {
      result = { status: "error" };
    }
    busy = false;
    if (scope !== state.scope) {
      render();
      return;
    }
    outcome = ["resolved", "changed", "pending"].includes(result?.status) ? result.status : "error";
    const shouldFocus = document.activeElement === document.body || panel.contains(document.activeElement);
    render();
    if (!panel.closest("[hidden]") && shouldFocus) $("syncChoiceStatus").focus({ preventScroll: true });
  }

  function buildConflict(conflict, lang) {
    const text = copy[lang];
    const card = element("article", "sync-conflict-card");
    card.append(element("h3", "", conflictTitle(conflict, lang)), element("p", "", text.different));
    const choices = element("div", "sync-conflict-versions");
    for (const choice of ["local", "remote"]) {
      const version = element("div", "sync-conflict-version");
      version.append(element("h4", "", choice === "local" ? text.device : text.account));
      const preview = element("div", "sync-conflict-value", formatVersion(conflict.dataset, conflict[choice], lang));
      if (conflict.dataset === "notes") preview.tabIndex = 0;
      const button = element("button", "btn ghost", choice === "local" ? text.fromDevice : text.fromAccount);
      button.type = "button";
      button.addEventListener("click", () => choose(conflict, choice));
      version.append(preview, button);
      choices.append(version);
    }
    card.append(choices);
    return card;
  }

  function render() {
    const lang = language();
    const text = copy[lang];
    renderStatus("diary", text);
    renderStatus("notes", text);
    const modes = Object.values(state.datasets || {});
    const overview = ["conflict", "error", "pending", "synced"].find(mode => modes.includes(mode)) || "local";
    setText($("syncOverviewMessage"), overview === "local" ? "" : text.details[overview]);
    setText($("syncChoiceStatus"), text[outcome] || "");
    const conflicts = (state.conflicts || []).filter(conflict => Object.hasOwn(text.types, conflict.dataset));
    for (const id of ["diaryReviewConflicts", "notesReviewConflicts"]) {
      const link = $(id);
      link.hidden = id === "diaryReviewConflicts" ? !conflicts.length : !conflicts.some(conflict => conflict.dataset === "notes");
      setText(link, text.review);
    }
    const preview = JSON.stringify([state.scope, lang, conflicts]);
    if (preview !== lastPreview) {
      list.replaceChildren(...conflicts.map(conflict => buildConflict(conflict, lang)));
      lastPreview = preview;
    }
    list.setAttribute("aria-busy", String(busy));
    for (const button of list.querySelectorAll("button")) button.disabled = busy;
    panel.hidden = overview === "local" && !conflicts.length && !outcome;
  }

  root.addEventListener("meloralab:sync-state", event => {
    const next = event.detail || account()?.getState() || emptyState;
    if (state.scope !== next.scope) {
      outcome = "";
      noteWriteFailed = false;
    }
    state = next;
    render();
  });
  root.addEventListener("meloralab:notes-write-state", event => {
    noteWriteFailed = Boolean(event.detail?.failed);
    render();
  });
  root.addEventListener("meloralab:account-language", render);
  for (const id of ["diaryReviewConflicts", "notesReviewConflicts"]) {
    $(id).addEventListener("click", event => {
      event.preventDefault();
      $("diarySyncTitle").focus();
    });
  }
  root.addEventListener("meloralab:show-conflicts", () => {
    root.MeloralabNavigation?.openDiary();
    requestAnimationFrame(() => $("diarySyncTitle").focus());
  });
  render();
})(globalThis);
