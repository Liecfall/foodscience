"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");

test("cancelling while the photos are still being prepared starts nothing afterwards", async () => {
  let release;
  globalThis.document = { baseURI: "http://melora.test/" };
  globalThis.MeloraFitCamera = { toCanvas: () => new Promise(resolve => { release = resolve; }) };
  globalThis.Tesseract = { createWorker: () => assert.fail("no worker after a cancel") };
  require("../fit/ocr.js");

  const progress = [];
  const job = globalThis.MeloraFitOcr.read([{}], "deu", part => progress.push(part));
  job.cancel();
  await assert.rejects(job.done, { name: "AbortError" });
  release({});
  await new Promise(resolve => setImmediate(resolve));
  // A progress call now would write "loading…" back into the status line the cancel had cleared.
  assert.deepEqual(progress, []);
});
