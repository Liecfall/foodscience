(function (root) {
  "use strict";

  // Text from label photos, recognised in the browser. Tesseract and its language data are loaded
  // from this site on first use; the photos are not uploaded anywhere.
  const doc = root.document;
  const BASE = "assets/vendor/tesseract/";
  const LANGUAGES = ["deu", "rus", "eng"];

  const url = path => new URL(BASE + path, doc.baseURI).href;

  // Returns { done: Promise of the text, cancel() }. onProgress(null) while loading, 0…1 while reading.
  function read(files, language, onProgress) {
    let worker = null;
    let stopped = false;
    let fail = () => {};
    const broken = new Promise((_, reject) => { fail = reject; });

    async function run() {
      const camera = root.MeloraFitCamera;
      const pictures = [];
      for (const file of files) pictures.push(await camera.toCanvas(file, 2200));
      // Cancelled while the photos were being prepared: a progress call would undo the cleared status line.
      if (stopped) return;
      onProgress(null);
      if (!root.Tesseract) await root.MeloraFit.load(BASE + "tesseract-7.0.0.min.js");
      const made = await root.Tesseract.createWorker(LANGUAGES.includes(language) ? language : "deu", 1, {
        workerPath: url("worker-7.0.0.min.js"),
        corePath: url("core-7.0.0"),
        langPath: url("lang-4.0.0_best_int"),
        logger: message => { if (!stopped && message.status === "recognizing text") onProgress(message.progress); },
        errorHandler: error => fail(new Error(String(error)))
      });
      // Cancelled while the worker was still loading: close it, nobody waits for it.
      if (stopped) return made.terminate();
      worker = made;
      let text = "";
      for (const picture of pictures) text += (await worker.recognize(picture)).data.text + "\n";
      return text;
    }

    const done = Promise.race([run(), broken]).finally(() => {
      stopped = true;
      worker?.terminate();
      worker = null;
    });
    return {
      done,
      // A terminated worker never answers, so the waiting promise is ended here.
      cancel: () => fail(Object.assign(new Error("cancelled"), { name: "AbortError" }))
    };
  }

  root.MeloraFitOcr = { read };
})(globalThis);
