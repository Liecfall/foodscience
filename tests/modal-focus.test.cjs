const test = require("node:test");
const assert = require("node:assert/strict");
const { createModalFocus } = require("../modal-focus.js");

function setup() {
  const document = { body: { children: [] }, addEventListener(type, handler) { this[type] = handler; } };
  function element({ inert = false, disabled = false, visible = true, connected = true, tag = "" } = {}) {
    return {
      inert, disabled, tabIndex: 0, isConnected: connected,
      focus() { document.activeElement = this; },
      matches(selector) { return selector === ":disabled" ? this.disabled : selector.split(",").includes(tag); },
      closest() { return this.inert ? this : null; },
      getClientRects() { return visible ? [{}] : []; }
    };
  }
  const main = element(), oldInert = element({ inert: true }), backdrop = element(), script = element({ tag: "script" });
  const first = element(), disabled = element({ disabled: true }), last = element(), hidden = element({ visible: false });
  const buttons = [first, disabled, last, hidden];
  const panel = { querySelectorAll: () => buttons, contains: item => buttons.includes(item) };
  document.body.children = [main, oldInert, backdrop, script, panel];
  const focus = createModalFocus(document);
  function tab(shiftKey = false) {
    const event = { key: "Tab", shiftKey, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
    document.keydown(event);
    return event.defaultPrevented;
  }
  return { document, focus, main, oldInert, backdrop, script, first, last, hidden, panel, element, tab };
}

test("isolates background and restores preexisting inert states on close", () => {
  const { focus, main, oldInert, backdrop, script, panel, first, last } = setup();
  focus.open(panel, first, [backdrop]);
  focus.open(panel, last, [backdrop]);
  assert.equal(main.inert, true);
  assert.equal(backdrop.inert, false);
  assert.equal(script.inert, false);
  assert.equal(focus.release(panel), first);
  assert.equal(main.inert, false);
  assert.equal(oldInert.inert, true);
});

test("Tab wraps within visible enabled controls and resumes normally after close", () => {
  const { document, focus, main, first, last, panel, tab } = setup();
  focus.open(panel, main);
  last.focus();
  assert.equal(tab(), true);
  assert.equal(document.activeElement, first);
  assert.equal(tab(true), true);
  assert.equal(document.activeElement, last);
  focus.release(panel);
  assert.equal(tab(), false);
});

test("restoration can skip a removed or hidden opener in favor of an available control", () => {
  const { document, focus, first, hidden, element } = setup();
  assert.equal(focus.focus(element({ connected: false }), hidden, first), true);
  assert.equal(document.activeElement, first);
});
