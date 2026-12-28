(function (root) {
  "use strict";

  // Workouts: overview, calendar, exercise catalogue, template editor and the running or finished session.
  const catalogue = root.MeloraFitExercises;
  const logic = root.MeloraFitTrainingLogic;
  const store = root.MeloraFitStore;
  const BASE = "#fit/training";
  const HISTORY_SHOWN = 30;
  const REST = [0, 60, 90, 120, 180]; // Seconds of rest after a ticked set; 0 switches the countdown off.
  const REST_KEY = "melora-fit-rest-v1"; // A setting of this device, not part of the Fit data.
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const show = value => value == null ? "" : String(value).replace(".", ",");

  root.MeloraFitTraining = function (ui) {
    const { h, t, head, backLink, say, act, controller, lang, redraw, syncBox } = ui;
    const doc = ui.doc;
    let draft = null; // The template being edited. In memory only, like the product card under review.
    let note = "";
    let month = null;  // Calendar: the month on screen (YYYY-MM) and the chosen day, both in memory only.
    let picked = null;
    let rest = null;   // The running countdown { id, until, over }; kept here so that a redraw does not lose it.

    const restLength = () => {
      try {
        const value = root.localStorage.getItem(REST_KEY);
        return value !== null && REST.includes(Number(value)) ? Number(value) : 90;
      } catch { return 90; }
    };

    const locale = () => lang() === "de" ? "de-DE" : "ru-RU";
    const info = id => catalogue.get(id);
    const nameOf = id => info(id)?.[lang()].name || t("unknownExercise");
    const day = stamp => new Date(stamp).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" });
    const button = (label, onclick, quiet, extra) => h("button", { class: quiet ? "fit-btn fit-btn-quiet" : "fit-btn", type: "button", onclick, ...extra }, label);
    const link = (label, href, asButton) => h("a", { class: asButton ? "fit-btn fit-btn-quiet" : "fit-link", href }, label);
    const field = (label, control) => h("label", { class: "fit-label" }, h("span", null, label), control);
    const go = hash => { root.location.hash = hash; };
    const trainingLink = () => h("p", null, link("← " + t("areaTraining"), BASE));
    const noon = key => new Date(key + "T12:00:00");
    const dayTitle = key => cap(noon(key).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }));
    // 5 January 2026 was a Monday.
    const weekdayName = (index, width) => new Date(2026, 0, 5 + index).toLocaleDateString(locale(), { weekday: width });
    const byName = list => list.map(logic.template).sort((a, b) => a.name.localeCompare(b.name, lang()));

    const records = kind => controller.records(kind);
    const stored = (kind, id) => records(kind)?.find(record => record.id === id) || null;
    const save = record => act(() => controller.saveRecord(record));
    const drop = (kind, id) => act(() => controller.removeRecord(kind, id));

    // Shows a message after the next redraw or navigation.
    const later = text => { note = text; };
    const flush = () => {
      const text = note;
      note = "";
      if (text) root.setTimeout(() => say(text), 0);
    };

    function clock(ms) {
      const total = Math.floor(ms / 1000);
      const parts = [Math.floor(total / 60) % 60, total % 60].map(part => String(part).padStart(2, "0"));
      return (total >= 3600 ? Math.floor(total / 3600) + ":" : "") + parts.join(":");
    }

    const amount = (unit, set) => set.count == null ? "—" : set.count + " " + t("short_" + unit);
    const setText = (unit, set) => amount(unit, set) + (set.weight == null ? "" : " × " + show(set.weight) + " " + t("kg"));
    const summaryLine = record => t("countExercises") + ": " + record.items.length + " · " + t("countSets") + ": " + logic.doneSets(record);
    const minutes = record => Math.round(logic.elapsed(record, new Date()) / 60000) + " " + t("short_minutes");

    function exerciseSelect() {
      return h("select", { class: "fit-input", name: "exercise" }, catalogue.GROUPS.map(group =>
        h("optgroup", { label: t("group_" + group) }, catalogue.ALL.filter(item => item.group === group).map(item =>
          h("option", { value: item.id }, item[lang()].name + (item.equipment === "none" ? "" : " (" + t("eq" + cap(item.equipment)).toLowerCase() + ")"))))));
    }

    function adder(onAdd) {
      const select = exerciseSelect();
      return h("div", { class: "fit-card fit-adder" }, field(t("addExerciseLabel"), select),
        h("div", { class: "fit-actions" }, button(t("addExercise"), () => onAdd(select.value), true, { id: "fitAddExercise" })));
    }

    // ---- Overview ----

    function begin(make) {
      const active = logic.running(records("session") || [])[0];
      // A second tap, or another tab, must not start a second workout.
      if (active) return go(BASE + "/session/" + active.id);
      const record = make(store.newId(), new Date());
      if (!save(record)) return say(t("storageError"));
      go(BASE + "/session/" + record.id);
    }

    function templateItem(record, busy) {
      const plan = logic.template(record);
      const sets = plan.items.reduce((sum, item) => sum + item.sets, 0);
      const labelled = key => ({ "aria-label": t(key) + ": " + plan.name });
      return h("li", { class: "fit-card" },
        h("h3", null, plan.name),
        h("p", null, t("countExercises") + ": " + plan.items.length + " · " + t("countSets") + ": " + sets),
        h("div", { class: "fit-actions" },
          !busy && button(t("startTitle"), () => begin((id, now) => logic.start(id, plan.name, plan, now)), false, labelled("startTitle")),
          link(t("edit"), BASE + "/template/" + plan.id, true),
          button(t("remove"), () => {
            if (!root.confirm(t("templateDeleteConfirm"))) return;
            if (!drop("template", plan.id)) return say(t("storageError"));
            if (draft?.id === plan.id) draft = null;
            redraw();
            say(t("templateDeleted"));
          }, true, labelled("remove"))));
    }

    function overview() {
      const sessions = records("session");
      const templates = records("template");
      if (!sessions || !templates) {
        return [head(t("areaTraining"), "", false), syncBox(), h("p", { class: "fit-card" }, t("trainingDamaged")), backLink()];
      }
      const active = logic.running(sessions);
      const past = logic.history(sessions);
      const sorted = byName(templates);
      const today = logic.dayKey(new Date());
      const due = logic.dayPlan(past, sorted, today, today).planned;
      return [
        head(t("areaTraining"), t("trainingIntro"), false),
        syncBox(),
        active.map(record => h("section", { class: "fit-card fit-running" },
          h("h2", null, t("activeTitle")),
          h("p", null, record.name + " · " + day(record.startedAt)),
          h("div", { class: "fit-actions" }, h("a", { class: "fit-btn", href: BASE + "/session/" + record.id }, t("activeContinue"))))),
        due.length > 0 && h("section", { class: "fit-card", id: "fitToday", "aria-labelledby": "fitTodayHead" },
          h("h2", { id: "fitTodayHead" }, t("calendarToday")),
          h("div", { class: "fit-actions" }, due.map(plan => active.length ? h("p", null, plan.name)
            : button(t("startTitle") + ": " + plan.name, () => begin((id, now) => logic.start(id, plan.name, plan, now)))))),
        h("div", { class: "fit-actions" },
          active.length ? h("p", { class: "fit-hint" }, t("activeFirst"))
            : button(t("startEmpty"), () => begin((id, now) => logic.start(id, t("sessionDefaultName"), null, now)), false, { id: "fitStartEmpty" }),
          link(t("calendarTitle"), BASE + "/calendar", true)),
        h("section", { "aria-labelledby": "fitTemplatesHead", class: "fit-block" },
          h("h2", { id: "fitTemplatesHead", class: "fit-h2" }, t("templatesTitle")),
          sorted.length ? h("ul", { class: "fit-list" }, sorted.map(record => templateItem(record, active.length > 0)))
            : h("p", { class: "fit-card" }, t("templatesEmpty")),
          h("div", { class: "fit-actions" }, link(t("templateNew"), BASE + "/template/new", true))),
        h("section", { "aria-labelledby": "fitHistoryHead", class: "fit-block" },
          h("h2", { id: "fitHistoryHead", class: "fit-h2" }, t("historyTitle")),
          past.length ? h("ul", { class: "fit-list" }, past.slice(0, HISTORY_SHOWN).map(record => h("li", { class: "fit-card" },
            h("h3", null, record.name + " · " + day(record.startedAt)),
            h("p", null, summaryLine(record) + " · " + minutes(record)),
            h("div", { class: "fit-actions" }, h("a", { class: "fit-btn fit-btn-quiet", href: BASE + "/session/" + record.id, "aria-label": t("open") + ": " + record.name + ", " + day(record.startedAt) }, t("open"))))))
            : h("p", { class: "fit-card" }, t("historyEmpty"))),
        h("p", { class: "fit-links" }, link(t("exercisesTitle"), BASE + "/exercises")),
        backLink()
      ];
    }

    // ---- Calendar ----

    function calendar() {
      const today = logic.dayKey(new Date());
      picked ||= today;
      month ||= picked.slice(0, 7);
      const title = h("h2", { class: "fit-h2", id: "fitMonth", "aria-live": "polite" });
      const grid = h("tbody");
      const panel = h("section", { class: "fit-card", id: "fitDay", "aria-labelledby": "fitDayHead" });
      const read = () => ({
        past: logic.history(records("session") || []),
        active: logic.running(records("session") || []),
        plans: byName(records("template") || [])
      });
      const yearMonth = () => month.split("-").map(Number);

      function drawGrid(data) {
        const [year, number] = yearMonth();
        title.textContent = cap(new Date(year, number - 1, 1).toLocaleDateString(locale(), { month: "long", year: "numeric" }));
        grid.replaceChildren(...logic.monthGrid(year, number - 1).map(week => h("tr", null, week.map(key => {
          if (!key) return h("td");
          const { done, planned } = logic.dayPlan(data.past, data.plans, key, today);
          const names = (label, list) => list.length ? label + ": " + list.map(item => item.name).join(", ") : null;
          return h("td", null, h("button", {
            class: "fit-day", type: "button", "data-day": key, "aria-pressed": String(key === picked), "aria-current": key === today ? "date" : null,
            "aria-label": [dayTitle(key), names(t("calendarDone"), done), names(t("calendarPlanned"), planned)].filter(Boolean).join(". "),
            onclick: () => pick(key)
          },
            h("span", null, Number(key.slice(8))),
            h("span", { class: "fit-marks", "aria-hidden": "true" },
              done.length > 0 && h("i", { class: "fit-mark-done" }), planned.length > 0 && h("i", { class: "fit-mark-plan" }))));
        }))));
      }

      // Saves a changed template and redraws the month and the day in place.
      function change(record, message) {
        if (!save(record)) return say(t("storageError"));
        const data = read();
        drawGrid(data);
        drawDay(data);
        doc.getElementById("fitDayHead")?.focus({ preventScroll: true });
        say(t(message));
      }

      // The list offers a template the day does not have yet.
      function planForm(plans, planned) {
        const free = plans.find(plan => !planned.some(item => item.id === plan.id));
        const select = h("select", { class: "fit-input", id: "fitPlanTemplate" },
          plans.map(plan => h("option", { value: plan.id, selected: plan === free }, plan.name)));
        const weekly = h("input", { type: "checkbox", id: "fitPlanWeekly" });
        return h("div", { class: "fit-block" },
          field(t("calendarPick"), select),
          h("label", { class: "fit-choice" }, weekly, h("span", null, t("calendarRepeat"))),
          h("div", { class: "fit-actions" }, button(t("calendarAdd"), () => {
            const found = stored("template", select.value);
            if (!found) return redraw();
            const next = logic.planDay(found, picked, weekly.checked, today);
            if (!next) return say(t("limitReached"));
            change(next, "calendarAdded");
          }, false, { id: "fitPlanAdd" })));
      }

      function drawDay(data) {
        const { done, planned } = logic.dayPlan(data.past, data.plans, picked, today);
        const running = data.active.filter(record => logic.dayKey(new Date(record.startedAt)) === picked);
        const entry = (name, note, controls) => h("li", null,
          h("h3", null, name), h("p", null, note), h("div", { class: "fit-actions fit-small" }, controls));
        const open = (record, label) => h("a", { class: "fit-btn fit-btn-quiet", href: BASE + "/session/" + record.id, "aria-label": label + ": " + record.name }, label);
        const entries = [
          ...running.map(record => entry(record.name, t("activeTitle"), open(record, t("activeContinue")))),
          ...done.map(record => entry(record.name, t("calendarDone") + " · " + summaryLine(record), open(record, t("open")))),
          ...planned.map(plan => {
            const weekly = (plan.weekdays || []).includes(logic.weekday(picked));
            const off = t(weekly ? "calendarUnrepeat" : "calendarUnplan");
            return entry(plan.name, t("calendarPlanned") + (weekly ? " · " + t("calendarWeekly") : ""), [
              picked === today && !data.active.length
                && button(t("startTitle"), () => begin((id, now) => logic.start(id, plan.name, plan, now)), false, { "aria-label": t("startTitle") + ": " + plan.name }),
              button(off, () => {
                const found = stored("template", plan.id);
                if (!found) return redraw();
                change(logic.unplanDay(found, picked), "calendarRemoved");
              }, true, { "aria-label": off + ": " + plan.name })
            ]);
          })
        ];
        panel.replaceChildren(...[
          h("h2", { id: "fitDayHead", tabindex: "-1" }, dayTitle(picked)),
          entries.length ? h("ul", { class: "fit-list fit-day-list" }, entries) : h("p", null, t("calendarEmpty")),
          picked === today && planned.length > 0 && data.active.length > 0 && h("p", { class: "fit-hint" }, t("activeFirst")),
          picked >= today && (data.plans.length ? planForm(data.plans, planned)
            : h("div", { class: "fit-block" }, h("p", null, t("templatesEmpty")), h("div", { class: "fit-actions" }, link(t("templateNew"), BASE + "/template/new", true))))
        ].filter(Boolean));
      }

      function pick(key) {
        picked = key;
        for (const node of grid.querySelectorAll("button")) node.setAttribute("aria-pressed", String(node.dataset.day === key));
        say("");
        drawDay(read());
      }

      function turn(step) {
        const [year, number] = yearMonth();
        month = logic.dayKey(new Date(year, number - 1 + step, 1)).slice(0, 7);
        picked = today.startsWith(month) ? today : month + "-01";
        const data = read();
        drawGrid(data);
        drawDay(data);
      }

      const data = read();
      drawGrid(data);
      drawDay(data);
      const mark = (kind, label) => h("span", null, h("i", { class: kind, "aria-hidden": "true" }), t(label));
      return [
        head(t("calendarTitle"), t("calendarIntro"), false),
        syncBox(),
        h("div", { class: "fit-month" },
          button("←", () => turn(-1), true, { id: "fitPrevMonth", "aria-label": t("calendarPrev") }),
          title,
          button("→", () => turn(1), true, { id: "fitNextMonth", "aria-label": t("calendarNext") })),
        h("div", { class: "fit-calendar-box" }, h("table", { class: "fit-calendar", "aria-labelledby": "fitMonth" },
          h("thead", null, h("tr", null, Array.from({ length: 7 }, (_, index) =>
            h("th", { scope: "col", abbr: weekdayName(index, "long") }, weekdayName(index, "short"))))),
          grid)),
        h("p", { class: "fit-hint fit-legend" }, mark("fit-mark-done", "calendarDone"), mark("fit-mark-plan", "calendarPlanned")),
        panel,
        trainingLink()
      ];
    }

    // ---- Catalogue ----

    function exercises() {
      const equipment = controller.profile()?.equipment || null;
      const search = h("input", { class: "fit-input", id: "fitExerciseSearch", type: "search", autocomplete: "off" });
      const group = h("select", { class: "fit-input", id: "fitExerciseGroup" },
        h("option", { value: "" }, t("groupAll")), catalogue.GROUPS.map(key => h("option", { value: key }, t("group_" + key))));
      const mine = h("input", { type: "checkbox", id: "fitExerciseMine", checked: Boolean(equipment) });
      const results = h("ul", { class: "fit-list", id: "fitExerciseList" });
      const empty = h("p", { class: "fit-card", role: "status" });
      // "ё" and umlauts are typed both ways.
      const plain = value => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

      function filter() {
        const wanted = plain(search.value.trim());
        const hits = catalogue.ALL.filter(item =>
          (!group.value || item.group === group.value)
          && (!mine.checked || !equipment || item.equipment === "none" || equipment.includes(item.equipment))
          && (!wanted || plain(item[lang()].name).includes(wanted)));
        results.replaceChildren(...hits.map(item => h("li", null, h("details", { class: "fit-card fit-details" },
          h("summary", null, item[lang()].name),
          h("p", { class: "fit-hint" }, t("group_" + item.group) + " · " + t("eq" + cap(item.equipment))),
          h("p", null, item[lang()].hint)))));
        empty.textContent = hits.length ? "" : t("nothingFound");
        empty.hidden = hits.length > 0;
      }

      search.addEventListener("input", filter);
      group.addEventListener("change", filter);
      mine.addEventListener("change", filter);
      filter();
      return [
        head(t("exercisesTitle"), t("exercisesIntro"), false),
        h("div", { class: "fit-card" },
          h("div", { class: "fit-grid" }, field(t("searchLabel"), search), field(t("groupLabel"), group)),
          equipment && h("label", { class: "fit-choice" }, mine, h("span", null, t("onlyMine")))),
        results,
        empty,
        trainingLink()
      ];
    }

    // ---- Template editor ----

    function draftFor(id) {
      const scope = controller.scope();
      if (draft && draft.scope === scope && draft.route === id) return draft;
      const found = id === "new" ? null : stored("template", id);
      if (id !== "new" && !found) return null;
      const plan = logic.template(found || {});
      draft = {
        scope, route: id, id: found ? plan.id : null, name: plan.name,
        items: plan.items.map(item => ({ exercise: item.exercise, sets: String(item.sets), target: show(item.target) }))
      };
      return draft;
    }

    function editor(id) {
      const current = draftFor(id);
      if (!current) return [head(t("templateTitle"), t("templateGone"), false), trainingLink()];
      const items = h("ol", { class: "fit-list", id: "fitTemplateItems" });
      const formNote = h("p", { class: "fit-error", role: "alert", id: "fitTemplateError" });
      const name = h("input", { class: "fit-input", id: "fitTemplateName", value: current.name, maxlength: String(logic.LIMITS.name), autocomplete: "off" });
      name.addEventListener("input", () => { current.name = name.value; });

      const number = (value, label, onInput) => {
        const input = h("input", { class: "fit-input", value, inputmode: "numeric", autocomplete: "off", "aria-label": label });
        input.addEventListener("input", () => { onInput(input.value); input.removeAttribute("aria-invalid"); });
        return input;
      };

      function move(index, step) {
        const [item] = current.items.splice(index, 1);
        current.items.splice(index + step, 0, item);
        drawItems(index + step, step < 0 ? "up" : "down");
      }

      function drawItems(focusIndex, action) {
        items.replaceChildren(...current.items.map((item, index) => {
          const unit = info(item.exercise)?.unit || "reps";
          const title = nameOf(item.exercise);
          const tool = (label, run, key, disabled) => button(label, run, true, { "data-action": key, disabled, "aria-label": label + ": " + title });
          return h("li", { class: "fit-card" },
            h("h3", null, title),
            h("div", { class: "fit-grid" },
              field(t("setsLabel"), number(item.sets, t("setsLabel") + ": " + title, value => { item.sets = value; })),
              field(t("target_" + unit), number(item.target, t("target_" + unit) + ": " + title, value => { item.target = value; }))),
            h("div", { class: "fit-actions fit-small" },
              tool(t("moveUp"), () => move(index, -1), "up", index === 0),
              tool(t("moveDown"), () => move(index, 1), "down", index === current.items.length - 1),
              tool(t("remove"), () => {
                current.items.splice(index, 1);
                drawItems();
                (items.querySelector("button:not(:disabled)") || doc.getElementById("fitAddExercise"))?.focus();
              }, "remove")));
        }));
        if (focusIndex == null) return;
        const row = items.children[focusIndex];
        (row?.querySelector("[data-action=" + action + "]:not(:disabled)") || row?.querySelector("button:not(:disabled)"))?.focus();
      }

      function submit(event) {
        event.preventDefault();
        formNote.textContent = "";
        const fail = (text, input) => { formNote.textContent = text; input?.setAttribute("aria-invalid", "true"); input?.focus(); };
        if (!current.name.trim()) return fail(t("errName_t"), name);
        if (!current.items.length) return fail(t("errItems"), doc.getElementById("fitAddExercise"));
        const parsed = [];
        for (const [index, item] of current.items.entries()) {
          const inputs = items.children[index].querySelectorAll("input");
          const sets = logic.parseCount(item.sets, "reps");
          if (sets.error || !sets.value || sets.value > logic.LIMITS.sets) return fail(t("errSets"), inputs[0]);
          const target = logic.parseCount(item.target, info(item.exercise)?.unit || "reps");
          if (target.error) return fail(t("errCount"), inputs[1]);
          parsed.push({ exercise: item.exercise, sets: sets.value, target: target.value });
        }
        // The id is fixed at the first save, so a double tap rewrites the same record.
        current.id ||= store.newId();
        // The calendar plan of the stored template stays: the editor does not show it.
        if (!save(logic.template({ ...stored("template", current.id), id: current.id, name: current.name.trim(), items: parsed }))) return fail(t("storageError"));
        draft = null;
        later(t("templateSaved"));
        go(BASE);
      }

      drawItems();
      const form = h("form", { class: "fit-form fit-block", id: "fitTemplateForm", novalidate: true },
        h("div", { class: "fit-card" }, field(t("templateName"), name)),
        items,
        adder(exercise => {
          if (current.items.length >= logic.LIMITS.items) return say(t("limitReached"));
          const item = logic.addExercise({ kind: "template", items: [] }, exercise).items[0];
          current.items.push({ exercise: item.exercise, sets: String(item.sets), target: show(item.target) });
          formNote.textContent = "";
          drawItems();
        }),
        formNote,
        h("div", { class: "fit-actions" },
          h("button", { class: "fit-btn", type: "submit" }, t("templateSave")),
          button(t("cancel"), () => { draft = null; go(BASE); }, true)));
      form.addEventListener("submit", submit);
      return [head(t(id === "new" ? "templateNew" : "templateTitle"), "", false), form, trainingLink()];
    }

    // ---- Session ----

    function remove(record) {
      if (!root.confirm(t("sessionDeleteConfirm"))) return;
      if (!drop("session", record.id)) return say(t("storageError"));
      later(t("sessionDeleted"));
      go(BASE);
    }

    function summary(record) {
      return [
        head(record.name, day(record.startedAt) + " · " + minutes(record), false),
        syncBox(),
        h("ul", { class: "fit-list", id: "fitSessionSummary" }, record.items.map(item => h("li", { class: "fit-card" },
          h("h2", null, nameOf(item.exercise)),
          h("ol", { class: "fit-sets-done" }, item.sets.map(set => h("li", null, setText(item.unit, set))))))),
        h("div", { class: "fit-actions" },
          button(t("again"), () => begin((id, now) => logic.repeat(id, record, now)), false, { id: "fitAgain" }),
          button(t("sessionDelete"), () => remove(record), true, { id: "fitSessionDelete" })),
        trainingLink()
      ];
    }

    function running(id, first) {
      let live = first;

      // Every change starts from what is stored now, so a change from another tab or device is not undone.
      function update(change) {
        const found = stored("session", id);
        if (!found || found.endedAt) {
          redraw();
          return null;
        }
        const next = change(logic.session(found));
        if (!save(next)) {
          say(t("storageError"));
          return null;
        }
        live = next;
        return next;
      }

      const time = h("p", { class: "fit-clock", role: "timer", "aria-label": t("timeLabel") });
      const state = h("p", { class: "fit-hint", id: "fitPausedNote", role: "status" });
      const pauseButton = button("", () => {
        const next = update(record => record.pausedAt ? logic.resume(record, new Date()) : logic.pause(record, new Date()));
        if (next) tick();
      }, true, { id: "fitPause" });
      function tick() {
        time.textContent = clock(logic.elapsed(live, new Date()));
        pauseButton.textContent = t(live.pausedAt ? "resume" : "pause");
        state.textContent = live.pausedAt ? t("paused") : "";
      }
      // The countdown between sets. It stays at the bottom of the screen while the exercises scroll.
      const restName = h("span");
      const restTime = h("span", { class: "fit-rest-time", role: "timer" });
      let ticked = null; // The checkbox that started the countdown gets the focus back.
      const restMore = button("+30 " + t("short_seconds"), () => { rest.until += 30000; restTick(); }, true, { id: "fitRestMore" });
      const restStop = button("", () => { rest = null; restTick(); ticked?.focus({ preventScroll: true }); }, true, { id: "fitRestStop" });
      const restBox = h("div", { class: "fit-card fit-rest", id: "fitRest", role: "group", "aria-label": t("restLength") },
        h("p", { class: "fit-rest-head" }, restName, restTime), restMore, restStop);
      function restTick() {
        restBox.hidden = rest?.id !== id;
        if (restBox.hidden) return;
        const left = Math.ceil((rest.until - Date.now()) / 1000);
        if (left <= 0 && !rest.over) {
          rest.over = true;
          root.navigator.vibrate?.(200);
          say(t("restOver"));
        }
        restName.textContent = t(rest.over ? "restOver" : "rest");
        restTime.textContent = rest.over ? "" : clock(left * 1000);
        restMore.hidden = Boolean(rest.over);
        restStop.textContent = t(rest.over ? "restClose" : "restSkip");
      }
      const restSelect = h("select", { class: "fit-input", id: "fitRestLength" },
        REST.map(seconds => h("option", { value: seconds }, seconds ? clock(seconds * 1000) : t("restOff"))));
      restSelect.value = restLength();
      restSelect.addEventListener("change", () => {
        try { root.localStorage.setItem(REST_KEY, restSelect.value); } catch { say(t("storageError")); }
        if (restSelect.value === "0") rest = null;
        restTick();
      });

      tick();
      restTick();
      const timer = root.setInterval(() => {
        if (!time.isConnected) return root.clearInterval(timer);
        tick();
        restTick();
      }, 1000);

      const items = h("ul", { class: "fit-list", id: "fitSessionItems" });

      function input(item, index, setIndex, key, label) {
        const set = item.sets[setIndex];
        const node = h("input", {
          class: "fit-input", value: show(set[key]), inputmode: key === "weight" ? "decimal" : "numeric", autocomplete: "off",
          "data-field": key, "aria-label": nameOf(item.exercise) + ", " + t("set") + " " + (setIndex + 1) + ": " + label
        });
        node.addEventListener("input", () => {
          const parsed = key === "weight" ? logic.parseWeight(node.value) : logic.parseCount(node.value, item.unit);
          node.setAttribute("aria-invalid", String(Boolean(parsed.error)));
          if (parsed.error) return say(t(key === "weight" ? "errWeight" : "errCount"));
          say("");
          update(record => logic.editSet(record, index, setIndex, { [key]: parsed.value }));
        });
        return node;
      }

      function card(record, index) {
        const item = record.items[index];
        const found = info(item.exercise);
        const title = nameOf(item.exercise);
        const weighted = found?.weighted || item.sets.some(set => set.weight != null);
        const change = (label, key, apply, disabled) => button(label, () => {
          const next = update(apply);
          if (!next) return;
          const fresh = card(next, index);
          node.replaceWith(fresh);
          (fresh.querySelector("[data-action=" + key + "]:not(:disabled)") || fresh.querySelector("button:not(:disabled)"))?.focus();
        }, true, { "data-action": key, disabled, "aria-label": label + ": " + title });

        const node = h("li", { class: "fit-card fit-exercise" },
          h("h2", null, title),
          item.skipped
            ? [h("p", null, t("skipped")), h("div", { class: "fit-actions fit-small" }, change(t("unskip"), "skip", old => logic.setSkipped(old, index, false)))]
            : [
              found && h("details", { class: "fit-details" }, h("summary", null, t("technique")), h("p", null, found[lang()].hint)),
              h("div", { class: "fit-sets" + (weighted ? " fit-sets-weighted" : "") },
                h("div", { class: "fit-set fit-set-head", "aria-hidden": "true" },
                  h("span", null, "№"), h("span", null, t("short_" + item.unit)), weighted && h("span", null, t("kg")), h("span", null, t("done"))),
                item.sets.map((set, setIndex) => {
                  const box = h("input", { type: "checkbox", checked: set.done, "aria-label": title + ", " + t("set") + " " + (setIndex + 1) + ": " + t("done") });
                  box.addEventListener("change", () => {
                    if (!update(old => logic.editSet(old, index, setIndex, { done: box.checked }))) return;
                    // Ticking a set starts the rest; taking the tick back (a wrong tap) ends it.
                    const seconds = box.checked ? restLength() : 0;
                    rest = seconds ? { id, until: Date.now() + seconds * 1000 } : null;
                    ticked = box;
                    say("");
                    restTick();
                    // The bar must not cover the row that was just ticked.
                    if (rest) box.scrollIntoView({ block: "nearest" });
                  });
                  return h("div", { class: "fit-set" },
                    h("span", { "aria-hidden": "true" }, setIndex + 1),
                    input(item, index, setIndex, "count", t("target_" + item.unit)),
                    weighted && input(item, index, setIndex, "weight", t("weightLabel")),
                    h("label", { class: "fit-set-done" }, box));
                })),
              h("div", { class: "fit-actions fit-small" },
                change(t("addSet"), "add", old => logic.addSet(old, index), item.sets.length >= logic.LIMITS.sets),
                change(t("removeSet"), "less", old => logic.removeSet(old, index), item.sets.length <= 1),
                change(t("skip"), "skip", old => logic.setSkipped(old, index, true)))
            ]);
        return node;
      }

      const drawItems = record => items.replaceChildren(...record.items.map((item, index) => card(record, index)));

      function finish() {
        const found = stored("session", id);
        if (!found || found.endedAt) return redraw();
        const record = logic.session(found);
        const done = logic.finish(record, new Date());
        if (!done) return say(t("finishNone"));
        if (!root.confirm(t("finishConfirm") + " " + logic.doneSets(record) + " / " + logic.allSets(record))) return;
        if (!save(done)) return say(t("storageError"));
        redraw();
        say(t("finished"));
      }

      drawItems(live);
      return [
        head(live.name, day(live.startedAt), false),
        syncBox(),
        h("div", { class: "fit-card fit-timer" }, time, pauseButton, state, field(t("restLength"), restSelect)),
        // A block of its own: the rest bar can only stick to the screen edge within the box it shares with the list.
        h("div", { class: "fit-work" }, items,
          adder(exercise => {
            if (live.items.length >= logic.LIMITS.items) return say(t("limitReached"));
            const next = update(record => logic.addExercise(record, exercise));
            if (next) drawItems(next);
          }),
          restBox),
        h("div", { class: "fit-actions" },
          button(t("finish"), finish, false, { id: "fitFinish" }),
          button(t("sessionDelete"), () => remove(live), true, { id: "fitSessionDelete" })),
        trainingLink()
      ];
    }

    function session(id) {
      const found = stored("session", id);
      if (!found) return [head(t("sessionTitle"), t("sessionGone"), false), trainingLink()];
      const record = logic.session(found);
      return record.endedAt ? summary(record) : running(id, record);
    }

    return {
      screen([section, id]) {
        flush();
        if (section === "exercises") return { title: "exercisesTitle", body: exercises() };
        // Unreadable data is not "this workout does not exist": the overview says what is wrong.
        if (records("session") === null) return { title: "areaTraining", body: overview() };
        if (section === "calendar") return { title: "calendarTitle", body: calendar() };
        if (section === "template" && id) return { title: "templateTitle", body: editor(id) };
        if (section === "session" && id) return { title: "sessionTitle", body: session(id) };
        return { title: "areaTraining", body: overview() };
      },
      // What a redraw depends on, in a fixed shape: a sync writes the same record back with its keys sorted,
      // and that must not rebuild a screen someone is typing into. The editor is left alone.
      watched([section, id]) {
        if (section === "session") return id && stored("session", id) ? logic.session(stored("session", id)) : null;
        if (section && section !== "calendar") return null;
        const ordered = (kind, shape) => records(kind)?.map(shape).sort((a, b) => String(a.id).localeCompare(String(b.id))) ?? null;
        return [ordered("session", logic.session), ordered("template", logic.template)];
      },
      activeId: () => logic.running(records("session") || [])[0]?.id || null,
      // Used by the conflict card, where two versions of one record are compared.
      describe(record) {
        if (record.kind === "template") {
          const plan = logic.template(record);
          const when = [...(plan.weekdays || []).map(index => weekdayName(index, "long")), ...(plan.dates || []).map(key => day(noon(key)))].join(", ");
          return h("p", null, plan.name + " · " + plan.items.map(item => nameOf(item.exercise)).join(", ") + (when ? " · " + t("calendarPlanned") + ": " + when : ""));
        }
        const one = logic.session(record);
        return h("p", null, one.name + " · " + day(one.startedAt) + " · " + summaryLine(one));
      },
      reset() {
        draft = null;
        note = "";
        month = null;
        picked = null;
        rest = null;
      }
    };
  };
})(globalThis);
