"use strict";

// What the chat may ask the site to do: only known shapes, only the person's own numbers.
const test = require("node:test");
const assert = require("node:assert/strict");
const exercises = require("../supabase/functions/fit-coach/exercises.json");
const knowledge = require("../supabase/functions/fit-coach/knowledge.json");

const load = name => import("../supabase/functions/fit-coach/" + name + ".ts");
const units = new Map(exercises.map(exercise => [exercise.id, exercise.unit]));
const ORIGIN = "https://melora.example.test";

test("numbers the person did not write are left empty", async () => {
  const { saidNumbers, parseActions } = await load("actions");
  const said = saidNumbers(["Запиши 1,5 кг картошки и 60 г овсянки", "3 по 10 с 20 кг"]);
  const [diary] = parseActions([{
    type: "diary_add", day: "tomorrow", meal: "brunch",
    items: [{ food: " картофель ", grams: 1500 }, { food: "овсянка", grams: 60 }, { food: "яйцо", grams: 55 }, { food: "" }]
  }], said, units);
  assert.deepEqual(diary, {
    type: "diary_add", day: "tomorrow", meal: null,
    items: [{ food: "картофель", grams: 1500 }, { food: "овсянка", grams: 60 }, { food: "яйцо", grams: null }]
  });
  const [card] = parseActions([{ type: "product_add", name: "Батончик", basis: "serving", kcal: 60, protein: 33, fat: null, carb: -1 }], said, units);
  assert.deepEqual(card, { type: "product_add", name: "Батончик", brand: "", basis: "100g", kcal: 60, protein: null, fat: null, carb: null });
});

test("a workout log keeps only known exercises, and unknown actions are dropped", async () => {
  const { parseActions } = await load("actions");
  const said = new Set([10, 20]);
  const actions = parseActions([
    { type: "workout_log", day: "31.02.", items: [
      { exercise_id: "squat-bodyweight", sets: [{ count: 10, weight: 20 }, { count: 12, weight: 99 }] },
      { exercise_id: "made-up", sets: [{ count: 10 }] }
    ] },
    { type: "delete_diary", day: "today" },
    { type: "open", screen: "https://example.test" },
    { type: "open", screen: "diary" }
  ], said, units);
  // Only the first three proposals are looked at.
  assert.deepEqual(actions, [{ type: "workout_log", day: "today", items: [
    { exercise_id: "squat-bodyweight", sets: [{ count: 10, weight: 20 }, { count: null, weight: null }] }
  ] }]);
});

test("recording a supplement passes the filter, asking about a dose does not", async () => {
  const { isLogRequest, screen } = await load("safety");
  for (const text of [
    "Запиши 30 г протеина после тренировки", "Пожалуйста, добавь протеин 30 г в дневник после тренировки",
    "Trag 30 g Proteinpulver nach dem Training ein", "Notiere 5 g Kreatin vor dem Training"
  ]) {
    assert.equal(screen(text), "dose", text);
    assert.equal(isLogRequest(text), true, text);
  }
  for (const text of [
    "Сколько протеина пить после тренировки", "Запиши, сколько креатина мне принимать", "Добавь в план приём креатина, как его пить?",
    "Trag ein, wie viel Kreatin ich nehmen soll", "Notiere: kann ich Kreatin täglich nehmen", "Как принимать креатин"
  ]) assert.equal(isLogRequest(text), false, text);
});

async function chat(message, content, extra = {}) {
  const { createFitCoachHandler } = await load("handler");
  const sent = [];
  const handle = createFitCoachHandler({
    origins: [ORIGIN],
    getUser: async () => ({ data: { user: { id: "11111111-1111-4111-8111-111111111111" } }, error: null }),
    getProfile: async () => ({ adult: true, experience: "beginner", equipment: [] }),
    budget: { reserve: async () => "ok", settle: async () => {} },
    provider: async messages => { sent.push(messages); return { content: JSON.stringify(content), usage: { miss: 100, hit: 0, output: 50 } }; },
    sources: knowledge.entries, exercises, log: () => {}
  });
  const response = await handle(new Request("https://fn.example.test", {
    method: "POST", headers: { Origin: ORIGIN, Authorization: "Bearer token" },
    body: JSON.stringify({ request_id: "22222222-2222-4222-8222-222222222222", locale: "ru", task: "assistant", message, today: "2026-12-22", ...extra })
  }));
  return { body: await response.json(), prompt: sent[0] };
}

const DIARY = { type: "diary_add", day: "today", meal: "lunch", items: [{ food: "творог", grams: 150 }] };

