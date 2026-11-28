(function (root) {
  "use strict";

  function createModalFocus(document) {
    const tabbable = 'a[href],button,input,select,textarea,summary,[tabindex]';
    let active = null;

    function release(panel) {
      if (active?.panel !== panel) return null;
      const { trigger, background } = active;
      active = null;
      for (const [element, wasInert] of background) element.inert = wasInert;
      return trigger;
    }

    function open(panel, trigger, exclusions = []) {
      if (active?.panel === panel) return;
      if (active) release(active.panel);
      const background = [...document.body.children]
        .filter(element => element !== panel && !exclusions.includes(element) && !element.matches("script,style,link"))
        .map(element => [element, element.inert]);
      for (const [element] of background) element.inert = true;
      active = { panel, trigger, background };
    }

    function focus(...targets) {
      for (const target of targets) {
        if (!target?.isConnected || target.disabled || target.closest("[inert]") || !target.getClientRects().length) continue;
        target.focus({ preventScroll: true });
        if (document.activeElement === target) return true;
      }
      return false;
    }

    document.addEventListener("keydown", event => {
      if (!active || event.key !== "Tab" || event.defaultPrevented) return;
      const { panel } = active;
      const elements = [...panel.querySelectorAll(tabbable)]
        .filter(element => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length);
      if (!elements.length) { event.preventDefault(); return; }
      const first = elements[0], last = elements[elements.length - 1];
      const current = document.activeElement;
      if (!panel.contains(current) || (event.shiftKey ? current === first : current === last)) {
        event.preventDefault();
        focus(event.shiftKey ? last : first);
      }
    });

    return { open, release, focus };
  }

  if (typeof module === "object" && module.exports) module.exports = { createModalFocus };
  else root.MeloralabModalFocus = createModalFocus(root.document);
})(globalThis);
