const { test } = require("node:test");
const assert = require("node:assert/strict");
const profile = require("../fit/fit-profile-logic.js");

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
