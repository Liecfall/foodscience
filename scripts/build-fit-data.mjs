// Copies the app's own exercise list and EU claim notes into the coach function, so the model is given
// nothing the app does not show. Run after changing fit/exercises-data.js or fit/supplements-data.js.
// `--check` only compares and fails when a copy is out of date.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const exercises = require("../fit/exercises-data.js");
const supplements = require("../fit/supplements-data.js");
const target = name => new URL("../supabase/functions/fit-coach/" + name, import.meta.url);

const files = {
  "exercises.json": exercises.ALL.map(({ id, group, equipment, unit, ru, de }) => ({
    id, group, equipment, unit, ru: { name: ru.name, hint: ru.hint }, de: { name: de.name, hint: de.hint }
  })),
  // Claims only: the conditions of use name amounts, and the coach must not pass amounts on.
  "knowledge.json": {
    source: supplements.SOURCE.url,
    entries: supplements.ALL.map(item => ({
      id: "sub:" + item.id, ru: item.ru, de: item.de, aliases: item.aliases,
      claims: { ru: item.claims.map(claim => claim.ru), de: item.claims.map(claim => claim.de) }
    }))
  }
};

const check = process.argv.includes("--check");
let stale = false;
for (const [name, data] of Object.entries(files)) {
  const text = JSON.stringify(data, null, 1) + "\n";
  if (!check) await writeFile(target(name), text);
  else if ((await readFile(target(name), "utf8").catch(() => "")).replace(/\r\n/g, "\n") !== text) {
    console.error(name + " is out of date: run node scripts/build-fit-data.mjs");
    stale = true;
  }
}
if (stale) process.exitCode = 1;
