const { test } = require("node:test");
const assert = require("node:assert/strict");
const profile = require("../fit/fit-profile-logic.js");

function memory(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => { data.set(key, String(value)); },
    removeItem: key => { data.delete(key); }
  };
}

test("normalize returns safe defaults for missing or hostile input", () => {
  for (const raw of [undefined, null, 5, "text", [], {}]) {
    assert.deepEqual(profile.normalize(raw), {
      version: 1, experience: "beginner", goal: "general", equipment: ["none"], days: 3, minutes: 45, adult: false
    });
  }
});

test("normalize keeps valid values and drops unknown ones", () => {
  const result = profile.normalize({
    experience: "advanced", goal: "strength", equipment: ["barbell", "rocket", "bands", "barbell"],
    days: "5", minutes: 60, adult: true, extra: "<img src=x onerror=alert(1)>"
  });
  assert.deepEqual(result, {
    version: 1, experience: "advanced", goal: "strength", equipment: ["barbell", "bands"], days: 5, minutes: 60, adult: true
  });
  assert.equal("extra" in result, false);
});

test("normalize rejects out-of-range numbers and non-boolean adult", () => {
  const result = profile.normalize({ days: 9, minutes: 7, adult: "yes" });
  assert.equal(result.days, 3);
  assert.equal(result.minutes, 45);
  assert.equal(result.adult, false);
  assert.equal(profile.normalize({ days: 2.5 }).days, 3);
  assert.equal(profile.normalize({ days: 0 }).days, 3);
});

test("save, load and clear round-trip through storage", () => {
  const storage = memory();
  assert.equal(profile.load(storage), null);
  assert.equal(profile.save(storage, { experience: "intermediate", days: 4, adult: true }), true);
  assert.equal(profile.load(storage).experience, "intermediate");
  assert.equal(profile.load(storage).adult, true);
  assert.equal(profile.clear(storage), true);
  assert.equal(profile.load(storage), null);
});

test("load survives corrupt storage", () => {
  assert.equal(profile.load(memory({ [profile.KEY]: "{not json" })), null);
  const odd = profile.load(memory({ [profile.KEY]: JSON.stringify({ days: 99, adult: true }) }));
  assert.equal(odd.days, 3);
  assert.equal(odd.adult, true);
});

test("save and clear report storage failures instead of throwing", () => {
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("denied"); } };
  assert.equal(profile.save(broken, {}), false);
  assert.equal(profile.clear(broken), false);
  assert.equal(profile.load(broken), null);
});
