"use strict";

// Liquid Glass renders the lens. MELORA owns the selected page and every click.
(() => {
  const nav = document.querySelector(".mobile-journal-nav");
  if (!nav) return;
  if (matchMedia("(forced-colors: active)").matches) { nav.removeAttribute("data-glass"); return; }

  const isAction = item => item?.matches("[data-open-nutrition], #mobileMoreBtn");
  const current = () => nav.querySelector(":scope > [aria-current]");
  const glass = () => { try { return window.LiquidGlass?.glass.get(nav) || null; } catch { return null; } };
  let pointer = null, recovery = 0, frame = 0;

  function pageIndex(controller) {
    return controller.items.findIndex(item => item.el === current());
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const controller = glass();
      if (!controller || pointer !== null) return;
      const index = pageIndex(controller);
      if (index >= 0 && controller.on !== index) controller.go(index);
    });
  }

  function releaseLostGesture() {
    clearTimeout(recovery);
    const controller = glass();
    if (!controller || pointer === null || pageIndex(controller) === controller.on) return;
    recovery = setTimeout(() => {
      if (pointer === null) return;
      const id = pointer;
      pointer = null;
      dispatchEvent(new PointerEvent("pointercancel", { pointerId: id }));
      sync();
    }, 500);
  }

  function bind(controller) {
    // v1.4.1 pick() calls mark() on the next frame, which can overwrite the
    // actual route after the app has navigated. Keep its refraction and drag,
    // but never let its visual controller rewrite aria-current or open panels.
    controller.pick = index => {
      const item = controller.items[index]?.el;
      if (!item) return;
      const target = isAction(item) ? pageIndex(controller) : index;
      if (target >= 0 && controller.on !== target) controller.go(target);
    };
    sync();
  }

  // The vendored script initializes after this one and may defer offscreen
  // elements. Observe just this bar until its controller exists.
  const observer = new MutationObserver(() => {
    const controller = glass();
    if (!controller) return;
    observer.disconnect();
    bind(controller);
  });
  observer.observe(nav, { attributes: true, childList: true });
  if (glass()) { observer.disconnect(); bind(glass()); }

  nav.addEventListener("pointerdown", event => {
    if (event.isPrimary) pointer = event.pointerId;
  }, { passive: true });
  for (const type of ["pointerup", "pointercancel"]) addEventListener(type, event => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    clearTimeout(recovery);
    queueMicrotask(sync);
  }, { passive: true });

  // Route changes are authoritative, including back/forward navigation and
  // actions that leave the page in place. Never observe data-lg-on: it is
  // transient while the lens moves and can cause a competing animation.
  new MutationObserver(() => {
    if (pointer !== null) releaseLostGesture();
    else sync();
  }).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  nav.addEventListener("click", event => {
    if (isAction(event.target.closest("a, button"))) queueMicrotask(sync);
  });
  addEventListener("hashchange", sync);
  addEventListener("blur", () => {
    if (pointer !== null) {
      dispatchEvent(new PointerEvent("pointercancel", { pointerId: pointer }));
      pointer = null;
    }
    sync();
  });
})();
