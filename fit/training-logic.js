(function (root) {
  "use strict";

  const node = typeof require === "function";
  const catalogue = root.MeloraFitExercises || (node ? require("./exercises-data.js") : null);
  const nutrition = root.MeloraFitNutrition || (node ? require("./nutrition-validate.js") : null);

  // 20 exercises of 20 sets stay well under the 32 KB record limit of the store.
  const LIMITS = { items: 20, sets: 20, name: 60, weight: 1000, reps: 1000, seconds: 3600, minutes: 600 };
  const DEFAULT_COUNT = { reps: 10, seconds: 30, minutes: 10 };
  const PLAN_DATES = 60; // Single planned days kept per template; past ones are dropped on the next change.
  const UNITS = Object.keys(DEFAULT_COUNT);

  const list = value => Array.isArray(value) ? value : [];
  const text = (value, max) => typeof value === "string" ? value.slice(0, max) : "";
  const stamp = value => typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
  const whole = (value, max) => Number.isInteger(value) && value >= 1 && value <= max ? value : null;
  const weightOf = value => typeof value === "number" && value >= 0 && value <= LIMITS.weight ? value : null;
  const unitOf = id => catalogue.get(id)?.unit || "reps";
  const pad = number => String(number).padStart(2, "0");
  // The calendar day where the person is, as YYYY-MM-DD.
  const dayKey = date => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  const noon = day => new Date(day + "T12:00:00");
  const validDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayKey(noon(value)) === value;
  const weekday = day => (noon(day).getDay() + 6) % 7; // Monday is 0, as in the calendar grid.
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

  // Only a planned template carries these two, so the others stay exactly as they were.
  const calendar = (weekdays, dates) => ({ ...(weekdays.length && { weekdays }), ...(dates.length && { dates }) });

  // Records may come from another device or an older version: keep only what is well formed.
  function template(raw) {
    return {
      id: raw?.id, kind: "template", name: text(raw?.name, LIMITS.name),
      items: list(raw?.items).filter(known).slice(0, LIMITS.items).map(item => ({
        exercise: item.exercise,
        sets: whole(item.sets, LIMITS.sets) || 3,
        target: whole(item.target, LIMITS[unitOf(item.exercise)])
      })),
      // The calendar: every week on these weekdays, and on these single dates.
      ...calendar(
        [...new Set(list(raw?.weekdays).filter(value => Number.isInteger(value) && value >= 0 && value <= 6))].sort(),
        [...new Set(list(raw?.dates).filter(validDay))].sort().slice(-PLAN_DATES))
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

  const isPlanned = (plan, day) => list(plan.dates).includes(day) || list(plan.weekdays).includes(weekday(day));

  // Plans a template on a day, once or every week on that weekday. Null means there is no room for another date.
  function planDay(record, day, weekly, today) {
    const plan = template(record);
    const dates = list(plan.dates).filter(date => date >= today && !(weekly && weekday(date) === weekday(day)));
    const weekdays = [...list(plan.weekdays), ...(weekly ? [weekday(day)] : [])];
    if (!weekly && !isPlanned({ weekdays, dates }, day)) {
      if (dates.length >= PLAN_DATES) return null;
      dates.push(day);
    }
    const { weekdays: _, dates: __, ...rest } = plan;
    return template({ ...rest, weekdays, dates });
  }

  // Takes a day off the plan; for a weekly plan that ends the repeat on this weekday.
  function unplanDay(record, day) {
    const { weekdays, dates, ...rest } = template(record);
    return { ...rest, ...calendar(list(weekdays).filter(value => value !== weekday(day)), list(dates).filter(date => date !== day)) };
  }

  // The weeks of a month, Monday first; the cells of other months are null.
  function monthGrid(year, month) {
    const lead = (new Date(year, month, 1).getDay() + 6) % 7;
    const length = new Date(year, month + 1, 0).getDate();
    const cells = [...Array(lead).fill(null), ...Array.from({ length }, (_, at) => dayKey(new Date(year, month, at + 1)))];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, at) => cells.slice(at * 7, at * 7 + 7));
  }

  // What a day holds. `past` comes from history(), `plans` from template(). Plans count from today on:
  // a weekly plan says nothing about the weeks before it was made.
  function dayPlan(past, plans, day, today) {
    const done = past.filter(record => dayKey(new Date(record.startedAt)) === day);
    const planned = day < today ? [] : plans.filter(plan => isPlanned(plan, day) && !done.some(record => record.name === plan.name));
    return { done, planned };
  }

  const api = {
    dayKey, validDay, weekday, planDay, unplanDay, monthGrid, dayPlan,
    LIMITS, parseCount, parseWeight, template, session, start, repeat, addExercise, addSet, removeSet, setSkipped, editSet,
    pause, resume, elapsed, doneSets, allSets, finish, running, history
  };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitTrainingLogic = api;
})(globalThis);
