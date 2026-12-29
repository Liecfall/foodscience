(function (root) {
  "use strict";

  // Fit is offered to everyone and its files load only when it is opened. ?fit=off hides it in one browser.
  const FLAG = "melora-fit-v1";
  const ROUTE = /^#fit(?:\/|$)/;
  const STYLE = "fit/fit.css?v=13";
  const SCRIPTS = [
    "fit/fit-i18n.js?v=19", "fit/fit-profile-logic.js?v=2", "fit/fit-store.js?v=3", "fit/fit-sync.js?v=4",
    "fit/gtin-logic.js?v=1", "fit/nutrition-validate.js?v=1", "fit/diary-bridge.js?v=1", "fit/off-client.js?v=2",
    "fit/scan-ui.js?v=9", "fit/exercises-data.js?v=1", "fit/training-logic.js?v=2", "fit/training-ui.js?v=3", "fit/progress-logic.js?v=2", "fit/progress-ui.js?v=2",
    "fit/supplements-data.js?v=1", "fit/supplements-logic.js?v=1", "fit/supplements-ui.js?v=1",
    "fit/coach-logic.js?v=1", "fit/coach-ui.js?v=5",
    "fit/fit-core.js?v=9"
  ];

  // ?fit=on or ?fit=off flips the flag for this browser; anything else changes nothing.
  function parseSwitch(search) {
    const value = new URLSearchParams(search || "").get("fit");
    return value === "on" || value === "off" ? value : null;
  }

  function enabled(storage) {
    // Unreadable storage keeps Fit hidden: it could not save anything there anyway.
    try { return (storage || root.localStorage).getItem(FLAG) !== "off"; } catch { return false; }
  }

  function applySwitch(storage, location, history) {
    const choice = parseSwitch(location.search);
    if (!choice) return;
    try {
      if (choice === "off") storage.setItem(FLAG, "off");
      else storage.removeItem(FLAG);
    } catch { /* Without storage the choice cannot persist. */ }
    const params = new URLSearchParams(location.search);
    params.delete("fit");
    const query = params.toString();
    try { history.replaceState(null, "", location.pathname + (query ? "?" + query : "") + location.hash); } catch { /* The address keeps the parameter. */ }
  }

  const api = { FLAG, parseSwitch, enabled, isRoute: hash => ROUTE.test(hash || "") };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }

  const doc = root.document;
  applySwitch(root.localStorage, root.location, root.history);
  let loading = null;

  function addScript(src) {
    return new Promise((resolve, reject) => {
      const node = doc.createElement("script");
      node.src = src;
      node.async = false;
      node.onload = resolve;
      node.onerror = () => reject(new Error("fit asset failed: " + src));
      doc.head.append(node);
    });
  }

  function load() {
    if (!loading) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = STYLE;
      // A missing stylesheet must not keep the screen from opening.
      const styled = new Promise(resolve => { link.onload = link.onerror = resolve; });
      doc.head.append(link);
      // Downloaded together and run in this order (async = false). The core comes last and on its own, so that
      // it never starts with a part missing.
      loading = Promise.all([styled, ...SCRIPTS.slice(0, -1).map(addScript)]).then(() => addScript(SCRIPTS.at(-1)));
      loading.catch(() => { loading = null; });
    }
    return loading;
  }

  function reveal() {
    for (const node of doc.querySelectorAll("[data-fit-entry]")) node.hidden = !enabled();
  }

  root.MeloraFit = {
    ...api,
    enabled: () => enabled(),
    load: addScript,
    render(hash) {
      // The address wins: the hash may have changed again while the files were loading.
      return load().then(() => root.MeloraFitCore.render(ROUTE.test(root.location.hash) ? root.location.hash : hash || "#fit"));
    }
  };
  reveal();
})(globalThis);
