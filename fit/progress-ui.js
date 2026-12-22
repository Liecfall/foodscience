(function (root) {
  "use strict";

  // Progress: how regularly, one exercise over time, and optional body measurements.
  const logic = root.MeloraFitProgressLogic;
  const training = root.MeloraFitTrainingLogic;
  const catalogue = root.MeloraFitExercises;
  const store = root.MeloraFitStore;
  const SVG = "http://www.w3.org/2000/svg";
  const SHORT = { day: "numeric", month: "short" };
  const LONG = { day: "numeric", month: "long", year: "numeric" };
  const show = value => String(value).replace(".", ",");

  root.MeloraFitProgress = function (ui) {
    const { h, t, head, backLink, say, act, controller, lang, syncBox } = ui;
    const doc = ui.doc;
    let range = "weeks";
    let chosen = "";
    let measuresOpen = false;

    // A month ("2026-12"), a day ("2026-12-21") or a full time stamp.
    const fmt = (key, options) => new Date(key.length === 7 ? key + "-01T12:00:00" : key.length === 10 ? key + "T12:00:00" : key)
      .toLocaleDateString(lang() === "de" ? "de-DE" : "ru-RU", options);

    function line(points, x, y) {
      const svg = doc.createElementNS(SVG, "svg");
      const path = doc.createElementNS(SVG, "polyline");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      path.setAttribute("points", points.map((point, at) => x(at) + "," + (100 - y(point.value))).join(" "));
      svg.append(path);
      return svg;
    }

    // One series, so no legend. Marks are placed in percent and all text is HTML, readable at any width.
    // A point is { tick, label, value, text }: axis mark, full name, number and its wording.
    function chart(kind, name, points) {
      const values = points.map(point => point.value);
      const high = Math.max(...values);
      const low = Math.min(...values);
      const room = (high - low) * 0.15 || 1;
      const bars = kind === "bars";
      const top = bars ? Math.max(1, high) : high + room;
      const base = bars ? 0 : Math.max(0, low - room);
      const x = at => (at + 0.5) / points.length * 100;
      const y = value => (value - base) / (top - base) * 100;
      const ticks = [...new Set(bars ? [0, top] : [low, high])];
      const readout = h("p", { class: "fit-readout", "aria-live": "polite" });
      const cursor = h("span", { class: "fit-cursor" });
      let picked = 0;
      function pick(at) {
        picked = Math.min(points.length - 1, Math.max(0, at));
        cursor.style.left = x(picked) + "%";
        readout.textContent = points[picked].label + " — " + points[picked].text;
      }
      const marks = bars
        ? points.map((point, at) => h("span", { class: "fit-bar", style: "left:" + x(at) + "%;height:" + y(point.value) + "%" }))
        : [line(points, x, y), points.map((point, at) => h("span", { class: "fit-dot", style: "left:" + x(at) + "%;bottom:" + y(point.value) + "%" }))];
      const plot = h("div", { class: "fit-plot", tabindex: "0", role: "img", "aria-label": name + ". " + t("chartKeys") },
        ticks.map(value => h("span", { class: "fit-gridline", style: "bottom:" + y(value) + "%" })), cursor, marks);
      // The whole plot answers the pointer, so a value needs no precise tap on its mark.
      const near = event => {
        const box = plot.getBoundingClientRect();
        pick(Math.floor((event.clientX - box.left) / box.width * points.length));
      };
      plot.addEventListener("pointermove", near);
      plot.addEventListener("pointerdown", near);
      plot.addEventListener("keydown", event => {
        const next = { ArrowLeft: picked - 1, ArrowRight: picked + 1, Home: 0, End: points.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        pick(next);
      });
      pick(points.length - 1);
      return h("figure", { class: "fit-chart" },
        h("figcaption", null, name),
        readout,
        h("div", { class: "fit-chart-grid" },
          h("div", { class: "fit-yaxis", "aria-hidden": "true" }, ticks.map(value => h("span", { style: "bottom:" + y(value) + "%" }, show(value)))),
          plot,
          h("div", { class: "fit-xaxis", "aria-hidden": "true" },
            h("span", null, points[0].tick), points.length > 1 && h("span", null, points.at(-1).tick))),
        h("details", { class: "fit-details" }, h("summary", null, t("chartTable")),
          h("table", { class: "fit-table", "aria-label": name },
            h("thead", null, h("tr", null, h("th", { scope: "col" }, t("date")), h("th", { scope: "col" }, t("value")))),
            h("tbody", null, points.map(point => h("tr", null, h("th", { scope: "row" }, point.label), h("td", null, point.text)))))));
    }

    function stats(sessions) {
      const weeks = logic.weeks(sessions, new Date(), 4);
      const rows = [[t("thisWeek"), weeks.at(-1).count], [t("last4Weeks"), weeks.reduce((sum, week) => sum + week.count, 0)]];
      return h("dl", { class: "fit-stats" }, rows.map(([name, value]) => h("div", null, h("dt", null, name), h("dd", null, value))));
    }

    function regularity(sessions) {
      const holder = h("div");
      const buttons = ["weeks", "months"].map(value => h("button", {
        class: "fit-btn fit-btn-quiet", type: "button", "data-range": value, onclick: () => { range = value; paint(); }
      }, t("range_" + value)));
      function paint() {
        const monthly = range === "months";
        const data = monthly ? logic.months(sessions, new Date()) : logic.weeks(sessions, new Date());
        for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset.range === range));
        holder.replaceChildren(chart("bars", t(monthly ? "chartMonthly" : "chartWeekly"), data.map(item => ({
          tick: fmt(item.start, monthly ? { month: "short" } : SHORT),
          label: monthly ? fmt(item.start, { month: "long", year: "numeric" }) : t("weekFrom") + " " + fmt(item.start, SHORT),
          value: item.count,
          text: t("workoutsCount") + ": " + item.count
        }))));
      }
      paint();
      return h("section", { class: "fit-card", "aria-labelledby": "fitRegularHead" },
        h("h2", { id: "fitRegularHead" }, t("regularity")),
        h("div", { class: "fit-actions fit-small" }, buttons),
        holder);
    }

    function byExercise(sessions) {
      const ids = logic.exercises(sessions);
      if (!ids.includes(chosen)) chosen = ids[0];
      const holder = h("div", { class: "fit-block" });
      const select = h("select", { class: "fit-input", id: "fitProgressExercise" },
        ids.map(id => h("option", { value: id, selected: id === chosen }, catalogue.get(id)?.[lang()].name || t("unknownExercise"))));
      function paint() {
        const { metric, points } = logic.series(sessions, chosen);
        const unit = metric && t(metric === "kg" ? "kg" : "short_" + metric);
        holder.replaceChildren(...[
          points.length
            ? chart("line", t("metric_" + metric), points.map(point => ({
              tick: fmt(point.at, SHORT), label: fmt(point.at, LONG), value: point.value, text: show(point.value) + " " + unit
            })))
            : h("p", { class: "fit-hint" }, t("noValues")),
          points.length === 1 && h("p", { class: "fit-hint" }, t("onePoint"))
        ].filter(Boolean));
      }
      select.addEventListener("change", () => { chosen = select.value; paint(); });
      paint();
      return h("section", { class: "fit-card", "aria-labelledby": "fitByExerciseHead" },
        h("h2", { id: "fitByExerciseHead" }, t("byExercise")),
        h("label", { class: "fit-label" }, h("span", null, t("addExerciseLabel")), select),
        holder);
    }

    function measures() {
      const entries = () => logic.measurements(controller.records("progress") || []);
      const list = h("div", { class: "fit-block" });
      const error = h("p", { class: "fit-error", role: "alert", id: "fitMeasureError" });
      const today = logic.dayKey(new Date());
      const field = (label, attrs) => h("label", { class: "fit-label" }, h("span", null, label), h("input", { class: "fit-input", ...attrs }));
      const number = { type: "text", inputmode: "decimal", autocomplete: "off" };
      const consent = h("input", { type: "checkbox", name: "consent", checked: entries().length > 0 });
      const form = h("form", { class: "fit-block", id: "fitMeasureForm", novalidate: true },
        field(t("date"), { type: "date", name: "date", value: today, min: "2000-01-01", max: today }),
        field(t("measureWeight"), { name: "weight", ...number }),
        field(t("measureWaist"), { name: "waist", ...number }),
        h("label", { class: "fit-choice" }, consent, h("span", null, t("measureConsent"))),
        error,
        h("div", { class: "fit-actions" }, h("button", { class: "fit-btn", type: "submit" }, t("measureSave"))));
      const summary = h("summary", null, t("measures"));

      const words = item => [item.weight != null && show(item.weight) + " " + t("kg"), item.waist != null && show(item.waist) + " " + t("short_cm")]
        .filter(Boolean).join(" · ");
      function graph(items, name, unit, label) {
        const points = items.filter(item => item[name] != null).slice(-10).map(item => ({
          tick: fmt(item.date, SHORT), label: fmt(item.date, LONG), value: item[name], text: show(item[name]) + " " + unit
        }));
        return points.length && chart("line", label, points);
      }
      function paint() {
        const items = entries();
        list.replaceChildren(...[
          graph(items, "weight", t("kg"), t("measureWeight")),
          graph(items, "waist", t("short_cm"), t("measureWaist")),
          items.length && h("details", { class: "fit-details", id: "fitMeasureList" },
            h("summary", null, t("measureAll") + ": " + items.length),
            h("ul", { class: "fit-entries" }, items.slice().reverse().map(item => h("li", null,
              h("span", null, fmt(item.date, LONG) + " — " + words(item)),
              h("button", {
                class: "fit-btn fit-btn-quiet", type: "button", "aria-label": t("remove") + ": " + fmt(item.date, LONG), onclick: () => remove(item)
              }, t("remove"))))))
        ].filter(Boolean));
      }
      function remove(item) {
        if (!root.confirm(t("measureDelete"))) return;
        if (!act(() => controller.removeRecord("progress", item.id))) return say(t("storageError"));
        const open = list.querySelector("#fitMeasureList").open;
        paint();
        const again = list.querySelector("#fitMeasureList");
        if (again) again.open = open;
        summary.focus();
        say(t("measureDeleted"));
      }
      function fail(name, text) {
        const control = form.elements[name === "empty" ? "weight" : name];
        error.textContent = text;
        control.setAttribute("aria-invalid", "true");
        control.focus();
      }
      form.addEventListener("submit", event => {
        event.preventDefault();
        for (const control of form.querySelectorAll("[aria-invalid]")) control.removeAttribute("aria-invalid");
        error.textContent = "";
        const input = { date: form.elements.date.value, weight: form.elements.weight.value, waist: form.elements.waist.value };
        const result = logic.entry(controller.records("progress") || [], input, new Date(), store.newId);
        if (result.error) return fail(result.error, t("errMeasure_" + result.error));
        // Body measurements can be health data: nothing is stored without this tick.
        if (!consent.checked) return fail("consent", t("errMeasure_consent"));
        if (!act(() => controller.saveRecord(result.record))) return say(t("storageError"));
        form.elements.weight.value = "";
        form.elements.waist.value = "";
        paint();
        say(t("measureSaved"));
      });
      paint();
      const details = h("details", { class: "fit-card fit-measures", id: "fitMeasures", open: measuresOpen },
        summary, h("p", { class: "fit-hint" }, t("measuresNote")), form, list);
      details.addEventListener("toggle", () => { measuresOpen = details.open; });
      return details;
    }

    return {
      screen() {
        const sessions = controller.records("session");
        const top = [head(t("areaProgress"), t("progressIntro"), false), syncBox()];
        if (sessions === null) return { title: "areaProgress", body: [...top, h("p", { class: "fit-card" }, t("trainingDamaged")), backLink()] };
        const charts = training.history(sessions).length
          ? [stats(sessions), regularity(sessions), byExercise(sessions)]
          : [h("section", { class: "fit-card" }, h("p", null, t("progressEmpty")), h("a", { class: "fit-btn", href: "#fit/training" }, t("progressStart")))];
        return { title: "areaProgress", body: [...top, ...charts, measures(), backLink()] };
      },
      // What a redraw depends on, in a fixed shape, so a sync alone does not rebuild the form.
      watched() {
        const sessions = controller.records("session");
        const entries = controller.records("progress");
        return sessions && entries ? [training.history(sessions), logic.measurements(entries)] : null;
      },
      describe(record) {
        const item = logic.measurement(record);
        return h("p", null, [item.date && fmt(item.date, LONG), item.weight != null && show(item.weight) + " " + t("kg"),
          item.waist != null && show(item.waist) + " " + t("short_cm")].filter(Boolean).join(" · "));
      },
      reset() {
        range = "weeks";
        chosen = "";
        measuresOpen = false;
      }
    };
  };
})(globalThis);
