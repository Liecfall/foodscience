(function (root) {
  "use strict";

  // Progress is read from saved, finished workouts and typed measurements only; nothing is estimated or filled in.
  const node = typeof require === "function";
  const training = root.MeloraFitTrainingLogic || (node ? require("./training-logic.js") : null);
  const nutrition = root.MeloraFitNutrition || (node ? require("./nutrition-validate.js") : null);

  const MEASURES = { weight: { min: 20, max: 400 }, waist: { min: 30, max: 300 } };
  const SERIES_SHOWN = 10;

  const pad = number => String(number).padStart(2, "0");
  // The calendar day where the person is, as YYYY-MM-DD.
  const dayKey = date => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  const monday = date => new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getDay() + 6) % 7);
  const validDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && dayKey(new Date(value + "T12:00:00")) === value;

  // Finished workouts per week (Monday first), oldest week first, empty weeks included.
  function weeks(records, now, count = 8) {
    const done = training.history(records).map(record => dayKey(monday(new Date(record.startedAt))));
    const last = monday(now);
    return Array.from({ length: count }, (_, at) => {
      const start = dayKey(new Date(last.getFullYear(), last.getMonth(), last.getDate() - 7 * (count - 1 - at)));
      return { start, count: done.filter(key => key === start).length };
    });
  }

  function months(records, now, count = 6) {
    const done = training.history(records).map(record => dayKey(new Date(record.startedAt)).slice(0, 7));
    return Array.from({ length: count }, (_, at) => {
      const start = dayKey(new Date(now.getFullYear(), now.getMonth() - (count - 1 - at), 1)).slice(0, 7);
      return { start, count: done.filter(key => key === start).length };
    });
  }

  // Exercises with at least one finished set, the most recently trained first.
  const exercises = records => [...new Set(training.history(records)
    .flatMap(record => record.items.filter(item => item.sets.some(set => set.done)).map(item => item.exercise)))];

  // One point per workout: the heaviest weight, otherwise the best set; minutes are added up.
  function series(records, exercise, limit = SERIES_SHOWN) {
    const workouts = training.history(records).map(record => {
      const items = record.items.filter(item => item.exercise === exercise);
      return { at: record.startedAt, unit: items[0]?.unit, sets: items.flatMap(item => item.sets.filter(set => set.done)) };
    }).filter(workout => workout.sets.length);
    if (!workouts.length) return { metric: null, points: [] };
    const weighted = workouts.some(workout => workout.sets.some(set => set.weight != null));
    const unit = workouts[0].unit;
    const metric = weighted ? "kg" : unit;
    const best = sets => {
      const values = sets.map(set => weighted ? set.weight : set.count).filter(value => value != null);
      if (!values.length) return null;
      return metric === "minutes" ? values.reduce((sum, value) => sum + value, 0) : Math.max(...values);
    };
    const points = workouts.filter(workout => workout.unit === unit)
      .map(workout => ({ at: workout.at, value: best(workout.sets) }))
      .filter(point => point.value != null);
    return { metric, points: points.slice(0, limit).reverse() };
  }

  // A measurement may come from another device: keep only what is well formed.
  function measurement(raw) {
    const clean = name => typeof raw?.[name] === "number" && raw[name] >= MEASURES[name].min && raw[name] <= MEASURES[name].max ? raw[name] : null;
    return { id: raw?.id, kind: "progress", date: validDay(raw?.date) ? raw.date : "", weight: clean("weight"), waist: clean("waist") };
  }

  // Oldest first.
  const measurements = records => records.map(measurement)
    .filter(item => item.date && (item.weight != null || item.waist != null))
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));

  function parseMeasure(input, name) {
    const parsed = nutrition.parseNumber(input);
    if (parsed.error || parsed.less) return { error: true };
    if (parsed.value === null) return { value: null };
    return parsed.value >= MEASURES[name].min && parsed.value <= MEASURES[name].max ? { value: parsed.value } : { error: true };
  }

  // One entry per day: saving a day again completes or corrects it. Returns { record } or { error: field }.
  function entry(records, input, now, newId) {
    if (!validDay(input.date) || input.date < "2000-01-01" || input.date > dayKey(now)) return { error: "date" };
    const weight = parseMeasure(input.weight, "weight");
    if (weight.error) return { error: "weight" };
    const waist = parseMeasure(input.waist, "waist");
    if (waist.error) return { error: "waist" };
    if (weight.value === null && waist.value === null) return { error: "empty" };
    const old = measurements(records).find(item => item.date === input.date);
    return { record: { id: old?.id || newId(), kind: "progress", date: input.date, weight: weight.value ?? old?.weight ?? null, waist: waist.value ?? old?.waist ?? null } };
  }

  const api = { MEASURES, dayKey, weeks, months, exercises, series, measurement, measurements, parseMeasure, entry };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitProgressLogic = api;
})(globalThis);
