(function (root) {
  "use strict";

  // Scanner (typed code, camera, photo, label text), product review and "my products".
  const gtinApi = root.MeloraFitGtin;
  const nutrition = root.MeloraFitNutrition;
  const off = root.MeloraFitOff;
  const bridge = root.MeloraFitDiary;
  const MEALS = ["breakfast", "lunch", "dinner", "snack"];
  // Loaded on first use: most visits never open the camera or read a label.
  const CAMERA = ["fit/scanner.js?v=2"];
  const OCR = [...CAMERA, "fit/label-parse.js?v=1", "fit/ocr.js?v=2"];
  const SOURCES = ["manual", "off", "ocr"];
  const MAX_PHOTOS = 4;
  const cap = text => text.charAt(0).toUpperCase() + text.slice(1);

  const show = value => value == null ? "" : String(value).replace(".", ",");
  const amountOf = value => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
  const textOf = (value, max) => typeof value === "string" ? value.slice(0, max) : "";

  // A stored card may come from another device or an older version: read only what is well formed.
  function fromRecord(record) {
    const values = {};
    for (const field of nutrition.FIELDS) values[field] = amountOf(record.values?.[field]);
    return {
      id: record.id, name: textOf(record.name, 80), brand: textOf(record.brand, 60), gtin: textOf(record.gtin, 14),
      basis: nutrition.BASES.includes(record.basis) ? record.basis : "100g",
      servingSize: amountOf(record.servingSize) || null, servingUnit: record.servingUnit === "ml" ? "ml" : "g",
      values, less: { ...record.less }, origin: { ...record.origin }, ingredients: textOf(record.ingredients, 2000),
      source: { type: SOURCES.includes(record.source?.type) ? record.source.type : "manual", fetchedAt: textOf(record.source?.fetchedAt, 30) }
    };
  }

  root.MeloraFitScreens = function (ui) {
    const { h, t, head, backLink, say, act, controller, lang, redraw, syncBox, toSupplement } = ui;
    const storage = root.localStorage;
    const client = off.createClient({ fetch: (...args) => root.fetch(...args), storage });
    let draft = null; // The card on the review screen. Kept in memory only, never in the address.
    let search = { scope: null, input: "", gtin: null, error: "", status: "" };
    let stopCamera = null;
    let labelJob = null;
    let labelLanguage = ""; // What is printed on the pack, not necessarily the language of the page.
    const loaded = new Map();

    const field = (label, control) => h("label", { class: "fit-label" }, h("span", null, label), control);
    const button = (label, onclick, quiet, extra) => h("button", { class: quiet ? "fit-btn fit-btn-quiet" : "fit-btn", type: "button", onclick, ...extra }, label);
    const link = (label, href) => h("a", { class: "fit-link", href }, label);
    const unitName = unit => t("unit_" + unit);
    const basisName = basis => t("basis" + cap(basis));
    const today = () => {
      const now = new Date();
      return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, "0")).join("-");
    };
    const mealNow = () => {
      const hour = new Date().getHours();
      return hour < 11 ? "breakfast" : hour < 15 ? "lunch" : hour < 18 ? "snack" : "dinner";
    };

    function openDraft(card, checked) {
      const fields = {};
      for (const name of nutrition.FIELDS) fields[name] = card.values[name] == null ? "" : (card.less?.[name] ? "<" : "") + show(card.values[name]);
      const servingSize = show(card.servingSize);
      draft = {
        scope: controller.scope(), id: card.id || null, name: card.name, brand: card.brand, gtin: card.gtin || "",
        basis: card.basis, servingSize, servingUnit: card.servingUnit, fields, origin: { ...card.origin },
        ingredients: card.ingredients || "", recognised: card.recognised || "", source: card.source, checked, added: false,
        amount: "", meal: mealNow(), day: today()
      };
      root.location.hash = "#fit/scan/review";
    }

    function manual(gtin) {
      openDraft({ name: "", brand: "", gtin: gtin || "", basis: "100g", servingSize: null, servingUnit: "g", values: {}, less: {}, origin: {}, source: { type: "manual", fetchedAt: "" } }, false);
    }

    const openSaved = record => openDraft(fromRecord(record), Boolean(record.confirmedAt));

    // ---- Search by code ----

    function askConsent() {
      return new Promise(done => {
        const dialog = h("dialog", { class: "fit-dialog", "aria-labelledby": "fitConsentHead" },
          h("h2", { id: "fitConsentHead" }, t("consentTitle")),
          h("p", null, t("consentText")),
          h("p", null, h("a", { class: "fit-link", href: lang() === "de" ? "datenschutz/" : "datenschutz/#ru", target: "_blank", rel: "noopener" }, t("consentMore"))),
          h("div", { class: "fit-actions" },
            button(t("consentYes"), () => dialog.close("yes")),
            button(t("consentNo"), () => dialog.close("no"), true)));
        // Back or another screen closes it: a modal left inside a hidden section would keep the whole page inert.
        const leave = () => dialog.close("no");
        const events = ["popstate", "hashchange"];
        for (const name of events) root.addEventListener(name, leave);
        dialog.addEventListener("close", () => {
          for (const name of events) root.removeEventListener(name, leave);
          dialog.remove();
          done(dialog.returnValue === "yes");
        });
        ui.page.append(dialog);
        dialog.showModal();
      });
    }

    async function askOff() {
      const asked = search;
      const scope = controller.scope();
      if (!off.consented(storage, scope)) {
        if (!await askConsent()) return;
        if (!off.consent(storage, scope)) return say(t("storageError"));
      }
      if (asked !== search) return;
      asked.status = "searching";
      drawResult();
      const result = await client.lookup(asked.gtin, { scope, language: lang() });
      if (asked !== search) return;
      asked.status = "";
      // The person has moved on or signed out: a late answer must not pull them back.
      if (scope !== controller.scope() || ui.page.hidden || !ui.page.querySelector("#fitScanForm")) return;
      if (result.status === "found") {
        const card = result.product;
        const origin = {};
        for (const name of nutrition.FIELDS) if (card.values[name] != null) origin[name] = "off";
        openDraft({ ...card, gtin: asked.gtin, less: {}, origin, source: { type: "off", fetchedAt: result.fetchedAt } }, false);
        return;
      }
      asked.status = result.status === "consent" ? "" : result.status;
      drawResult();
    }

    function resultBox() {
      if (!search.gtin) return [];
      const mine = controller.records("personal_product")?.find(record => record.gtin === search.gtin);
      if (mine) {
        return [h("p", null, t("foundMine") + " " + fromRecord(mine).name),
          h("div", { class: "fit-actions" }, button(t("open"), () => {
            if (mine.category === "supplement") root.location.hash = "#fit/supplements/" + mine.id;
            else openSaved(mine);
          }))];
      }
      const busy = search.status === "searching";
      return [
        h("p", null, search.status ? t("off" + cap(search.status)) : t("notMine")),
        h("div", { class: "fit-actions" },
          button(t("offFind"), askOff, false, { id: "fitOffFind", disabled: busy }),
          button(t("manualAdd"), () => manual(search.gtin), true, { id: "fitManual" }))
      ];
    }

    function drawResult() {
      const box = ui.page.querySelector("#fitScanResult");
      if (!box) return;
      const held = box.contains(box.ownerDocument.activeElement);
      box.replaceChildren(...resultBox());
      if (held) box.querySelector("button:not(:disabled)")?.focus();
    }

    function scan() {
      halt(); // A redraw builds new controls; the old camera and recognition end here.
      if (search.scope !== controller.scope()) search = { scope: controller.scope(), input: "", gtin: null, error: "", status: "" };
      const error = h("p", { class: "fit-error", role: "alert", id: "fitCodeError" }, search.error && t(search.error));
      const input = h("input", { class: "fit-input", id: "fitCode", name: "code", inputmode: "numeric", autocomplete: "off", maxlength: "20", value: search.input, "aria-describedby": "fitCodeError" });
      const form = h("form", { class: "fit-card", id: "fitScanForm", novalidate: true },
        field(t("codeLabel"), input),
        error,
        h("div", { class: "fit-actions" }, h("button", { class: "fit-btn", type: "submit" }, t("codeFind"))),
        h("div", { id: "fitScanResult", class: "fit-result", "aria-live": "polite" }, resultBox()));
      input.addEventListener("input", () => { search.input = input.value; });
      form.addEventListener("submit", event => {
        event.preventDefault();
        const parsed = gtinApi.parse(input.value);
        search = { scope: controller.scope(), input: input.value, gtin: parsed.gtin || null, error: parsed.error ? "code" + cap(parsed.error) : "", status: "" };
        error.textContent = search.error && t(search.error);
        input.setAttribute("aria-invalid", String(Boolean(parsed.error)));
        drawResult();
      });
      return [
        head(t("areaScan"), t("scanIntro"), false),
        form,
        codeTools(input, error),
        labelCard(),
        h("p", { class: "fit-links" }, link(t("productsTitle"), "#fit/products")),
        h("div", { class: "fit-actions" }, button(t("manualNoCode"), () => manual(""), true, { id: "fitManualNoCode" })),
        backLink()
      ];
    }

    // ---- Camera and photos ----

    const need = files => files.reduce((chain, src) => chain.then(() => {
      if (!loaded.has(src)) loaded.set(src, root.MeloraFit.load(src).catch(error => { loaded.delete(src); throw error; }));
      return loaded.get(src);
    }), Promise.resolve());

    function halt() {
      stopCamera?.();
      stopCamera = null;
      labelJob?.cancel();
      labelJob = null;
    }

    // A file input that looks like a button: it lies over it, so it is what gets tapped and focused.
    function filePicker(label, attrs, onFiles) {
      const input = h("input", { type: "file", accept: "image/*", ...attrs });
      input.addEventListener("change", () => {
        const files = [...input.files];
        input.value = ""; // The same photo can be chosen again.
        if (files.length) onFiles(files);
      });
      return h("label", { class: "fit-btn fit-btn-quiet fit-file" }, label, input);
    }

    function codeTools(input, error) {
      const note = h("p", { class: "fit-note", role: "status", id: "fitPhotoNote" });
      // The message can land under the bottom navigation of a phone: bring it into view.
      const warn = () => { note.textContent = t("cameraError"); note.scrollIntoView?.({ block: "nearest" }); };
      const video = h("video", { class: "fit-video", playsinline: true, muted: true, "aria-label": t("cameraView") });
      video.muted = true;
      // Live video needs a secure page (https); a photo works everywhere.
      const live = Boolean(root.isSecureContext && root.navigator.mediaDevices?.getUserMedia);
      let busy = false;
      const found = code => {
        search = { scope: controller.scope(), input: code, gtin: code, error: "", status: "" };
        input.value = code;
        input.setAttribute("aria-invalid", "false");
        error.textContent = "";
        note.textContent = t("codeRead") + " " + code;
        drawResult();
      };
      const start = live ? button(t("cameraStart"), async () => {
        if (stopCamera || busy) return;
        busy = true;
        note.textContent = "";
        try {
          await need(CAMERA);
          if (!view.isConnected) return;
          view.hidden = false;
          start.hidden = true;
          stopCamera = root.MeloraFitCamera.watch(video, {
            onCode: found,
            onError: warn,
            onStop: () => {
              stopCamera = null;
              view.hidden = true;
              start.hidden = false;
            }
          });
          view.querySelector("button").focus({ preventScroll: true });
        } catch {
          warn();
        } finally {
          busy = false;
        }
      }, false, { id: "fitCamera" }) : null;
      const view = h("div", { class: "fit-camera", hidden: true }, video,
        h("p", { class: "fit-hint" }, t("cameraAim")),
        button(t("cameraStop"), () => { stopCamera?.(); start?.focus(); }, true, { id: "fitCameraStop" }));
      const photo = filePicker(t("barcodePhoto"), { capture: "environment", id: "fitCodePhoto" }, async ([file]) => {
        stopCamera?.();
        note.textContent = t("photoReading");
        try {
          await need(CAMERA);
          const code = await root.MeloraFitCamera.readPhoto(file);
          if (!note.isConnected) return;
          if (code) found(code);
          else note.textContent = t("photoNoCode");
        } catch {
          if (note.isConnected) note.textContent = t("photoError");
        }
      });
      return h("section", { class: "fit-card", "aria-labelledby": "fitCodeToolsHead" },
        h("h2", { id: "fitCodeToolsHead" }, t("codeToolsTitle")),
        h("p", null, t(live ? "codeToolsText" : "codeToolsPhotoOnly")),
        view,
        h("div", { class: "fit-actions" }, start, photo),
        note);
    }

    function labelCard() {
      const note = h("p", { class: "fit-note", role: "status", id: "fitLabelNote" });
      const progress = h("progress", { class: "fit-progress", max: "1", hidden: true, "aria-label": t("ocrReading") });
      const select = h("select", { class: "fit-input", id: "fitLabelLanguage" },
        ["deu", "rus", "eng"].map(key =>
          h("option", { value: key, selected: key === (labelLanguage || (lang() === "de" ? "deu" : "rus")) }, t("labelIn" + cap(key)))));
      select.addEventListener("change", () => { labelLanguage = select.value; });
      const cancel = button(t("ocrCancel"), () => labelJob?.cancel(), true, { id: "fitLabelCancel", hidden: true });
      const picker = filePicker(t("labelChoose"), { multiple: true, id: "fitLabelPhotos" }, files => recognise(files));

      async function recognise(files) {
        if (labelJob) return;
        if (files.length > MAX_PHOTOS) { note.textContent = t("labelTooMany"); return; }
        stopCamera?.();
        const scope = controller.scope();
        const gtin = search.gtin || "";
        // Holds the place while the files load, so that a second choice starts nothing.
        let cancelled = false;
        let mine = labelJob = { cancel: () => { cancelled = true; } };
        note.textContent = t("ocrLoading");
        cancel.hidden = false;
        progress.hidden = false;
        progress.removeAttribute("value");
        try {
          await need(OCR);
          if (cancelled || !note.isConnected) throw Object.assign(new Error("cancelled"), { name: "AbortError" });
          const job = mine = labelJob = root.MeloraFitOcr.read(files, select.value, part => {
            note.textContent = t(part == null ? "ocrLoading" : "ocrReading");
            if (part == null) progress.removeAttribute("value");
            else progress.value = part;
          });
          const leave = () => job.cancel();
          const events = ["popstate", "hashchange"];
          for (const name of events) root.addEventListener(name, leave);
          let text;
          try {
            text = await job.done;
          } finally {
            for (const name of events) root.removeEventListener(name, leave);
          }
          // The person has moved on or signed out: a late result must not pull them back.
          if (!note.isConnected || ui.page.hidden || scope !== controller.scope()) return;
          const card = root.MeloraFitLabel.parse(text);
          if (!card.count && !card.ingredients) { note.textContent = t("ocrNothing"); return; }
          const origin = {};
          for (const name of nutrition.FIELDS) if (card.values[name] != null) origin[name] = "ocr";
          note.textContent = "";
          openDraft({ ...card, name: "", brand: "", gtin, origin, recognised: text.trim().slice(0, 4000), source: { type: "ocr", fetchedAt: "" } }, false);
        } catch (failure) {
          if (note.isConnected) note.textContent = failure.name === "AbortError" ? "" : t("ocrError");
        } finally {
          if (labelJob === mine) labelJob = null;
          cancel.hidden = true;
          progress.hidden = true;
        }
      }

      return h("section", { class: "fit-card", id: "fitLabel", "aria-labelledby": "fitLabelHead" },
        h("h2", { id: "fitLabelHead" }, t("labelTitle")),
        h("p", null, t("labelText")),
        field(t("labelLanguage"), select),
        h("div", { class: "fit-actions" }, picker, cancel),
        progress,
        note,
        h("p", { class: "fit-hint" }, t("labelSize")));
    }

    // ---- Review ----

    function cardFrom(source) {
      const values = {}, less = {}, bad = [];
      for (const name of nutrition.FIELDS) {
        const parsed = nutrition.parseNumber(source.fields[name]);
        if (parsed.error) bad.push(name);
        else {
          values[name] = parsed.value;
          if (parsed.less) less[name] = true;
        }
      }
      const serving = nutrition.parseNumber(source.servingSize);
      const derived = nutrition.derive(values);
      const card = {
        id: source.id, name: source.name.trim(), brand: source.brand.trim(), gtin: source.gtin, basis: source.basis,
        servingSize: serving.error ? -1 : serving.value, servingUnit: source.servingUnit, values: derived.values, less
      };
      const issues = [
        ...bad.map(name => ({ field: name, level: "error", code: "number" })),
        ...nutrition.check(card),
        ...derived.calculated.map(name => ({ field: name, level: "warning", code: "calculated" }))
      ];
      return { card, issues, calculated: derived.calculated };
    }

    // Data from outside always needs the comparison with the pack; typed data only when something looks odd.
    const needsCheck = issues => draft.source.type !== "manual" || issues.some(issue => issue.level === "warning");

    function review() {
      if (!draft || draft.scope !== controller.scope()) {
        draft = null;
        return [head(t("reviewTitle"), t("reviewNone"), false), h("p", null, link(t("scanMore"), "#fit/scan")), backLink()];
      }
      const current = draft;
      const inputs = {};
      const issueList = h("ul", { class: "fit-issues", id: "fitIssues" });
      const checkbox = h("input", { type: "checkbox", id: "fitChecked", checked: current.checked });
      const checkRow = h("label", { class: "fit-choice" }, checkbox, h("span", null, t("checkedLabel")));
      const formNote = h("p", { class: "fit-note", role: "status", id: "fitFormNote" });
      const diaryNote = h("p", { class: "fit-note", role: "status", id: "fitDiaryNote" });
      const unitText = h("span", { id: "fitAmountUnit" });
      const addButton = button(t("toDiary"), addToDiary, false, { id: "fitToDiary" });
      const openDiary = button(t("diaryOpen"), () => root.MeloralabNavigation.openDiary({ day: current.day }), true, { id: "fitOpenDiary", hidden: !current.added });

      const describeIssue = issue => (nutrition.FIELDS.includes(issue.field) ? t("n_" + issue.field) + ": " : "") + t("err_" + issue.code);

      // Shows what is wrong right now and whether the comparison with the pack is asked for.
      function refresh(state = cardFrom(current)) {
        issueList.replaceChildren(...state.issues.map(issue => h("li", { class: issue.level === "error" ? "fit-issue-error" : "fit-issue-warning" }, describeIssue(issue))));
        for (const [name, input] of Object.entries(inputs)) {
          input.setAttribute("aria-invalid", String(state.issues.some(issue => issue.level === "error" && issue.field === name)));
        }
        checkRow.hidden = !needsCheck(state.issues);
        const unit = bridge.unitOf(state.card);
        // "30" typed as grams must not turn into 30 servings.
        if (current.unit && current.unit !== unit) current.amount = inputs.amount.value = "";
        current.unit = unit;
        unitText.textContent = unitName(unit);
        inputs.amount.setAttribute("aria-invalid", "false");
        addButton.disabled = current.added;
        openDiary.hidden = !current.added;
        return state;
      }

      // Any change of the card withdraws the confirmation and allows a new diary entry.
      function changed(clearsCheck) {
        if (clearsCheck) {
          current.checked = false;
          checkbox.checked = false;
        }
        current.added = false;
        formNote.textContent = "";
        diaryNote.textContent = "";
        refresh();
      }

      function bind(name, node, read, clearsCheck) {
        inputs[name] = node;
        node.addEventListener("input", () => { read(node.value); changed(clearsCheck); });
        return node;
      }

      const text = (name, value, attrs, read, clearsCheck = true) =>
        bind(name, h("input", { class: "fit-input", name, value, autocomplete: "off", ...attrs }), read, clearsCheck);
      const select = (name, options, value, read, clearsCheck = true) =>
        bind(name, h("select", { class: "fit-input", name }, options.map(([key, label]) => h("option", { value: key, selected: key === value }, label))), read, clearsCheck);

      function valid() {
        const state = refresh();
        if (state.issues.some(issue => issue.level === "error")) {
          formNote.textContent = t("fixErrors");
          (Object.entries(inputs).find(([name]) => inputs[name].getAttribute("aria-invalid") === "true")?.[1] || inputs.name).focus();
          return null;
        }
        if (needsCheck(state.issues) && !current.checked) {
          formNote.textContent = t("checkedNeeded");
          checkbox.focus();
          return null;
        }
        return state;
      }

      function save(event) {
        event.preventDefault();
        const state = valid();
        if (!state) return;
        const origin = { ...current.origin };
        for (const name of state.calculated) origin[name] = "calculated";
        const card = state.card;
        const record = {
          id: current.id || root.MeloraFitStore.newId(), kind: "personal_product", name: card.name, brand: card.brand, gtin: card.gtin, basis: card.basis,
          servingSize: card.servingSize, servingUnit: card.servingUnit, values: card.values, less: card.less, origin,
          ingredients: current.ingredients, source: current.source, confirmedAt: new Date().toISOString()
        };
        if (!act(() => controller.saveRecord(record))) {
          formNote.textContent = t("storageError");
          return;
        }
        current.id = record.id;
        current.checked = true;
        formNote.textContent = t("productSaved");
      }

      function addToDiary() {
        if (current.added) return;
        diaryNote.textContent = "";
        const state = valid();
        if (!state) return;
        const card = state.card;
        if (!(card.values.kcal > 0)) {
          diaryNote.textContent = t("needKcal");
          inputs.kcal.focus();
          return;
        }
        const typed = nutrition.parseNumber(current.amount);
        if (typed.error || typed.less || !(typed.value > 0 && typed.value <= 5000)) {
          diaryNote.textContent = t("amountError");
          inputs.amount.setAttribute("aria-invalid", "true");
          inputs.amount.focus();
          return;
        }
        const fields = bridge.entryFields(card, typed.value, {
          day: current.day, meal: current.meal, amountText: show(typed.value) + " " + unitName(bridge.unitOf(card))
        });
        // The diary checks and stores the entry itself; a second click finds the button disabled.
        current.added = true;
        if (!root.MeloralabDiary?.add(fields)) {
          current.added = false;
          diaryNote.textContent = t("diaryError");
          return;
        }
        refresh(state);
        diaryNote.textContent = t("diaryAdded");
      }

      for (const node of [formNote, diaryNote]) node.textContent = "";
      checkbox.addEventListener("change", () => { current.checked = checkbox.checked; formNote.textContent = ""; });

      const date = current.source.fetchedAt ? new Date(current.source.fetchedAt).toLocaleDateString(lang() === "de" ? "de-DE" : "ru-RU") : "";
      const sourceLine = current.source.type === "off"
        ? h("div", null, h("p", { class: "fit-hint" }, t("sourceOff") + (date ? " · " + t("sourceOffDate") + " " + date : "")),
          current.gtin ? h("a", { class: "fit-link", href: off.page(current.gtin), target: "_blank", rel: "noopener noreferrer" }, t("sourceOpen")) : null)
        : h("p", { class: "fit-hint" }, t(current.source.type === "ocr" ? "sourceOcr" : "sourceManual"));
      // What could not be read stays empty; the question mark says "unknown", not zero.
      const unread = current.source.type === "ocr" ? "?" : false;

      const form = h("form", { class: "fit-card fit-form", id: "fitReviewForm", novalidate: true },
        sourceLine,
        current.gtin ? h("p", { class: "fit-hint" }, t("barcode") + ": " + current.gtin) : null,
        h("div", { class: "fit-grid" },
          field(t("nameLabel"), text("name", current.name, { maxlength: "80" }, value => { current.name = value; }, false)),
          field(t("brandLabel"), text("brand", current.brand, { maxlength: "60" }, value => { current.brand = value; }, false)),
          field(t("basisLabel"), select("basis", nutrition.BASES.map(key => [key, basisName(key)]), current.basis, value => { current.basis = value; })),
          field(t("servingLabel"), text("servingSize", current.servingSize, { inputmode: "decimal" }, value => { current.servingSize = value; })),
          field(t("servingUnitLabel"), select("servingUnit", [["g", t("unit_g")], ["ml", t("unit_ml")]], current.servingUnit, value => { current.servingUnit = value; }))),
        h("fieldset", { class: "fit-field" }, h("legend", null, t("valuesLabel")),
          h("div", { class: "fit-grid" }, nutrition.FIELDS.map(name =>
            field(t("n_" + name), text(name, current.fields[name], { inputmode: "decimal", placeholder: unread }, value => {
              current.fields[name] = value;
              current.origin[name] = "user";
            }))))),
        current.ingredients ? h("details", { class: "fit-details" },
          h("summary", null, t(current.source.type === "off" ? "ingredientsTitle" : "ingredientsPlain")),
          h("p", null, current.ingredients),
          h("p", { class: "fit-hint" }, t(current.source.type === "off" ? "ingredientsNote" : "ingredientsPlainNote"))) : null,
        current.recognised ? h("details", { class: "fit-details" },
          h("summary", null, t("recognisedTitle")),
          h("p", { class: "fit-recognised" }, current.recognised)) : null,
        issueList,
        checkRow,
        h("div", { class: "fit-actions" }, h("button", { class: "fit-btn", type: "submit" }, t("productSave")),
          // A card already saved as food stays food.
          current.id ? null : button(t("supFromScan"), () => toSupplement(current), true, { id: "fitAsSupplement" })),
        formNote);
      form.addEventListener("submit", save);

      const amount = text("amount", current.amount, { inputmode: "decimal", "aria-describedby": "fitAmountUnit" }, value => { current.amount = value; }, false);
      const diary = h("section", { class: "fit-card", "aria-labelledby": "fitToDiaryHead" },
        h("h2", { id: "fitToDiaryHead" }, t("toDiaryTitle")),
        h("div", { class: "fit-grid" },
          h("div", { class: "fit-amount" }, field(t("amountLabel"), amount), unitText),
          field(t("mealLabel"), select("meal", MEALS.map(key => [key, t("meal" + cap(key))]), current.meal, value => { current.meal = value; }, false)),
          field(t("dateLabel"), text("day", current.day, { type: "date" }, value => { current.day = value; }, false))),
        h("div", { class: "fit-actions" }, addButton, openDiary),
        diaryNote);

      refresh();
      return [
        head(t("reviewTitle"), t("reviewIntro"), false),
        syncBox(),
        form,
        diary,
        h("p", { class: "fit-links" }, link(t("scanMore"), "#fit/scan"), link(t("productsTitle"), "#fit/products")),
        backLink()
      ];
    }

    // ---- My products ----

    const kcalLine = card => card.values.kcal == null ? basisName(card.basis) : show(card.values.kcal) + " " + t("unit_kcal") + " · " + basisName(card.basis);

    // Used by the conflict card too, where two versions of one product are compared.
    function describe(record) {
      const card = fromRecord(record);
      return h("p", null, [card.name, card.brand, kcalLine(card)].filter(Boolean).join(" · "));
    }

    function productItem(record) {
      const card = fromRecord(record);
      return h("li", { class: "fit-card" },
        h("h2", null, card.name),
        h("p", null, [card.brand, kcalLine(card)].filter(Boolean).join(" · ")),
        h("div", { class: "fit-actions" },
          button(t("open"), () => openSaved(record), false, { "aria-label": t("open") + ": " + card.name }),
          button(t("productDelete"), () => {
            if (!root.confirm(t("productDeleteConfirm"))) return;
            if (!act(() => controller.removeRecord("personal_product", record.id))) return say(t("storageError"));
            if (draft?.id === record.id) draft = null;
            redraw();
            say(t("productDeleted"));
          }, true, { "aria-label": t("productDelete") + ": " + card.name })));
    }

    function products() {
      const list = controller.records("personal_product")?.filter(record => record.category !== "supplement");
      const sorted = list?.slice().sort((a, b) => textOf(a.name, 80).localeCompare(textOf(b.name, 80), lang()));
      return [
        head(t("productsTitle"), t("productsIntro"), false),
        syncBox(),
        !sorted ? h("p", { class: "fit-card" }, t("productsDamaged"))
          : sorted.length ? h("ul", { class: "fit-list" }, sorted.map(productItem))
            : h("p", { class: "fit-card" }, t("productsEmpty")),
        h("p", { class: "fit-links" }, link(t("scanMore"), "#fit/scan")),
        h("div", { class: "fit-actions" }, button(t("manualNoCode"), () => manual(""), true)),
        backLink()
      ];
    }

    return {
      scan, review, products, describe,
      cardOf: fromRecord,
      // A card the assistant drafted from the person's words; they check and save it on the usual screen.
      prefill({ name, brand = "", basis = "100g", values = {} }) {
        openDraft({ name, brand, gtin: "", basis, servingSize: null, servingUnit: "g", values, less: {}, origin: {}, source: { type: "manual", fetchedAt: "" } }, false);
      },
      // After "delete my Fit data" nothing typed or looked up may stay.
      reset() {
        halt();
        draft = null;
        search = { scope: null, input: "", gtin: null, error: "", status: "" };
      }
    };
  };
})(globalThis);