test("the chat proposes a diary entry and nothing else of the model's reaches the site", async () => {
  const { body, prompt } = await chat("Запиши 150 г творога на обед", { answer: "Предлагаю запись.", actions: [DIARY], user_id: "other" });
  assert.equal(body.status, "ok");
  assert.deepEqual(body.actions, [DIARY]);
  assert.match(prompt[0].content, /diary_add/);
  assert.match(prompt[1].content, /<today>\n2026-12-22\n<\/today>/);
});

test("an answer written like a dose gives way to a fixed sentence, the proposal stays", async () => {
  const action = { type: "diary_add", day: "today", meal: null, items: [{ food: "протеин", grams: 30 }] };
  const { body } = await chat("Запиши 30 г протеина после тренировки", { answer: "Запишу 30 г протеина после тренировки.", actions: [action] });
  assert.equal(body.status, "ok");
  assert.equal(body.answer, "Проверьте и подтвердите.");
  assert.deepEqual(body.actions, [action]);
});

test("advice on a proposal or a dose without one is refused whole", async () => {
  const hidden = await chat("Запиши обед", { answer: "Предлагаю.", actions: [{ type: "diary_add", items: [{ food: "пейте 5 г креатина в день" }] }] });
  assert.equal(hidden.body.status, "refused");
  assert.deepEqual(hidden.body.actions, []);
  const plain = await chat("Что такое креатин", { answer: "Принимайте 5 г в день.", actions: [] });
  assert.equal(plain.body.status, "refused");
});

test("a plan uses only the person's equipment; a finished workout may use any", async () => {
  const { body } = await chat("Составь план и запиши жим штанги 3 подхода по 10", {
    answer: "Предлагаю.",
    draft: { title: "План", exercises: [{ exercise_id: "bench-press", sets: 3, target: 10, rest_s: 90 }] },
    suggested_actions: ["save_draft"],
    actions: [{ type: "workout_log", day: "today", items: [{ exercise_id: "bench-press", sets: [{ count: 10, weight: null }] }] }]
  });
  assert.equal(body.draft, null);
  assert.deepEqual(body.suggested_actions, []);
  assert.equal(body.actions[0].items[0].exercise_id, "bench-press");
});

test("only the chat task carries actions", async () => {
  const { body } = await chat("Что такое креатин", { answer: "Вещество.", actions: [DIARY] }, { task: "explain_ingredient" });
  assert.deepEqual(body.actions, []);
});

// Seen with the real model: a limitation that named a block of the prompt got the whole draft refused.
test("a limitation that talks about the prompt is left out instead of refusing the answer", async () => {
  const extra = { task: "workout_draft", locale: "de" };
  const { body, prompt } = await chat("Stell mir ein Training zusammen", {
    answer: "Hier ist ein Entwurf.", limitations: ["Laut <context> ist keine Ausrüstung vorhanden.", "Ohne Geräte."]
  }, extra);
  assert.equal(body.status, "ok");
  assert.deepEqual(body.limitations, ["Ohne Geräte."]);
  assert.match(prompt[0].content, /never put tags/);
  const dosed = await chat("Stell mir ein Training zusammen", { answer: "Hier.", limitations: ["Nimm 5 g pro Tag, siehe <sources>."] }, extra);
  assert.equal(dosed.body.status, "refused");
  const linked = await chat("Stell mir ein Training zusammen", { answer: "Siehe https://example.test", limitations: [] }, extra);
  assert.equal(linked.body.status, "refused");
});

test("daily needs go to the site's calculator, never to the model's own numbers", async () => {
  const { parseActions, saidNumbers } = await load("actions");
  const said = saidNumbers(["Мне 30, рост 1,80 м и вес около 75 кг"]);
  assert.deepEqual(parseActions([{ type: "needs", height: 180, weight: 75, age: 30 }], said, units), [{ type: "needs", height: 180, weight: 75, age: 30 }]);
  assert.deepEqual(parseActions([{ type: "needs", height: 175, weight: 80, age: 16 }], said, units), [{ type: "needs", height: null, weight: null, age: null }]);
  const message = "если у меня рост 180 и вес около 75 кг. какая норма калорий мне необходима?";
  const { body, prompt } = await chat(message, {
    answer: "Вам нужно 2700 ккал в день.", limitations: ["Это около 2 г белка на кг в день."], actions: [{ type: "needs", height: 180, weight: 75, age: 30 }]
  });
  assert.equal(body.status, "ok");
  assert.match(body.answer, /калькулятор в дневнике/);
  assert.deepEqual(body.limitations, []);
  assert.deepEqual(body.actions, [{ type: "needs", height: 180, weight: 75, age: null }]);
  assert.match(prompt[0].content, /Never state or estimate such numbers/);
});
