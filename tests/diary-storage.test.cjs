const test = require("node:test");
const assert = require("node:assert/strict");
const { goalsKey, readDiary, migrateDiary, writeDiary, writeGoal, canRepeat } = require("../diary-storage.js");

const diaryKey = "foodlab-nutrition-diary-v1";
const backupKey = "foodlab-nutrition-diary-v1-backup-v2";
const entry = { id: "а", name: "Рис", grams: 80, day: "2026-11-28", meal: "lunch" };

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value)
  };
}

test("reads an empty diary and saves validated entries in the existing format", () => {
  const storage = memoryStorage();
  assert.deepEqual(readDiary(storage), []);
  writeDiary(storage, [entry]);
  assert.deepEqual(JSON.parse(storage.getItem(diaryKey)), { version: 2, entries: [entry] });
  assert.deepEqual(readDiary(storage), [entry]);
});

test("rejects broken current diaries on both read and write without replacing the stored copy", () => {
  const invalidRecords = [
    "{broken", JSON.stringify(null), JSON.stringify({ version: 3, entries: [entry] }),
    JSON.stringify({ version: 2, entries: [entry, null] }),
    JSON.stringify({ version: 2, entries: [entry, { ...entry }] })
  ];
  for (const raw of invalidRecords) {
    const storage = memoryStorage({ [diaryKey]: raw });
    assert.throws(() => readDiary(storage));
    assert.throws(() => writeDiary(storage, [entry]));
    assert.equal(storage.getItem(diaryKey), raw);
  }
});

test("keeps the complete legacy diary as a backup before migration", () => {
  const raw = '[ {"name":"Рис","grams":80}, {"id":"sup","name":"Суп"} ]';
  const storage = memoryStorage({ [diaryKey]: raw });
  migrateDiary(storage, entry => ({ ...entry, id: entry.id || "new" }));
  assert.equal(storage.getItem(backupKey), raw);
  assert.deepEqual(readDiary(storage), [
    { name: "Рис", grams: 80, id: "new" },
    { id: "sup", name: "Суп" }
  ]);
});

test("does not change a damaged legacy diary or replace an existing backup", () => {
  const damaged = '[{"id":"valid"},null]';
  const raw = '[{"id":"valid"}]';
  const malformed = memoryStorage({ [diaryKey]: damaged });
  assert.throws(() => migrateDiary(malformed, entry => entry));
  assert.equal(malformed.getItem(diaryKey), damaged);
  assert.equal(malformed.getItem(backupKey), null);
  const checked = memoryStorage({ [diaryKey]: raw, [backupKey]: "different backup" });
  assert.throws(() => migrateDiary(checked, entry => entry));
  assert.equal(checked.getItem(diaryKey), raw);
  assert.equal(checked.getItem(backupKey), "different backup");
});

test("only returns a changed or cleared goal once the storage write succeeds", () => {
  const storage = memoryStorage({ [goalsKey]: '{"goal":1700}' });
  let goal = 1700;
  const blocked = { ...storage, setItem() { throw new Error("Quota"); } };
  assert.throws(() => { goal = writeGoal(blocked, 1900); });
  assert.throws(() => { goal = writeGoal(blocked, null); });
  assert.equal(goal, 1700);
  assert.equal(storage.getItem(goalsKey), '{"goal":1700}');
  assert.equal(writeGoal(storage, 1900), 1900);
  assert.equal(storage.getItem(goalsKey), '{"goal":1900}');
  assert.equal(writeGoal(storage, null), null);
  assert.equal(storage.getItem(goalsKey), '{"goal":null}');
});

test("shows the repeat action only for dated entries with a supported meal", () => {
  assert.equal(canRepeat(entry.day, entry.meal), true);
  assert.equal(canRepeat(null, "lunch"), false);
  assert.equal(canRepeat(entry.day, null), false);
  assert.equal(canRepeat(entry.day, "unknown"), false);
});
