#!/usr/bin/env node
/* Merge BLS extract into food-nutrients.js (BLS overrides USDA for the same product id). */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, "food-nutrients.js"), "utf8"), context);
const nutrients = context.window.MELORA_NUTRIENTS;
const bls = JSON.parse(fs.readFileSync(path.join(root, "data/bls-extract.json"), "utf8"));

let merged = 0;
for (const [id, entry] of Object.entries(bls)) {
  nutrients[id] = entry;
  merged++;
}

const header = `/* Generated data. Do not edit by hand.
   Sources: USDA FoodData Central (SR Legacy, public domain CC0) and
   Bundeslebensmittelschlüssel BLS 4.0 (Max Rubner-Institut, CC BY 4.0,
   DOI 10.25826/Data20251217-134202-0). Values per 100 g; missing nutrients omitted. */\n`;
fs.writeFileSync(path.join(root, "food-nutrients.js"), header + "window.MELORA_NUTRIENTS = " + JSON.stringify(nutrients, null, 2) + ";\n", "utf8");
console.log(JSON.stringify({ total: Object.keys(nutrients).length, bls: merged }, null, 1));

// Preserve the explicitly attributed catalog expansion after regenerating BLS/USDA.
await import("./expand-catalog.mjs");
