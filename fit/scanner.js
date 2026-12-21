(function (root) {
  "use strict";

  // Barcodes from a photo or the live camera. The browser's own detector is used where it reads EAN;
  // elsewhere ZXing (WebAssembly) is loaded from this site. Pictures never leave the device.
  const doc = root.document;
  const BASE = "assets/vendor/zxing/";
  const NATIVE = ["ean_13", "ean_8", "upc_a", "upc_e"];
  const ZXING = ["EAN13", "EAN8", "UPCA", "UPCE"];
  const MAX_BYTES = 15 * 1024 * 1024;
  let reader = null; // canvas => Promise of the raw code or null

  async function decoder() {
    if (reader) return reader;
    if (root.BarcodeDetector) {
      const formats = await root.BarcodeDetector.getSupportedFormats().catch(() => []);
      if (formats.includes("ean_13")) {
        const detector = new root.BarcodeDetector({ formats: NATIVE.filter(format => formats.includes(format)) });
        return (reader = async canvas => (await detector.detect(canvas))[0]?.rawValue || null);
      }
    }
    if (!root.ZXingWASM) await root.MeloraFit.load(BASE + "zxing-reader-3.1.9.js");
    const wasm = new URL(BASE + "zxing_reader-3.1.9.wasm", doc.baseURI).href;
    root.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (path, prefix) => path.endsWith(".wasm") ? wasm : prefix + path } });
    return (reader = async canvas => {
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      const [found] = await root.ZXingWASM.readBarcodes(pixels, { formats: ZXING, tryHarder: true, maxNumberOfSymbols: 1 });
      return found?.text || null;
    });
  }

  // A misread digit fails the check digit and is not passed on.
  const accept = code => code && root.MeloraFitGtin.parse(code).gtin || null;

  function draw(canvas, source, width, height, max) {
    const scale = Math.min(1, max / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.fillStyle = "#fff"; // Transparent pixels would otherwise read as black.
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // A fresh canvas holds pixels only: location, date and other metadata of the file stay behind.
  async function toCanvas(file, max) {
    if (!/^image\//.test(file.type) || file.size > MAX_BYTES) throw new Error("unusable file");
    const bitmap = await root.createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      return draw(doc.createElement("canvas"), bitmap, bitmap.width, bitmap.height, max);
    } finally {
      bitmap.close();
    }
  }

  async function readPhoto(file) {
    const canvas = await toCanvas(file, 1600);
    return accept(await (await decoder())(canvas));
  }

  // Watches the rear camera in `video` until the first readable code.
  // Returns stop(), safe at any moment, also before the camera has started.
  function watch(video, { onCode, onError, onStop }) {
    const canvas = doc.createElement("canvas");
    let stream = null;
    let timer = 0;
    let stopped = false;
    // Leaving the screen, the tab or the site switches the camera off.
    const leave = [[root, "popstate"], [root, "hashchange"], [root, "pagehide"], [doc, "visibilitychange"]];
    const gone = () => stopped || !video.isConnected || Boolean(video.closest("[hidden]"));
    function stop() {
      if (stopped) return;
      stopped = true;
      root.clearTimeout(timer);
      for (const [target, name] of leave) target.removeEventListener(name, stop);
      for (const track of stream?.getTracks() || []) track.stop();
      video.srcObject = null;
      onStop();
    }
    for (const [target, name] of leave) target.addEventListener(name, stop);
    function fail(error) {
      if (stopped) return;
      stop();
      onError(error);
    }
    async function tick(read) {
      // A redraw can remove the video without closing anything: the camera must not stay on.
      if (gone()) return stop();
      if (video.videoWidth) {
        const code = accept(await read(draw(canvas, video, video.videoWidth, video.videoHeight, 1280)));
        if (stopped) return;
        if (code) {
          stop();
          return onCode(code);
        }
      }
      timer = root.setTimeout(() => tick(read).catch(fail), 250);
    }
    (async () => {
      const read = await decoder();
      if (stopped) return;
      stream = await root.navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } } });
      if (gone()) {
        for (const track of stream.getTracks()) track.stop();
        return stop();
      }
      video.srcObject = stream;
      await video.play();
      await tick(read);
    })().catch(fail);
    return stop;
  }

  root.MeloraFitCamera = { watch, readPhoto, toCanvas };
})(globalThis);
