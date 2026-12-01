(function () {
  "use strict";

  const sidebar = document.querySelector("#workspaceSidebar");
  const collapse = document.querySelector("#workspaceCollapse");
  const languageButton = document.querySelector("#langBtn");
  const links = [...sidebar.querySelectorAll("[data-workspace]")];
  let section = "products";

  try {
    document.body.classList.toggle("workspace-collapsed", localStorage.getItem("melora-workspace-collapsed") === "true");
  } catch { /* The menu still works when storage is unavailable. */ }

  function localize() {
    const language = document.documentElement.lang === "de" ? "de" : "ru";
    for (const link of links) {
      const label = link.querySelector("[data-workspace-ru]");
      if (label) {
        label.textContent = label.dataset[language === "de" ? "workspaceDe" : "workspaceRu"];
        link.title = label.textContent;
      }
    }
    sidebar.setAttribute("aria-label", language === "de" ? "MELORA-Bereiche" : "Разделы MELORA");
    for (const group of sidebar.querySelectorAll("[data-workspace-label-ru]")) {
      group.textContent = group.dataset[language === "de" ? "workspaceLabelDe" : "workspaceLabelRu"];
    }
    collapse.querySelector("span").textContent = document.body.classList.contains("workspace-collapsed")
      ? language === "de" ? "Menü ausklappen" : "Развернуть меню"
      : language === "de" ? "Menü einklappen" : "Свернуть меню";
    collapse.title = collapse.querySelector("span").textContent;
  }

  function activate(name) {
    section = name;
    document.body.dataset.workspaceView = name;
    for (const link of links) {
      if (link.classList.contains("workspace-link")) {
        link.classList.toggle("active", link.dataset.workspace === name);
        if (link.dataset.workspace === name) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
    }
  }

  function showCatalog() {
    window.MeloralabNavigation.showProducts();
  }

  function handleAction(action, trigger) {
    if (action === "language") return languageButton.click();
    if (action === "account") return document.querySelector("#accountBtn").click();
    if (action === "overview") {
      window.MeloralabNavigation.showOverview ? window.MeloralabNavigation.showOverview() : (showCatalog(), window.scrollTo({ top: 0 }));
      activate(action);
      return;
    }
    if (action === "products") showCatalog();
    else if (action === "favorites") document.querySelector("#navFavorites").click();
    else if (action === "compare") {
      showCatalog();
      const open = document.querySelector("#comparePanel [data-compare-open]");
      if (!open.disabled) open.click();
      else document.querySelector("#productsTableWrap [data-compare-id], #products [data-compare-id]")?.focus({ preventScroll: true });
    } else if (action === "calculator") window.MeloralabNavigation.openCalculator({ trigger: trigger?.closest?.("button") || document.activeElement });
    else if (action === "diary") window.MeloralabNavigation.openDiary();
    else if (action === "recipes") window.MeloralabNavigation.showRecipes();
    else if (action === "tea") document.querySelector("header [data-open-tea]").click();
    else if (action === "notes") document.querySelector("#mobileMoreMenu [data-open-notebook]").click();
    activate(action);
  }

  sidebar.addEventListener("click", event => {
    const action = event.target.closest("[data-workspace]")?.dataset.workspace;
    if (!action) return;
    event.preventDefault();
    handleAction(action, event.target);
  });

  document.addEventListener("click", event => {
    const entry = event.target.closest("[data-nav]");
    if (!entry || sidebar.contains(entry)) return;
    event.preventDefault();
    handleAction(entry.dataset.nav, entry);
  });

  window.addEventListener("meloralab:route", event => { if (event.detail) activate(event.detail); });
  collapse.addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("workspace-collapsed");
    collapse.setAttribute("aria-expanded", String(!collapsed));
    try { localStorage.setItem("melora-workspace-collapsed", String(collapsed)); } catch { /* Menu state remains in memory. */ }
    localize();
  });

  languageButton.addEventListener("click", () => requestAnimationFrame(localize));
  new MutationObserver(() => {
    if (!document.querySelector("#teaPage").hidden) activate("tea");
    else if (!document.querySelector("#diaryPage").hidden && section !== "recipes" && section !== "notes") activate("diary");
    else if (document.querySelector("#home").hidden === false && ["diary", "tea", "recipes", "notes"].includes(section)) activate("products");
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
  collapse.setAttribute("aria-expanded", String(!document.body.classList.contains("workspace-collapsed")));
  activate("products");
  localize();
})();
