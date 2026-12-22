(function (root) {
  "use strict";

  const node = typeof require === "function";
  const catalogue = root.MeloraFitExercises || (node ? require("./exercises-data.js") : null);
  const nutrition = root.MeloraFitNutrition || (node ? require("./nutrition-validate.js") : null);

  // 20 exercises of 20 sets stay well under the 32 KB record limit of the store.
  const LIMITS = { items: 20, sets: 20, name: 60, weight: 1000, reps: 1000, seconds: 3600, minutes: 600 };
  const DEFAULT_COUNT = { reps: 10, seconds: 30, minutes: 10 };
  const UNITS = Object.keys(DEFAULT_COUNT);

  const list = value => Array.isArray(value) ? value : [];
  const text = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
  const stamp = value => typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
  const whole = (value, max) => Number.isInteger(value) && value >= 1 && value <= max ? value : null;
  const weightOf = value => typeof value === "number" && value >= 0 && value <= LIMITS.weight ? value : null;
  const unitOf = id => catalogue.get(id)?.unit || "reps";
  const known = item => item && typeof item.exercise === "string" && item.exercise.length > 0 && item.exercise.length <= 40;

  // Typed text to a number: empty is "not stated", anything odd is an error and is never stored.
  function parseCount(input, unit) {
    const parsed = nutrition.parseNumber(input);
    if (parsed.error || parsed.less) return { error: true };
    if (parsed.value === null) return { value: null };
    return whole(parsed.value, LIMITS[unit]) ? { value: parsed.value } : { error: true };
  }

  function parseWeight(input) {
    const parsed = nutrition.parseNumber(input);
    if (parsed.error || parsed.less) return { error: true };
    if (parsed.value === null) return { value: null };
    return weightOf(parsed.value) === null ? { error: true } : { value: parsed.value };
  }

  // Records may come from another device or an older version: keep only what is well formed.
  function template(raw) {
    return {
      id: raw?.id, kind: "template", name: text(raw?.name, LIMITS.name),
      items: list(raw?.items).filter(known).slice(0, LIMITS.items).map(item => ({
        exercise: item.exercise,
        sets: whole(item.sets, LIMITS.sets) || 3,
        target: whole(item.target, LIMITS[unitOf(item.exercise)])
      }))
    };
  }

  function session(raw) {
    return {
      id: raw?.id, kind: "session", name: text(raw?.name, LIMITS.name),
      startedAt: stamp(raw?.startedAt) || new Date(0).toISOString(), endedAt: stamp(raw?.endedAt), pausedAt: stamp(raw?.pausedAt),
      pausedMs: Number.isFinite(raw?.pausedMs) && raw.pausedMs > 0 ? raw.pausedMs : 0,
      items: list(raw?.items).filter(known).slice(0, LIMITS.items).map(item => {
        const unit = UNITS.includes(item.unit) ? item.unit : unitOf(item.exercise);
        return {
          exercise: item.exercise, unit, skipped: item.skipped === true,
          sets: list(item.sets).slice(0, LIMITS.sets).map(set => ({
            count: whole(set?.count, LIMITS[unit]), weight: weightOf(set?.weight), done: set?.done === true
          }))
        };
      })
    };
  }

  const blankSet = count => ({ count, weight: null, done: false });
  const sessionItem = (exercise, sets, count) => ({
    exercise, unit: unitOf(exercise), skipped: false, sets: Array.from({ length: sets }, () => blankSet(count))
  });

  const fresh = (id, name, items, now) => ({
    id, kind: "session", name: text(name, LIMITS.name), startedAt: now.toISOString(), endedAt: null, pausedAt: null, pausedMs: 0, items
  });

  const start = (id, name, plan, now) =>
    fresh(id, name, plan ? template(plan).items.map(item => sessionItem(item.exercise, item.sets, item.target)) : [], now);

  // The same exercises, counts and weights as last time, nothing ticked yet.
  const repeat = (id, old, now) =>
    fresh(id, old.name, session(old).items.map(item => ({ ...item, skipped: false, sets: item.sets.map(set => ({ ...set, done: false })) })), now);

  function addExercise(record, exercise) {
    if (record.items.length >= LIMITS.items || !catalogue.get(exercise)) return record;
    const count = DEFAULT_COUNT[unitOf(exercise)];
    const item = record.kind === "template" ? { exercise, sets: 3, target: count } : sessionItem(exercise, 3, count);
    return { ...record, items: [...record.items, item] };
  }

  const withItem = (record, index, change) => ({ ...record, items: record.items.map((item, at) => at === index ? change(item) : item) });

  const addSet = (record, index) => withItem(record, index, item => item.sets.length >= LIMITS.sets ? item
    : { ...item, sets: [...item.sets, { ...(item.sets.at(-1) || blankSet(DEFAULT_COUNT[item.unit])), done: false }] });

  const removeSet = (record, index) => withItem(record, index, item => item.sets.length <= 1 ? item : { ...item, sets: item.sets.slice(0, -1) });

  const setSkipped = (record, index, skipped) => withItem(record, index, item => ({ ...item, skipped }));

  const editSet = (record, index, setIndex, patch) =>
    withItem(record, index, item => ({ ...item, sets: item.sets.map((set, at) => at === setIndex ? { ...set, ...patch } : set) }));

  const pause = (record, now) => record.endedAt || record.pausedAt ? record : { ...record, pausedAt: now.toISOString() };

  const resume = (record, now) => record.pausedAt
    ? { ...record, pausedAt: null, pausedMs: record.pausedMs + Math.max(0, now - Date.parse(record.pausedAt)) }
    : record;

  // Training time without pauses, in milliseconds.
  function elapsed(record, now) {
    const end = record.endedAt || record.pausedAt;
    return Math.max(0, (end ? Date.parse(end) : now.getTime()) - Date.parse(record.startedAt) - record.pausedMs) || 0;
  }

  const doneSets = record => record.items.reduce((sum, item) => sum + (item.skipped ? 0 : item.sets.filter(set => set.done).length), 0);
  const allSets = record => record.items.reduce((sum, item) => sum + (item.skipped ? 0 : item.sets.length), 0);

  // Only ticked sets become history. Null means there is nothing to keep.
  function finish(record, now) {
    if (record.endedAt) return record;
    const items = record.items.filter(item => !item.skipped)
      .map(item => ({ ...item, sets: item.sets.filter(set => set.done) }))
      .filter(item => item.sets.length);
    return items.length ? { ...resume(record, now), items, endedAt: now.toISOString() } : null;
  }

  const newestFirst = records => records.map(session).sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));
  const running = records => newestFirst(records).filter(record => !record.endedAt);
  const history = records => newestFirst(records).filter(record => record.endedAt);

  const api = {
    LIMITS, parseCount, parseWeight, template, session, start, repeat, addExercise, addSet, removeSet, setSkipped, editSet,
    pause, resume, elapsed, doneSets, allSets, finish, running, history
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitTrainingLogic = api;
})(globalThis);
