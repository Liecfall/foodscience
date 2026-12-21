const { test } = require("node:test");
const assert = require("node:assert/strict");
const loader = require("../fit/fit-loader.js");

test("only ?fit=on and ?fit=off are switches", () => {
  assert.equal(loader.parseSwitch("?fit=on"), "on");
  assert.equal(loader.parseSwitch("?a=1&fit=off"), "off");
  for (const search of ["", "?fit=1", "?fit=ON", "?fit=", "?fit=on%00", "?xfit=on", undefined]) {
    assert.equal(loader.parseSwitch(search), null, String(search));
  }
});

test("the flag is off by default and only the exact value turns it on", () => {
  const store = value => ({ getItem: () => value });
  assert.equal(loader.enabled(store(null)), false);
  assert.equal(loader.enabled(store("true")), false);
  assert.equal(loader.enabled(store("on")), true);
  assert.equal(loader.enabled({ getItem() { throw new Error("denied"); } }), false);
});

test("only #fit and #fit/... are Fit routes", () => {
  for (const hash of ["#fit", "#fit/profile", "#fit/training/session/x"]) assert.equal(loader.isRoute(hash), true, hash);
  for (const hash of ["", "#fitness", "#fit-x", "#product/fit", "#science", undefined]) assert.equal(loader.isRoute(hash), false, String(hash));
});
