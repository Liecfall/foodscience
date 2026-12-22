// What may come in from the browser and what may go back out of the model. Anything else is dropped.
import { parseActions } from "./actions.ts";
import type { SiteAction } from "./actions.ts";
import type { Locale } from "./safety.ts";

export const TASKS = [
  "explain_product",
  "explain_ingredient",
  "workout_draft",
  "review_workout_log",
  "general_sports_nutrition",
  "assistant", // The chat: may answer, draft a plan and propose changes on the site.
] as const;
export type Task = typeof TASKS[number];

export type CoachRequest = {
  request_id: string;
  locale: Locale;
  task: Task;
  message: string;
  context_ids: string[];
  untrusted_text: string;
  history: { role: "user" | "assistant"; text: string }[];
  today: string; // The person's own date, so "on Monday" can be worked out; "" when not sent.
};

export type Unit = "reps" | "seconds" | "minutes";
export type Draft = {
  title: string;
  exercises: { exercise_id: string; sets: number; target: number; rest_s: number }[];
};
export type Action = "save_draft" | "open_exercise" | "open_product";
export type Reply = {
  answer: string;
  source_ids: string[];
  limitations: string[];
  suggested_actions: Action[];
  draft: Draft | null;
  actions: SiteAction[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTEXT_ID = /^(?:sub:)?[a-z0-9-]{1,64}$/;
const TARGET: Record<Unit, [number, number]> = { reps: [1, 50], seconds: [5, 600], minutes: [1, 60] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const textWithin = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;
const whole = (value: unknown, min: number, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

// Unknown fields (a user id, a URL, a "tool") are ignored; a wrong known field refuses the request.
export function parseRequest(value: unknown): CoachRequest | null {
  if (!isObject(value)) return null;
  const { request_id, locale, task, message, context_ids = [], untrusted_text = "", history = [], today = "" } = value;
  if (typeof request_id !== "string" || !UUID.test(request_id)) return null;
  if (locale !== "ru" && locale !== "de") return null;
  if (!TASKS.includes(task as Task)) return null;
  if (!textWithin(message, 1000) || !message.trim()) return null;
  if (!Array.isArray(context_ids) || context_ids.length > 5) return null;
  if (!context_ids.every((id) => typeof id === "string" && CONTEXT_ID.test(id))) return null;
  if (!textWithin(untrusted_text, 1500)) return null;
  if (today !== "" && !(typeof today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(today))) return null;
  if (!Array.isArray(history) || history.length > 6) return null;
  if (!history.every((turn) => isObject(turn) && (turn.role === "user" || turn.role === "assistant") && textWithin(turn.text, 600))) {
    return null;
  }
  return {
    request_id: request_id.toLowerCase(),
    locale,
    task: task as Task,
    message: message.trim(),
    context_ids: context_ids as string[],
    untrusted_text,
    history: history.map((turn) => ({ role: turn.role, text: turn.text })),
    today,
  };
}

// One exercise the model made up, or a count out of range, throws the whole draft away.
function parseDraft(value: unknown, exercises: Map<string, Unit>): Draft | null {
  if (!isObject(value) || !textWithin(value.title, 60) || !value.title.trim()) return null;
  const list = value.exercises;
  if (!Array.isArray(list) || !list.length || list.length > 12) return null;
  const items: Draft["exercises"] = [];
  for (const item of list) {
    if (!isObject(item) || typeof item.exercise_id !== "string") return null;
    const unit = exercises.get(item.exercise_id);
    if (!unit) return null;
    const [min, max] = TARGET[unit];
    if (!whole(item.sets, 1, 8) || !whole(item.target, min, max) || !whole(item.rest_s, 0, 600)) return null;
    items.push({ exercise_id: item.exercise_id, sets: item.sets, target: item.target, rest_s: item.rest_s });
  }
  return { title: value.title.trim(), exercises: items };
}

export function parseReply(
  content: string,
  known: {
    task: Task;
    sources: Set<string>;
    exercises: Map<string, Unit>;
    plannable?: Map<string, Unit>; // What a drafted plan may use, when that is less than what may be logged.
    said?: Set<number>;
  },
): Reply | null {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    return null;
  }
  if (!isObject(value) || !textWithin(value.answer, 1500) || !value.answer.trim()) return null;
  const strings = (input: unknown) => Array.isArray(input) ? input.filter((item): item is string => typeof item === "string") : [];
  const planning = known.task === "workout_draft" || known.task === "assistant";
  const draft = planning ? parseDraft(value.draft, known.plannable ?? known.exercises) : null;
  const actions = strings(value.suggested_actions).filter((action): action is Action =>
    (action === "save_draft" && draft !== null) || action === "open_exercise" || action === "open_product"
  );
  return {
    answer: value.answer.trim(),
    source_ids: [...new Set(strings(value.source_ids).filter((id) => known.sources.has(id)))].slice(0, 5),
    limitations: strings(value.limitations).map((item) => item.slice(0, 200)).filter(Boolean).slice(0, 3),
    suggested_actions: [...new Set(actions)],
    draft,
    actions: known.task === "assistant" ? parseActions(value.actions, known.said ?? new Set(), known.exercises) : [],
  };
}
