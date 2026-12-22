// What the assistant may ask the site to do. The model only proposes: the browser shows each proposal
// and nothing is written before the person confirms it. There is no way to change or delete anything.
import type { Unit } from "./schemas.ts";

const MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
const SCREENS = ["diary", "scan", "products", "supplements", "training", "progress", "profile"] as const;
const COUNT_LIMIT: Record<Unit, number> = { reps: 1000, seconds: 3600, minutes: 600 };

type Meal = typeof MEALS[number];
type Amount = number | null;
export type SiteAction =
  | { type: "diary_add"; day: string; meal: Meal | null; items: { food: string; grams: Amount }[] }
  | { type: "product_add"; name: string; brand: string; basis: "100g" | "100ml"; kcal: Amount; protein: Amount; fat: Amount; carb: Amount }
  | { type: "workout_log"; day: string; items: { exercise_id: string; sets: { count: Amount; weight: Amount }[] }[] }
  | { type: "open"; screen: typeof SCREENS[number] }
  | { type: "needs"; height: Amount; weight: Amount; age: Amount };

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const list = (value: unknown, max: number): unknown[] => Array.isArray(value) ? value.slice(0, max) : [];
const name = (value: unknown, max: number): string => typeof value === "string" ? value.trim().slice(0, max) : "";
const dayOf = (value: unknown): string =>
  typeof value === "string" && /^(?:today|yesterday|tomorrow|\d{4}-\d{2}-\d{2})$/.test(value) ? value : "today";

// Every number the person wrote; also the thousandfold where a kilogram or litre follows.
export function saidNumbers(texts: string[]): Set<number> {
  const said = new Set<number>();
  for (const match of texts.join("\n").matchAll(/(\d+(?:[.,]\d+)?)(\s*(?:кг|kg|л|l)(?!\p{L}))?/giu)) {
    const number = Number(match[1].replace(",", "."));
    said.add(number);
    if (match[2]) said.add(Math.round(number * 1000));
  }
  return said;
}

// A number the person did not write is the model's guess: it is left empty for them to fill in.
export function parseActions(value: unknown, said: Set<number>, exercises: Map<string, Unit>): SiteAction[] {
  const amount = (input: unknown, max: number): Amount =>
    typeof input === "number" && said.has(input) && input >= 0 && input <= max ? input : null;

  const atLeast = (input: Amount, min: number): Amount => input !== null && input >= min ? input : null;

  const actions: SiteAction[] = [];
  for (const raw of list(value, 3)) {
    if (!isObject(raw)) continue;
    if (raw.type === "diary_add") {
      const items = list(raw.items, 8).filter(isObject)
        .map((item) => ({ food: name(item.food, 80), grams: amount(item.grams, 5000) || null }))
        .filter((item) => item.food);
      const meal = MEALS.includes(raw.meal as Meal) ? raw.meal as Meal : null;
      if (items.length) actions.push({ type: "diary_add", day: dayOf(raw.day), meal, items });
    } else if (raw.type === "product_add") {
      const title = name(raw.name, 80);
      if (!title) continue;
      actions.push({
        type: "product_add", name: title, brand: name(raw.brand, 60), basis: raw.basis === "100ml" ? "100ml" : "100g",
        kcal: amount(raw.kcal, 1000), protein: amount(raw.protein, 100), fat: amount(raw.fat, 100), carb: amount(raw.carb, 100),
      });
    } else if (raw.type === "workout_log") {
      const items = list(raw.items, 8).filter(isObject).flatMap((item) => {
        const unit = typeof item.exercise_id === "string" ? exercises.get(item.exercise_id) : undefined;
        if (!unit) return [];
        const sets = list(item.sets, 10).filter(isObject)
          .map((set) => ({ count: amount(set.count, COUNT_LIMIT[unit]) || null, weight: amount(set.weight, 1000) }));
        return sets.length ? [{ exercise_id: item.exercise_id as string, sets }] : [];
      });
      if (items.length) actions.push({ type: "workout_log", day: dayOf(raw.day), items });
    } else if (raw.type === "open" && SCREENS.includes(raw.screen as typeof SCREENS[number])) {
      actions.push({ type: "open", screen: raw.screen as typeof SCREENS[number] });
    } else if (raw.type === "needs") {
      // The limits of the diary's calculator. "1,80 м" is 180 cm.
      const tall = raw.height;
      actions.push({
        type: "needs",
        height: typeof tall === "number" && tall >= 130 && tall <= 230 && (said.has(tall) || said.has(tall / 100)) ? tall : null,
        weight: atLeast(amount(raw.weight, 250), 35),
        age: atLeast(amount(raw.age, 99), 18),
      });
    }
  }
  return actions;
}

// The words of the model that end up on a button or in a record.
export function actionTexts(actions: SiteAction[]): string {
  return actions.flatMap((action) =>
    action.type === "diary_add" ? action.items.map((item) => item.food)
    : action.type === "product_add" ? [action.name, action.brand]
    : []
  ).join("\n");
}
