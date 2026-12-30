(function (root) {
  "use strict";

  // The chat with the assistant. It may propose changes on the site; each one is a form the person can
  // correct, and nothing is written until they press its button.
  const logic = root.MeloraFitCoachLogic;
  const trainingLogic = root.MeloraFitTrainingLogic;
  const catalogue = root.MeloraFitExercises;
  const nutrition = root.MeloraFitNutrition;
  const bridge = root.MeloraFitDiary;
  const store = root.MeloraFitStore;
  const supplements = root.MeloraFitSupplementData;
  const MEALS = ["breakfast", "lunch", "dinner", "snack"];
  const SCREENS = ["diary", "scan", "products", "supplements", "training", "progress", "profile"];
  const CONSENT = "melora-fit-ai-consent-v1";
  const EXAMPLES = ["coachExample1", "coachExample2", "coachExample3"];
  const ERRORS = ["disabled", "not_allowed", "budget", "rate_limited", "busy", "duplicate", "provider", "invalid_reply"];
  const NEEDS = ["height", "weight", "age"];
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const show = value => value == null ? "" : String(value).replace(".", ",");

  root.MeloraFitCoachScreens = function (ui) {
    const { doc, h, t, head, backLink, act, controller, lang, syncBox, toReview, cardOf } = ui;
    const storage = root.localStorage;
    const fresh = scope => ({ scope, turns: [], input: "", busy: false });
    let state = fresh(null);
    let view = null; // The list, the text field and the status line currently on the page.

    const button = (label, onclick, quiet, extra) => h("button", { class: quiet ? "fit-btn fit-btn-quiet" : "fit-btn", type: "button", onclick, ...extra }, label);
    const field = (label, control) => h("label", { class: "fit-label" }, h("span", null, label), control);
    const input = (attrs, value) => {
      const node = h("input", { class: "fit-input", ...attrs });
      node.value = value;
      return node;
    };
    const onCoach = () => !ui.page.hidden && /^#fit\/coach(?:\/|$)/.test(root.location.hash);

    // The same per-account prefix as the Fit data, so deleting the account removes the answer too.
    const consentKey = () => controller.scope() ? "foodlab-user:" + controller.scope() + ":" + CONSENT : CONSENT;
    const consented = () => {
      try { return storage.getItem(consentKey()) === "yes"; } catch { return false; }
    };

    function follow() {
      if (state.scope !== controller.scope()) state = fresh(controller.scope());
    }

    // ---- Proposals ----

    function catalogFoods() {
      return (root.MELORALAB_FOODS || []).filter(row => !root.MeloraAliases?.isAlias(row[0])).map(row =>
        ({ key: "catalog:" + row[0], id: row[0], kind: "catalog", ru: row[3], de: row[4], kcal: row[10] }));
    }

    // Supplement cards state no food values, and the diary needs energy.
    function cardFoods() {
      return (controller.records("personal_product") || []).filter(record => record.category !== "supplement").map(cardOf)
        .filter(card => card.values.kcal > 0)
        .map(card => ({ key: card.id, kind: "card", ru: card.name, de: card.name, brand: card.brand, kcal: card.values.kcal, card }));
    }

    function proposal(title, body, label, run, done) {
      const note = h("p", { class: "fit-error", role: "alert" });
      const result = h("p", { class: "fit-note", role: "status" });
      const actions = h("div", { class: "fit-actions" });
      const finish = after => {
        for (const control of section.querySelectorAll("input, select, button")) control.disabled = true;
        result.textContent = after.text;
        actions.replaceChildren(after.href ? h("a", { class: "fit-link", href: after.href }, after.label) : after.open ? button(after.label, after.open, true) : "");
      };
      const section = h("section", { class: "fit-proposal", "aria-label": title }, h("h2", null, title), body, note, actions, result);
      if (done.value) finish(done.value);
      else {
        actions.append(button(label, () => {
          note.textContent = "";
          // The account may have changed since the proposal was made.
          if (controller.scope() !== state.scope) return;
          const after = run(text => { note.textContent = text; });
          if (after) finish(done.value = after);
        }));
      }
      return section;
    }

    function daySelect(day) {
      return input({ type: "date", name: "day" }, logic.resolveDay(day, new Date()));
    }

    function diaryProposal(action, done) {
      const day = daySelect(action.day);
      const hour = new Date().getHours();
      const meal = h("select", { class: "fit-input", name: "meal" },
        MEALS.map(key => h("option", { value: key }, t("meal" + cap(key)))));
      meal.value = action.meal || (hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 18 ? "snack" : "dinner");
      const foods = [...cardFoods(), ...catalogFoods()];
      const added = new Set();
      const rows = action.items.map((item, index) => {
        const found = logic.findFoods(item.food, foods);
        if (!found.length) {
          return { node: h("li", null, h("p", null, t("coachNoFood").replace("{name}", () => item.food)),
            button(t("coachMakeCard"), () => toReview({ name: item.food }), true)) };
        }
        const select = h("select", { class: "fit-input", name: "food" },
          found.map(food => h("option", { value: food.key }, food[lang()] + (food.brand ? " · " + food.brand : "") + " · " + show(food.kcal) + " " + t("coachPer100"))),
          h("option", { value: "" }, t("coachSkip")));
        if (!found.sure) select.value = "";
        const chosen = () => found.find(food => food.key === select.value);
        const unit = () => chosen()?.card ? bridge.unitOf(chosen().card) : "g";
        const label = h("span");
        // The person's grams fit only a food counted in grams.
        const amount = input({ type: "text", inputmode: "decimal", name: "amount", autocomplete: "off" }, unit() === "g" ? show(item.grams) : "");
        const relabel = () => { label.textContent = t("coachAmount") + ", " + t("unit_" + unit()); };
        select.addEventListener("change", () => { relabel(); if (unit() !== "g") amount.value = ""; });
        relabel();
        return {
          index, select, amount, chosen, unit,
          node: h("li", { class: "fit-grid" }, field(t("coachFood").replace("{name}", () => item.food), select),
            h("label", { class: "fit-label" }, label, amount))
        };
      });
      const usable = rows.filter(row => row.select);
      const body = [h("div", { class: "fit-grid" }, field(t("coachDay"), day), field(t("mealLabel"), meal)),
        h("ul", { class: "fit-list" }, rows.map(row => row.node))];
      if (!usable.length) return h("section", { class: "fit-proposal", "aria-label": t("coachDiaryTitle") }, h("h2", null, t("coachDiaryTitle")), body);

      return proposal(t("coachDiaryTitle"), body, t("coachDiaryAdd"), fail => {
        const picked = usable.filter(row => row.chosen() && !added.has(row.index));
        if (!picked.length) return fail(t("coachNothing"));
        for (const row of picked) {
          const parsed = nutrition.parseNumber(row.amount.value);
          const bad = parsed.error || parsed.less || !(parsed.value > 0 && parsed.value <= 5000);
          row.amount.setAttribute("aria-invalid", String(bad));
          if (bad) { row.amount.focus(); return fail(t("amountError")); }
          row.value = parsed.value;
        }
        if (!day.value) return fail(t("coachDayError"));
        for (const row of picked) {
          const food = row.chosen();
          const saved = food.card
            ? root.MeloralabDiary?.add(bridge.entryFields(food.card, row.value,
              { day: day.value, meal: meal.value, amountText: show(row.value) + " " + t("unit_" + row.unit()) }))
            : root.MeloralabDiary?.addFood(food.id, row.value, day.value, meal.value);
          if (!saved) return fail(t("diaryError"));
          // A second press after a failure must not write the first ones again.
          added.add(row.index);
          row.select.disabled = row.amount.disabled = true;
        }
        const date = day.value;
        return { text: t("coachDiaryDone"), label: t("diaryOpen"), open: () => root.MeloralabNavigation.openDiary({ day: date }) };
      }, done);
    }

    function productProposal(action) {
      const values = {};
      for (const [name, value] of [["kcal", action.kcal], ["protein", action.protein], ["fat", action.fat], ["carb", action.carb]]) {
        if (value != null) values[name] = value;
      }
      return h("section", { class: "fit-proposal", "aria-label": t("coachCardTitle") },
        h("h2", null, t("coachCardTitle")),
        h("p", null, [action.name, action.brand].filter(Boolean).join(" · ")),
        h("p", { class: "fit-hint" }, t("coachCardText")),
        h("div", { class: "fit-actions" }, button(t("coachCardOpen"), () => toReview({ ...action, values }))));
    }

    const exerciseName = id => catalogue.get(id)?.[lang()].name || t("unknownExercise");

    function planProposal(draft, done) {
      const list = h("ul", null, draft.exercises.map(item => h("li", null,
        exerciseName(item.exercise_id) + " — " + item.sets + " × " + item.target + " " + t("short_" + (catalogue.get(item.exercise_id)?.unit || "reps")))));
      return proposal(t("coachPlanTitle") + ": " + draft.title, list, t("coachPlanSave"), fail => {
        if (!act(() => controller.saveRecord(logic.template(store.newId(), draft)))) return fail(t("storageError"));
        return { text: t("coachPlanDone"), label: t("areaTraining"), href: "#fit/training" };
      }, done);
    }

    function workoutProposal(action, done) {
      const day = daySelect(action.day);
      const exercises = action.items.map(item => {
        const unit = catalogue.get(item.exercise_id)?.unit || "reps";
        const sets = item.sets.map((set, index) => {
          const label = key => t(key) + " " + (index + 1) + ": " + exerciseName(item.exercise_id);
          const count = input({ type: "text", inputmode: "numeric", autocomplete: "off", "aria-label": label("coachSet") }, show(set.count));
          const weight = input({ type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": label("coachSetWeight") }, show(set.weight));
          return { count, weight, node: h("div", { class: "fit-grid fit-proposal-set" },
            field(t("short_" + unit), count), field(t("kg"), weight)) };
        });
        return { item, unit, sets, node: h("li", null, h("h3", null, exerciseName(item.exercise_id)), sets.map(set => set.node)) };
      });
      const body = [h("div", { class: "fit-grid" }, field(t("coachDay"), day)), h("ul", { class: "fit-list" }, exercises.map(entry => entry.node))];
      return proposal(t("coachLogTitle"), body, t("coachLogSave"), fail => {
        const items = [];
        for (const entry of exercises) {
          const sets = [];
          for (const set of entry.sets) {
            const count = trainingLogic.parseCount(set.count.value, entry.unit);
            const weight = trainingLogic.parseWeight(set.weight.value);
            set.count.setAttribute("aria-invalid", String(!!count.error || count.value == null));
            set.weight.setAttribute("aria-invalid", String(!!weight.error));
            if (count.error || count.value == null) { set.count.focus(); return fail(t("coachCountError")); }
            if (weight.error) { set.weight.focus(); return fail(t("coachWeightError")); }
            sets.push({ count: count.value, weight: weight.value });
          }
          items.push({ exercise_id: entry.item.exercise_id, sets });
        }
        if (!day.value) return fail(t("coachDayError"));
        const record = logic.workout(store.newId(), t("sessionDefaultName"), items, day.value, new Date());
        if (!record || !act(() => controller.saveRecord(record))) return fail(t("storageError"));
        return { text: t("coachLogDone"), label: t("coachLogOpen"), href: "#fit/training/session/" + record.id };
      }, done);
    }

    // The diary already has the calculator; the chat only hands over what the person wrote.
    function needsProposal(action) {
      const known = NEEDS.filter(key => action[key] != null);
      const open = () => {
        root.MeloralabNavigation.openDiary({});
        const fill = () => {
          const box = doc.getElementById("diaryNeeds"), form = box?.querySelector("form");
          if (!form) return;
          box.open = true;
          for (const key of known) form.elements["needs" + cap(key)].value = action[key];
          form.elements.needsSex.focus();
        };
        if (root.MeloralabLateReady) fill();
        else root.addEventListener("melora:late-ready", fill, { once: true });
      };
      return h("section", { class: "fit-proposal", "aria-label": t("coachNeedsTitle") },
        h("h2", null, t("coachNeedsTitle")),
        known.length ? h("p", null, known.map(key => t("coachNeeds_" + key).replace("{n}", () => show(action[key]))).join(" · ")) : null,
        h("p", { class: "fit-hint" }, t("coachNeedsText")),
        h("div", { class: "fit-actions" }, button(t("coachNeedsOpen"), open)));
    }

    function openProposal(action) {
      if (!SCREENS.includes(action.screen)) return null;
      const name = t("coachScreen_" + action.screen);
      return h("div", { class: "fit-actions" }, button(t("coachOpen").replace("{name}", () => name), () => {
        if (action.screen === "diary") root.MeloralabNavigation.openDiary({});
        else root.location.hash = "#fit/" + action.screen;
      }, true));
    }

    function proposals(turn) {
      const reply = turn.reply;
      const kept = key => ({ get value() { return turn.done[key]; }, set value(next) { turn.done[key] = next; } });
      return [
        reply.draft && planProposal(reply.draft, kept("draft")),
        (reply.actions || []).map((action, index) => action.type === "diary_add" ? diaryProposal(action, kept(index))
          : action.type === "product_add" ? productProposal(action)
          : action.type === "workout_log" ? workoutProposal(action, kept(index))
          : action.type === "needs" ? needsProposal(action)
          : action.type === "open" ? openProposal(action) : null)
      ];
    }

    // ---- Conversation ----

    // Which entries of the app's own list the answer rests on, with the EU register they come from.
    function sourcesLine(ids) {
      const names = (ids || []).map(id => supplements.get(id.replace(/^sub:/, ""))?.[lang()]).filter(Boolean);
      return names.length ? h("p", { class: "fit-hint" }, t("coachSources").replace("{names}", () => names.join(", ")) + " ",
        h("a", { class: "fit-link", href: supplements.SOURCE.url, target: "_blank", rel: "noopener noreferrer" }, t("supSource"))) : null;
    }

    function build(turn) {
      if (turn.role === "user") return h("div", { class: "fit-turn fit-turn-user" }, h("p", null, turn.text));
      const reply = turn.reply;
      return h("div", { class: "fit-turn" },
        h("p", null, turn.error ? t(turn.error) : turn.text),
        reply?.limitations?.length ? h("p", { class: "fit-hint" }, reply.limitations.join(" ")) : null,
        reply ? sourcesLine(reply.source_ids) : null,
        reply ? proposals(turn) : null);
    }

    // A turn keeps its nodes, so what was typed into a proposal survives a redraw of the screen.
    function nodeOf(turn) {
      if (!turn.node || turn.lang !== lang()) {
        turn.lang = lang();
        turn.node = build(turn);
      }
      return turn.node;
    }

    function add(turn) {
      state.turns.push(turn);
      if (view && onCoach()) {
        view.list.append(nodeOf(turn));
        view.list.hidden = false;
      }
    }

    function busy(on) {
      state.busy = on;
      if (!view) return;
      view.send.disabled = on;
      view.cancel.hidden = !on;
      view.status.textContent = on ? t("coachThinking") : "";
    }

    async function ask(message) {
      const mine = state;
      const history = mine.turns.filter(turn => !turn.error).slice(-6)
        .map(turn => ({ role: turn.role, text: turn.text.slice(0, 600) }));
      add({ role: "user", text: message });
      busy(true);
      const stop = mine.stop = new AbortController();
      let data = null, answered = false;
      try {
        const client = root.MeloralabAccountSync?.getClient?.();
        // Not crypto.randomUUID: it is missing on a phone that opens a local address over plain http.
        const id = store.newId().slice(4).replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
        const body = { request_id: id, locale: lang(), task: "assistant", message, history, today: logic.isoDay(new Date()) };
        const result = await client.functions.invoke("fit-coach", { body, signal: stop.signal });
        // A status means the server answered: then the network is not to blame.
        answered = !!result.error?.context?.status;
        data = result.error ? await result.error.context?.clone?.().json().catch(() => null) : result.data;
      } catch {
        data = null;
      }
      // Signed out or another account meanwhile: the answer belongs to nobody on this screen.
      if (state !== mine || mine.scope !== controller.scope()) return;
      busy(false);
      // Only the waiting stops: a request that has left may still be answered and counted on the server.
      if (stop.signal.aborted) add({ role: "assistant", text: "", error: "coachCancelled", done: {} });
      else if (data?.status === "ok" || data?.status === "refused") {
        add({ role: "assistant", text: String(data.answer || ""), reply: data.status === "ok" ? data : null, done: {} });
      } else {
        const reason = data?.reason === "invalid_reply" ? "provider" : data?.reason;
        const key = ERRORS.includes(reason) ? reason : answered ? "rejected" : "network";
        add({ role: "assistant", text: "", error: "coachErr_" + key, done: {} });
      }
    }

    function gate(title, text, ...more) {
      return h("section", { class: "fit-card" }, h("h2", null, title), h("p", null, text), more);
    }

    function consentCard(redraw) {
      const box = h("input", { type: "checkbox", id: "fitCoachConsent" });
      const note = h("p", { class: "fit-error", role: "alert" });
      return gate(t("coachConsentTitle"), t("coachConsentText"),
        h("label", { class: "fit-choice" }, box, h("span", null, t("coachConsentBox"))),
        note,
        button(t("coachStart"), () => {
          if (!box.checked) { note.textContent = t("coachConsentNeeded"); return box.focus(); }
          try { storage.setItem(consentKey(), "yes"); } catch { note.textContent = t("storageError"); return; }
          redraw();
          doc.getElementById("fitCoachInput")?.focus();
        }));
    }

    function chat() {
      const list = h("div", { class: "fit-chat", "aria-label": t("coachLog"), role: "log", hidden: !state.turns.length }, state.turns.map(nodeOf));
      const text = h("textarea", { class: "fit-input", id: "fitCoachInput", rows: 3, maxlength: 1000 });
      text.value = state.input;
      text.addEventListener("input", () => { state.input = text.value; });
      const send = h("button", { class: "fit-btn", type: "submit", disabled: state.busy }, t("coachSend"));
      const status = h("p", { class: "fit-note", role: "status" }, state.busy ? t("coachThinking") : "");
      const cancel = button(t("coachCancel"), () => state.stop?.abort(), true, { hidden: !state.busy });
      const form = h("form", { class: "fit-card fit-form" },
        field(t("coachQuestion"), text),
        h("div", { class: "fit-actions" }, send, cancel),
        h("p", { class: "fit-hint" }, t("coachHint")));
      form.addEventListener("submit", event => {
        event.preventDefault();
        const message = text.value.trim();
        if (!message || state.busy) return;
        text.value = state.input = "";
        ask(message);
      });
      view = { list, send, cancel, status };
      const examples = h("div", { class: "fit-actions fit-examples" }, EXAMPLES.map(key =>
        button(t(key), () => { text.value = state.input = t(key); text.focus(); }, true)));
      return [list, status, examples, form];
    }

    return {
      screen(redraw) {
        follow();
        view = null;
        const body = [head(t("areaCoach"), t("coachIntro"), true), syncBox()];
        if (!controller.scope()) body.push(gate(t("coachSignInTitle"), t("coachSignIn"), button(t("coachSignInButton"), () => doc.querySelector("#accountBtn")?.click())));
        else if (!controller.profile()?.adult) body.push(gate(t("coachAdultTitle"), t("coachAdult"), h("a", { class: "fit-btn", href: "#fit/profile" }, t("profileFill"))));
        else if (!consented()) body.push(consentCard(redraw));
        else body.push(...chat());
        body.push(backLink());
        return { key: "coach", title: "areaCoach", body };
      },
      consented,
      // After "delete my Fit data" or a withdrawal the conversation and the agreement go too.
      reset() {
        state = fresh(controller.scope());
        try { storage.removeItem(consentKey()); return true; } catch { return false; }
      }
    };
  };
})(globalThis);
