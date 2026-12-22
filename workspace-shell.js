(function () {
  "use strict";

  const sidebar = document.querySelector("#workspaceSidebar");
  const collapse = document.querySelector("#workspaceCollapse");
  const languageButton = document.querySelector("#langBtn");
  const links = [...sidebar.querySelectorAll("[data-workspace]")];
  function routeSection() {
    const hash = location.hash;
    if (hash && !/^#(?:science|lab|product)(?:\/|$)/.test(hash) && !(/^#fit(?:\/|$)/.test(hash) && window.MeloraFit?.enabled()) && !["#diary", "#recipes", "#tea", "#home", "#catalog", "#label", "#about"].includes(hash)) {
      const current = document.body.dataset.workspaceView;
      return current === "product" ? "products" : current || "overview";
    }
    return /^#fit(?:\/|$)/.test(hash) ? "fit" : /^#lab(?:\/|$)/.test(hash) ? "lab" : /^#science(?:\/|$)/.test(hash) ? "science" : hash === "#diary" ? "diary" : hash === "#recipes" ? "recipes" : hash === "#tea" ? "tea" : hash === "#home" || !hash ? "overview" : "products";
  }

  try {
    document.body.classList.toggle("workspace-collapsed", localStorage.getItem("melora-workspace-collapsed") === "true");
  } catch { /* The menu still works when storage is unavailable. */ }

  // Mouse and touch navigation should not leave a focus ring on the page heading; keys bring it back.
  addEventListener("pointerdown", () => { document.documentElement.dataset.pointer = ""; }, true);
  addEventListener("keydown", event => { if (!event.ctrlKey && !event.metaKey && !event.altKey) delete document.documentElement.dataset.pointer; }, true);

  function localize() {
    const language = document.documentElement.lang === "de" ? "de" : "ru";
    for (const link of links) {
      const label = link.querySelector("[data-workspace-ru]");
      if (label) {
        label.textContent = label.dataset[language === "de" ? "workspaceDe" : "workspaceRu"];
        link.title = label.textContent;
      }
    }
    for (const element of [sidebar, sidebar.querySelector(".workspace-nav")]) element.setAttribute("aria-label", language === "de" ? "MELORA-Bereiche" : "Разделы MELORA");
    document.querySelector(".product-crumbs")?.setAttribute("aria-label", language === "de" ? "Navigationspfad" : "Навигация");
    for (const group of sidebar.querySelectorAll("[data-workspace-label-ru]")) {
      group.textContent = group.dataset[language === "de" ? "workspaceLabelDe" : "workspaceLabelRu"];
    }
    collapse.querySelector("span").textContent = document.body.classList.contains("workspace-collapsed")
      ? language === "de" ? "Menü ausklappen" : "Развернуть меню"
      : language === "de" ? "Menü einklappen" : "Свернуть меню";
    collapse.title = collapse.querySelector("span").textContent;
  }

  function activate(name) {
    const mobile = document.querySelector(".mobile-journal-nav");
    const current = name === "overview" || name === "recipes" ? '[data-nav="overview"]' : name === "products" ? "#mobileCatalogNav" : name === "diary" ? "[data-open-diary]" : "#mobileMoreBtn";
    mobile?.querySelectorAll("a, button").forEach(button => {
      if (button.matches(current)) button.setAttribute("aria-current", name === "recipes" ? "location" : "page");
      else button.removeAttribute("aria-current");
    });
    document.querySelectorAll("#mobileMoreMenu [data-workspace], #mobileMoreMenu [data-nav], #mobileMoreMenu [data-open-tea]").forEach(button => {
      if ((button.dataset.workspace || button.dataset.nav || (button.hasAttribute("data-open-tea") ? "tea" : "")) === name) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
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
    window.MeloralabNavigation.closeMore();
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
      else {
        const hint = document.querySelector("#compareStartHint");
        hint.hidden = false;
        hint.focus();
        hint.scrollIntoView({ block: "nearest" });
      }
    } else if (action === "calculator") window.MeloralabNavigation.openCalculator({ trigger: trigger?.closest?.("button") || document.activeElement });
    else if (action === "diary") window.MeloralabNavigation.openDiary();
    else if (action === "science" || action === "lab") window.MeloralabNavigation.showKnowledge("#" + action);
    else if (action === "fit") window.MeloralabNavigation.showFit("#fit");
    else if (action === "recipes") window.MeloralabNavigation.showRecipes();
    else if (action === "tea") document.querySelector("header [data-open-tea]").click();
    else if (action === "notes") window.MeloralabNavigation.openDiary({ notebook: true });
    activate(routeSection());
  }

  sidebar.addEventListener("click", event => {
    const action = event.target.closest("[data-workspace]")?.dataset.workspace;
    if (!action) return;
    event.preventDefault();
    handleAction(action, event.target);
  });

  document.addEventListener("click", event => {
    const entry = event.target.closest("[data-nav], #mobileMoreMenu [data-workspace]");
    if (!entry || sidebar.contains(entry)) return;
    event.preventDefault();
    handleAction(entry.dataset.nav || entry.dataset.workspace, entry);
  });

  window.addEventListener("meloralab:route", event => { if (event.detail) activate(event.detail); });
  collapse.addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("workspace-collapsed");
    collapse.setAttribute("aria-expanded", String(!collapsed));
    try { localStorage.setItem("melora-workspace-collapsed", String(collapsed)); } catch { /* Menu state remains in memory. */ }
    localize();
  });

  window.addEventListener("meloralab:account-language", localize);
  collapse.setAttribute("aria-expanded", String(!document.body.classList.contains("workspace-collapsed")));
  activate(routeSection());
  localize();
})();
