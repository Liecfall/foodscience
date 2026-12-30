(function (root) {
  "use strict";

  const doc = root.document;
  const page = doc.getElementById("fitPage");
  const i18n = root.MeloraFitI18n;
  const profileApi = root.MeloraFitProfile;
  const lang = () => doc.documentElement.lang === "de" ? "de" : "ru";
  const t = key => i18n.t(key, lang());
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  const controller = root.MeloraFitSync.createController(root);
  const STATUS = { local: "storageLocal", pending: "syncPending", syncing: "syncSyncing", synced: "syncSynced", conflict: "syncConflict", error: "syncError", unavailable: "syncUnavailable" };
  let current = "";
  let rendered = false;
  let known = false; // Whose data to show is settled.
  let shown = "";    // The account and data the screen was drawn from.
  let notice = "";
  let quiet = false; // An action on this screen reports its own result.

  // Text only: nothing from storage or the address bar is ever parsed as HTML.
  function h(tag, attrs, ...children) {
    const node = doc.createElement(tag);
    for (const [name, value] of Object.entries(attrs || {})) {
      if (value === false || value == null) continue;
      if (name === "class") node.className = value;
      else if (name.startsWith("on")) node.addEventListener(name.slice(2), value);
      else node.setAttribute(name, value === true ? "" : value);
    }
    for (const child of children.flat(Infinity)) {
      if (child == null || child === false) continue;
      node.append(child instanceof Node ? child : doc.createTextNode(String(child)));
    }
    return node;
  }

  const routeParts = () => current.replace(/^#fit\/?/, "").split("/");
  const routeName = () => routeParts()[0];
  // Lists redraw when their records change; a card under review never does, to keep what is typed.
  function fingerprint() {
    const [name, ...rest] = routeParts();
    const shownData = name === "products" ? controller.records("personal_product")
      : name === "supplements" ? supplements.watched(rest)
      : name === "training" ? training.watched(rest) : name === "progress" ? progress.watched()
      : name === "" ? training.activeId() : null; // The chat keeps its own state.
    return JSON.stringify([controller.scope(), controller.profile(), shownData]);
  }

  function say(text) {
    const node = doc.getElementById("fitMessage");
    if (node) node.textContent = text;
  }

  // Runs an action without redrawing the screen under the person's hands.
  function act(run) {
    quiet = true;
    try { return run(); } finally {
      quiet = false;
      shown = fingerprint();
      refreshSync();
    }
  }

  function head(title, intro, trial) {
    // A div, not <header>: the site styles every <header> as the sticky top bar.
    return h("div", { class: "fit-head" },
      h("p", { class: "fit-kicker" }, "MELORA", trial ? h("span", { class: "fit-badge" }, t("trial")) : null),
      h("h1", { id: "fitTitle", tabindex: "-1" }, title),
      intro ? h("p", { class: "fit-lead" }, intro) : null);
  }

  const AREAS = ["areaScan", "areaTraining", "areaSupplements", "areaProgress", "areaCoach"];

  // Links of the areas that already work; the others are marked "soon".
  function areaLinks(key) {
    if (key === "areaScan") return [h("a", { class: "fit-btn", href: "#fit/scan" }, t("open")), h("a", { class: "fit-link", href: "#fit/products" }, t("productsTitle"))];
    if (key === "areaSupplements") return [h("a", { class: "fit-btn", href: "#fit/supplements" }, t("open"))];
    if (key === "areaProgress") return [h("a", { class: "fit-btn", href: "#fit/progress" }, t("open"))];
    if (key === "areaCoach") return [h("a", { class: "fit-btn", href: "#fit/coach" }, t("open"))];
    if (key !== "areaTraining") return null;
    const active = training.activeId();
    return [h("a", { class: "fit-btn", href: "#fit/training" }, t("open")),
      active && h("a", { class: "fit-link", href: "#fit/training/session/" + active }, t("activeContinue"))];
  }

  function area(key) {
    const links = areaLinks(key);
    return h("li", { class: links ? "fit-area fit-area-live" : "fit-area" },
      h("div", null, h("h3", null, t(key)), h("p", null, t(key + "Text")), links && h("p", { class: "fit-links" }, links)),
      !links && h("span", { class: "fit-soon" }, t("soon")));
  }

  function summary(profile) {
    const rows = [
      [t("experience"), t("exp" + cap(profile.experience))],
      [t("goal"), t("goal" + cap(profile.goal))],
      [t("equipment"), profile.equipment.map(item => t("eq" + cap(item))).join(", ")],
      [t("days"), profile.days + " " + t("daysUnit")],
      [t("minutes"), profile.minutes + " " + t("minutesUnit")]
    ];
    return h("dl", { class: "fit-summary" }, rows.map(([name, value]) => [h("dt", null, name), h("dd", null, value)]));
  }

  function describe(record) {
    if (!record) return h("p", null, t("deleted"));
    if (record.kind === "profile") return summary(profileApi.normalize(record));
    if (record.kind === "personal_product") return (record.category === "supplement" ? supplements : screens).describe(record);
    if (record.kind === "progress") return progress.describe(record);
    return record.kind === "template" || record.kind === "session" ? training.describe(record) : h("p", null, record.kind + " · " + record.id);
  }

  function conflictCard(conflict) {
    const pick = async choice => {
      if (!await controller.resolve(conflict, choice)) say(t("conflictChanged"));
    };
    return h("section", { class: "fit-card fit-conflict" },
      h("h2", null, t("conflictTitle")),
      h("p", null, t("conflictText")),
      h("div", { class: "fit-versions" },
        h("div", null, h("h3", null, t("onDevice")), describe(conflict.local),
          h("button", { class: "fit-btn", type: "button", onclick: () => pick("local") }, t("keepDevice"))),
        h("div", null, h("h3", null, t("inAccount")), describe(conflict.remote),
          h("button", { class: "fit-btn fit-btn-quiet", type: "button", onclick: () => pick("remote") }, t("keepAccount")))));
  }

  function syncBox() {
    const state = controller.status();
    return h("div", { class: "fit-sync", id: "fitSync" },
      h("ul", { class: "fit-status", "aria-label": t("statusLabel") },
        h("li", { "data-sync": state }, t(STATUS[state])), h("li", null, t("aiBeta"))),
      state === "error" && h("button", { class: "fit-btn fit-btn-quiet", type: "button", onclick: () => controller.syncNow() }, t("retry")),
      controller.conflicts().map(conflictCard),
      controller.guestWaiting() && h("section", { class: "fit-card", "aria-labelledby": "fitGuestHead" },
        h("h2", { id: "fitGuestHead" }, t("guestTitle")),
        h("p", null, t("guestText")),
        h("button", { class: "fit-btn", type: "button", onclick: () => { if (!controller.importGuest()) say(t("storageError")); } }, t("guestImport"))));
  }

  function refreshSync() {
    const old = doc.getElementById("fitSync");
    if (!old) return;
    const held = old.contains(doc.activeElement);
    old.replaceWith(syncBox());
    if (held) doc.getElementById("fitTitle")?.focus({ preventScroll: true });
  }

  function exportData() {
    try {
      const url = URL.createObjectURL(new Blob([controller.exportText()], { type: "application/json" }));
      const link = h("a", { href: url, download: "melora-fit-export.json" });
      doc.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      say(t("storageError"));
    }
  }

  async function wipe(event) {
    const button = event.currentTarget;
    const scope = controller.scope();
    if (!root.confirm(t(controller.scope() ? "wipeConfirmAccount" : "wipeConfirm"))) return;
    button.disabled = true;
    quiet = true;
    const done = await controller.wipe();
    quiet = false;
    button.disabled = false;
    if (done) {
      root.MeloraFitOff.forget(root.localStorage, scope);
      screens.reset();
      training.reset();
      progress.reset();
      supplements.reset();
      coach.reset();
    }
    notice = t(done ? "wipeDone" : "wipeError");
    if (!page.hidden) draw();
  }

  function revokeOff(event) {
    const done = root.MeloraFitOff.forget(root.localStorage, controller.scope());
    if (done) {
      doc.getElementById("fitTitle")?.focus({ preventScroll: true });
      event.currentTarget.remove();
    }
    say(t(done ? "offRevoked" : "storageError"));
  }

  // Withdrawing has to be as easy as agreeing was.
  function revokeAi(event) {
    const done = coach.reset();
    if (done) {
      doc.getElementById("fitTitle")?.focus({ preventScroll: true });
      event.currentTarget.remove();
    }
    say(t(done ? "aiRevoked" : "storageError"));
  }

  function dataCard() {
    return h("section", { class: "fit-card", "aria-labelledby": "fitDataHead" },
      h("h2", { id: "fitDataHead" }, t("dataTitle")),
      h("p", null, t("dataText")),
      h("div", { class: "fit-actions" },
        h("button", { class: "fit-btn fit-btn-quiet", type: "button", id: "fitExport", onclick: exportData }, t("exportData")),
        h("button", { class: "fit-btn fit-btn-quiet", type: "button", id: "fitWipe", onclick: wipe }, t("wipe")),
        root.MeloraFitOff.consented(root.localStorage, controller.scope()) && h("button", { class: "fit-btn fit-btn-quiet", type: "button", id: "fitOffRevoke", onclick: revokeOff }, t("offRevoke")),
        coach.consented() && h("button", { class: "fit-btn fit-btn-quiet", type: "button", id: "fitAiRevoke", onclick: revokeAi }, t("aiRevoke"))));
  }

  function dashboard() {
    const profile = controller.profile();
    return [
      head(t("title"), t("intro"), true),
      syncBox(),
      h("section", { class: "fit-card", "aria-labelledby": "fitProfileHead" },
        h("h2", { id: "fitProfileHead" }, profile ? t("profileSummary") : t("profileMissingTitle")),
        profile ? summary(profile) : h("p", null, t("profileMissingText")),
        h("a", { class: "fit-btn", href: "#fit/profile" }, profile ? t("profileEdit") : t("profileFill"))),
      h("section", { "aria-labelledby": "fitAreasHead" },
        h("h2", { id: "fitAreasHead", class: "fit-h2" }, t("areasTitle")),
        h("ul", { class: "fit-areas" }, AREAS.map(area))),
      h("section", { class: "fit-card", "aria-labelledby": "fitDiaryHead" },
        h("h2", { id: "fitDiaryHead" }, t("diaryTitle")),
        h("p", null, t("diaryText")),
        h("button", { class: "fit-btn fit-btn-quiet", type: "button", "data-open-diary": true }, t("diaryOpen")))
    ];
  }

  function field(legend, controls) {
    return h("fieldset", { class: "fit-field" }, h("legend", null, legend), h("div", { class: "fit-options" }, controls));
  }

  function choice(type, name, value, label, checked) {
    return h("label", { class: "fit-choice" }, h("input", { type, name, value, checked }), h("span", null, label));
  }

  function selectField(name, label, values, selected, suffix) {
    return h("label", { class: "fit-field fit-select" }, h("span", null, label),
      h("select", { name }, values.map(value => h("option", { value, selected: value === selected }, value + " " + suffix))));
  }

  function profileForm() {
    const profile = controller.profile() || profileApi.normalize({});
    const status = h("p", { class: "fit-note", role: "status", id: "fitProfileStatus" });
    const form = h("form", { class: "fit-card fit-form", novalidate: true },
      field(t("experience"), profileApi.EXPERIENCE.map(value => choice("radio", "experience", value, t("exp" + cap(value)), profile.experience === value))),
      field(t("goal"), profileApi.GOALS.map(value => choice("radio", "goal", value, t("goal" + cap(value)), profile.goal === value))),
      field(t("equipment"), profileApi.EQUIPMENT.map(value => choice("checkbox", "equipment", value, t("eq" + cap(value)), profile.equipment.includes(value)))),
      selectField("days", t("days"), [1, 2, 3, 4, 5, 6, 7], profile.days, t("daysUnit")),
      selectField("minutes", t("minutes"), profileApi.MINUTES, profile.minutes, t("minutesUnit")),
      h("div", { class: "fit-field" },
        choice("checkbox", "adult", "yes", t("adult"), profile.adult),
        h("p", { class: "fit-hint" }, t("adultHint"))),
      h("div", { class: "fit-actions" },
        h("button", { class: "fit-btn", type: "submit" }, t("save")),
        h("button", { class: "fit-btn fit-btn-quiet", type: "button", id: "fitProfileReset" }, t("reset"))),
      status);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(form);
      const next = profileApi.normalize({
        experience: data.get("experience"),
        goal: data.get("goal"),
        equipment: data.getAll("equipment"),
        days: data.get("days"),
        minutes: data.get("minutes"),
        adult: data.get("adult") === "yes"
      });
      status.textContent = act(() => controller.saveProfile(next)) ? t("saved") : t("storageError");
    });
    form.querySelector("#fitProfileReset").addEventListener("click", () => {
      if (!root.confirm(t("resetConfirm"))) return;
      status.textContent = act(() => controller.resetProfile()) ? t("resetDone") : t("storageError");
      for (const box of form.querySelectorAll("input[type=checkbox]")) box.checked = false;
      form.querySelector("input[name=experience][value=beginner]").checked = true;
      form.querySelector("input[name=goal][value=general]").checked = true;
      form.querySelector("input[name=equipment][value=none]").checked = true;
      form.elements.days.value = "3";
      form.elements.minutes.value = "45";
    });
    return [head(t("profileTitle"), t("profileIntro"), false), syncBox(), form, dataCard(), backLink()];
  }

  function backLink() {
    return h("p", null, h("a", { class: "fit-link", href: "#fit" }, "← " + t("back")));
  }

  function coming() {
    return [head(t("comingTitle"), t("comingText"), false), backLink()];
  }

  const shared = {
    doc, page, h, t, head, backLink, say, act, controller, lang, syncBox,
    redraw: () => { if (!page.hidden) draw(); },
    toSupplement: card => supplements.prefill(card),
    toReview: card => screens.prefill(card),
    cardOf: record => screens.cardOf(record)
  };
  const screens = root.MeloraFitScreens(shared);
  const training = root.MeloraFitTraining(shared);
  const progress = root.MeloraFitProgress(shared);
  const supplements = root.MeloraFitSupplementScreens(shared);
  const coach = root.MeloraFitCoachScreens(shared);

  const TITLES = { profile: "profileTitle", scan: "areaScan", review: "reviewTitle", products: "productsTitle" };

  function screen() {
    const [name, sub] = routeParts();
    if (name === "") return { key: "", body: dashboard() };
    if (name === "profile") return { key: "profile", body: profileForm() };
    if (name === "products") return { key: "products", body: screens.products() };
    if (name === "scan") return sub === "review" ? { key: "review", body: screens.review() } : { key: "scan", body: screens.scan() };
    if (name === "training") return training.screen(routeParts().slice(1));
    if (name === "progress") return progress.screen();
    if (name === "supplements") return supplements.screen(routeParts().slice(1));
    if (name === "coach") return coach.screen(() => draw());
    return { key: "soon", body: coming() };
  }

  // `move` puts keyboard users on the new heading after a navigation.
  function draw(move) {
    const held = page.contains(doc.activeElement);
    const { key, title, body } = screen();
    shown = fingerprint();
    page.setAttribute("aria-label", t("title"));
    page.replaceChildren(h("div", { class: "fit-wrap" }, body, h("p", { class: "fit-note", role: "status", id: "fitMessage" })));
    say(notice);
    notice = "";
    doc.title = t(title || TITLES[key] || "title") + " · MELORA";
    // Keyboard and screen reader users land on the new heading; the first render keeps the page's own focus.
    if (held || (move && rendered && !doc.documentElement.hasAttribute("data-pointer"))) doc.getElementById("fitTitle")?.focus({ preventScroll: true });
    rendered = true;
  }

  function render(hash) {
    if (!page) return;
    current = hash || "#fit";
    if (known) {
      draw(true);
      controller.syncNow();
      return;
    }
    page.replaceChildren(h("div", { class: "fit-wrap" }, h("p", { role: "status" }, t("loading"))));
    return controller.ready().then(() => {
      known = true;
      if (page.hidden) return;
      draw(true);
      controller.syncNow();
    });
  }

  // New data or another account redraws the screen; a change of sync status only refreshes its panel.
  controller.onChange(() => {
    if (quiet || !known || !page || page.hidden) return;
    if (fingerprint() === shown) refreshSync();
    else draw();
  });
  root.addEventListener("meloralab:account-language", () => {
    if (!known || !page || page.hidden) return;
    // The same screen in another language: what was typed and not saved yet stays.
    const fields = () => [...page.querySelectorAll("input:not([type=file]), select, textarea")];
    const typed = fields().map(node => ({ type: node.type, value: node.value, checked: node.checked }));
    draw();
    const now = fields();
    if (now.length !== typed.length) return;
    now.forEach((node, index) => {
      const old = typed[index];
      if (node.type !== old.type) return;
      if (old.type === "checkbox" || old.type === "radio") node.checked = old.checked;
      else node.value = old.value;
    });
  });
  root.MeloraFitCore = { render };
})(globalThis);
