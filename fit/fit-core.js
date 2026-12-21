(function (root) {
  "use strict";

  const doc = root.document;
  const page = doc.getElementById("fitPage");
  const i18n = root.MeloraFitI18n;
  const profileApi = root.MeloraFitProfile;
  const lang = () => doc.documentElement.lang === "de" ? "de" : "ru";
  const t = key => i18n.t(key, lang());
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);
  let current = "";
  let rendered = false;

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

  function safeStorage() {
    try { return root.localStorage; } catch { return null; }
  }

  function readProfile() {
    const storage = safeStorage();
    return storage ? profileApi.load(storage) : null;
  }

  function head(title, intro, trial) {
    // A div, not <header>: the site styles every <header> as the sticky top bar.
    return h("div", { class: "fit-head" },
      h("p", { class: "fit-kicker" }, "MELORA", trial ? h("span", { class: "fit-badge" }, t("trial")) : null),
      h("h1", { id: "fitTitle", tabindex: "-1" }, title),
      intro ? h("p", { class: "fit-lead" }, intro) : null);
  }

  const AREAS = ["areaScan", "areaTraining", "areaSupplements", "areaProgress", "areaCoach"];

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

  function dashboard() {
    const profile = readProfile();
    return [
      head(t("title"), t("intro"), true),
      h("ul", { class: "fit-status", "aria-label": t("storageLocal") },
        h("li", null, t("storageLocal")), h("li", null, t("aiOff"))),
      h("section", { class: "fit-card", "aria-labelledby": "fitProfileHead" },
        h("h2", { id: "fitProfileHead" }, profile ? t("profileSummary") : t("profileMissingTitle")),
        profile ? summary(profile) : h("p", null, t("profileMissingText")),
        h("a", { class: "fit-btn", href: "#fit/profile" }, profile ? t("profileEdit") : t("profileFill"))),
      h("section", { "aria-labelledby": "fitAreasHead" },
        h("h2", { id: "fitAreasHead", class: "fit-h2" }, t("areasTitle")),
        h("ul", { class: "fit-areas" }, AREAS.map(key =>
          h("li", { class: "fit-area" },
            h("div", null, h("h3", null, t(key)), h("p", null, t(key + "Text"))),
            h("span", { class: "fit-soon" }, t("soon")))))),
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
    const profile = readProfile() || profileApi.normalize({});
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
      const storage = safeStorage();
      status.textContent = storage && profileApi.save(storage, next) ? t("saved") : t("storageError");
    });
    form.querySelector("#fitProfileReset").addEventListener("click", () => {
      if (!root.confirm(t("resetConfirm"))) return;
      const storage = safeStorage();
      status.textContent = storage && profileApi.clear(storage) ? t("resetDone") : t("storageError");
      for (const box of form.querySelectorAll("input[type=checkbox]")) box.checked = false;
      form.querySelector("input[name=experience][value=beginner]").checked = true;
      form.querySelector("input[name=goal][value=general]").checked = true;
      form.querySelector("input[name=equipment][value=none]").checked = true;
      form.elements.days.value = "3";
      form.elements.minutes.value = "45";
    });
    return [head(t("profileTitle"), t("profileIntro"), false), form, backLink()];
  }

  function backLink() {
    return h("p", null, h("a", { class: "fit-link", href: "#fit" }, "← " + t("back")));
  }

  function coming() {
    return [head(t("comingTitle"), t("comingText"), false), backLink()];
  }

  function render(hash) {
    if (!page) return;
    current = hash || "#fit";
    const route = current.replace(/^#fit\/?/, "").split("/")[0];
    const body = route === "" ? dashboard() : route === "profile" ? profileForm() : coming();
    page.setAttribute("aria-label", t("title"));
    page.replaceChildren(h("div", { class: "fit-wrap" }, body));
    doc.title = (route === "profile" ? t("profileTitle") : t("title")) + " · MELORA";
    // Keyboard and screen reader users land on the new heading; the first render keeps the page's own focus.
    if (rendered && !doc.documentElement.hasAttribute("data-pointer")) doc.getElementById("fitTitle")?.focus({ preventScroll: true });
    rendered = true;
  }

  root.addEventListener("meloralab:account-language", () => { if (page && !page.hidden) render(current); });
  root.MeloraFitCore = { render };
})(globalThis);
