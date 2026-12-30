/* MELORA Science: interactive diagrams (#science/interactive[/id]).
   SVG drawn from a fixed set of shapes per demo, so a change of settings can move them.
   Nothing runs while idle: one short tween per change, a timer only while "play" is on. */
(function () {
  "use strict";
  var DATA = window.MeloraDemoData;
  if (!DATA) return;
  var SVG = "http://www.w3.org/2000/svg";
  var STEP_MS = 1800;
  var TWEEN_MS = 450;
  var states = {};
  var timer = 0;
  var observer = null;

  function lang() { return (document.documentElement.lang || "ru").slice(0, 2) === "de" ? "de" : "ru"; }
  function tr(ru, de) { return lang() === "de" ? de : ru; }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function byId(id) { return DATA.demos.find(function (demo) { return demo.id === id; }); }
  function initialState(demo) {
    var state = { step: 0 };
    demo.controls.forEach(function (control) { state[control.id] = control.initial; });
    return state;
  }
  function stateOf(demo) { return states[demo.id] || (states[demo.id] = initialState(demo)); }

  /* ---- shapes ----------------------------------------------------------------------------- */
  function shape(kind, cls, numbers, extra) { return { k: kind, c: cls, n: numbers, x: extra }; }
  function points(list) { return list.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  function corners(kind, x, y, r) {
    if (kind === "dia") return points([[x, y - r], [x + r, y], [x, y + r], [x - r, y]]);
    if (kind === "tri") return points([[x, y - r], [x + r, y + r * 0.8], [x - r, y + r * 0.8]]);
    var list = [];
    for (var i = 0; i < 6; i++) list.push([x + r * Math.cos(Math.PI / 3 * i), y + r * Math.sin(Math.PI / 3 * i)]);
    return points(list);
  }
  var TAG = { rect: "rect", circle: "circle", line: "line", hex: "polygon", dia: "polygon", tri: "polygon", oval: "ellipse", path: "path", tint: "path", poly: "polyline" };
  function create(item) {
    var node = document.createElementNS(SVG, TAG[item.k]);
    node.setAttribute("class", item.c);
    if (item.k === "path" || item.k === "tint") node.setAttribute("d", item.x);
    if (item.k === "rect" && item.x) node.setAttribute("rx", item.x);
    return { el: node, kind: item.k, now: null };
  }
  function attr(el, values) { Object.keys(values).forEach(function (key) { el.setAttribute(key, values[key]); }); }
  function apply(node, n) {
    var el = node.el;
    node.now = n;
    switch (node.kind) {
      case "rect": attr(el, { x: n[0], y: n[1], width: Math.max(0, n[2]), height: Math.max(0, n[3]), opacity: n[4] }); break;
      case "circle": attr(el, { cx: n[0], cy: n[1], r: Math.max(0, n[2]), opacity: n[3] }); break;
      case "line": attr(el, { x1: n[0], y1: n[1], x2: n[2], y2: n[3], opacity: n[4] }); break;
      case "hex": case "dia": case "tri": attr(el, { points: corners(node.kind, n[0], n[1], n[2]), opacity: n[3] }); break;
      case "oval": attr(el, { cx: n[0], cy: n[1], rx: n[2], ry: n[3], transform: "rotate(" + n[4] + " " + n[0] + " " + n[1] + ")", opacity: n[5] }); break;
      case "path": attr(el, { opacity: n[0] }); break;
      case "tint": el.style.fill = "rgb(" + Math.round(n[0]) + "," + Math.round(n[1]) + "," + Math.round(n[2]) + ")"; break;
      case "poly": {
        var list = [];
        for (var i = 0; i < n.length; i += 2) list.push([n[i], n[i + 1]]);
        attr(el, { points: points(list) });
      }
    }
  }
  function paint(svg, shapes) {
    if (!svg._nodes) {
      svg._nodes = shapes.map(create);
      svg._nodes.forEach(function (node) { svg.appendChild(node.el); });
    }
    var nodes = svg._nodes;
    var from = nodes.map(function (node) { return node.now; });
    cancelAnimationFrame(svg._frame);
    if (!from[0] || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(function (node, i) { apply(node, shapes[i].n); });
      return;
    }
    var start = null;
    svg._frame = requestAnimationFrame(function frame(time) {
      if (start === null) start = time;
      var k = Math.min(1, Math.max(0, (time - start) / TWEEN_MS));
      var eased = k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2;
      nodes.forEach(function (node, i) {
        apply(node, from[i].map(function (value, j) { return value + (shapes[i].n[j] - value) * eased; }));
      });
      if (k < 1) svg._frame = requestAnimationFrame(frame);
    });
  }

  /* ---- scenes (viewBox 360 x 240); every state returns the same shapes in the same order ---- */
  var BEAKER = "M60 30V206Q60 222 76 222H284Q300 222 300 206V30";
  function wobble(i, size) { return Math.sin(i * 12.9898) * size; }
  function grid(count, columns, x0, y0, dx, dy, jitter) {
    var list = [];
    for (var i = 0; i < count; i++) list.push([x0 + (i % columns) * dx + wobble(i, jitter), y0 + Math.floor(i / columns) * dy + wobble(i + 7, jitter)]);
    return list;
  }

  var DROPS = {
    small: { r: 11, at: grid(24, 6, 90, 86, 36, 36, 4) },
    smallMerging: { r: 17, at: grid(9, 3, 108, 94, 70, 44, 8) },
    smallCreamed: { r: 11, at: grid(24, 8, 82, 76, 28, 28, 1.5) },
    large: { r: 20, at: [[100, 100], [163, 92], [232, 108], [268, 170], [106, 178], [172, 158], [222, 192]] },
    largeMerging: { r: 30, at: [[112, 104], [186, 124], [258, 102]] },
    largeCreamed: { r: 20, at: [[92, 84], [148, 84], [204, 84], [260, 84], [120, 124], [176, 124], [232, 124]] }
  };
  function emulsionScene(s) {
    var coated = s.emulsifier === "yes";
    var layer = s.mix === "none" || (!coated && s.step === 2);
    var size = s.mix === "weak" ? "large" : "small";
    var set = DROPS[size + (s.step === 0 ? "" : coated ? (s.step === 2 ? "Creamed" : "") : "Merging")];
    var lift = coated && s.step === 1 ? 6 : 0;
    var oil = layer ? 40 : 0;
    var shapes = [
      shape("rect", "demo-water", [62, 60 + oil, 236, 160 - oil, 1], 12),
      shape("rect", "demo-oil", [62, 60, 236, oil, layer ? 1 : 0])
    ];
    var rings = [];
    for (var i = 0; i < 24; i++) {
      var shown = !layer && i < set.at.length;
      var at = layer ? [90 + (i % 6) * 36, 74] : set.at[i % set.at.length];
      var r = shown ? set.r : 4;
      shapes.push(shape("circle", "demo-oil", [at[0], at[1] - lift, r, shown ? 1 : 0]));
      rings.push(shape("circle", "demo-ring", [at[0], at[1] - lift, r + 2.5, shown && coated ? 1 : 0]));
    }
    return shapes.concat(rings, shape("path", "demo-glass", [1], BEAKER));
  }

  var TINTS = [[238, 222, 190], [232, 196, 132], [208, 152, 84], [166, 104, 50], [118, 68, 34]];
  var PIECE = "M80 180Q68 112 130 92Q182 68 242 92Q304 114 282 180Z";
  function maillardScene(s) {
    var level = byId("maillard").level(s);
    var heat = { low: 1, medium: 3, high: 5 }[s.heat];
    var shapes = [
      shape("rect", "demo-pan", [44, 180, 272, 14, 1], 7),
      shape("tint", "demo-food", TINTS[level], PIECE)
    ];
    grid(16, 6, 108, 112, 29, 24, 7).forEach(function (at, i) {
      shapes.push(shape("circle", "demo-pigment", [at[0], at[1], 4, i < level * 4 ? 1 : 0]));
    });
    [[112, 92], [146, 80], [182, 76], [218, 80], [252, 93], [166, 90]].forEach(function (at) {
      shapes.push(shape("circle", "demo-drop", [at[0], at[1], 6, s.surface === "wet" ? 1 : 0]));
    });
    [[118, 104, 138, 122], [164, 88, 158, 112], [204, 96, 224, 110], [244, 118, 232, 140]].forEach(function (p) {
      shapes.push(shape("line", "demo-crack", [p[0], p[1], p[2], p[3], s.surface === "dry" ? 1 : 0]));
    });
    for (var i = 0; i < 5; i++) {
      var x = 108 + i * 36;
      shapes.push(shape("line", "demo-heat", [x, 222, x + 8, 204, i >= (5 - heat) / 2 && i < (5 + heat) / 2 ? 1 : 0]));
    }
    for (var m = 0; m < 4; m++) shapes.push(shape("rect", "demo-meter", [116 + m * 33, 30, 28, 12, m < level ? 1 : 0.18], 3));
    return shapes;
  }

  /* Beads keep the same spacing in every state, so the chain visibly keeps its length. */
  var SPACING = 17.5;
  function walk(start, count, step, at) {
    var list = [start], last = start;
    for (var t = step; list.length < count; t += step) {
      var p = at(t);
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= SPACING) { last = p; list.push(p); }
    }
    return list;
  }
  function coil(t) {
    var r = 8 + 23 * t / (2 * Math.PI) + 2.5 * Math.sin(3 * t);
    return [180 + 1.12 * r * Math.cos(t), 120 + r * Math.sin(t)];
  }
  function wave(start, count, amplitude, period) {
    return walk(start, count, 0.5, function (d) { return [start[0] - d, start[1] + amplitude * Math.sin(d / period)]; });
  }
  var FOLDED = walk(coil(0), 30, 0.01, coil);
  var UNFOLDED = wave([330, 122], 30, 36, 15);
  /* The inner half stays coiled; the rest comes loose from the leftmost bead. */
  var PARTIAL = FOLDED.slice(0, 15).map(function (p) { return [p[0] + 58, p[1]]; });
  PARTIAL = PARTIAL.concat(wave(PARTIAL[14], 16, -30, 14).slice(1));
  var BONDS = [[0, 6], [2, 12], [4, 17], [7, 22], [9, 27], [11, 29]];
  function denaturationScene(s) {
    var level = byId("denaturation").level(s);
    var chain = [FOLDED, PARTIAL, UNFOLDED][level];
    var shapes = [shape("poly", "demo-chain", [].concat.apply([], chain))];
    BONDS.forEach(function (pair) {
      var a = chain[pair[0]], b = chain[pair[1]];
      var holds = level === 0 || (level === 1 && pair[1] < 15);
      shapes.push(shape("line", "demo-bond", [a[0], a[1], b[0], b[1], holds ? 1 : 0]));
    });
    chain.forEach(function (p) { shapes.push(shape("circle", "demo-residue", [p[0], p[1], 6, 1])); });
    for (var i = 0; i < 6; i++) {
      var x = 80 + i * 40;
      shapes.push(shape("line", "demo-heat", [x, 232, x + 8, 212, s.agent === "heat" && i < s.step * 3 ? 1 : 0]));
    }
    grid(10, 5, 40, 30, 70, 184, 12).forEach(function (at, i) {
      shapes.push(shape("dia", "demo-acid", [at[0], at[1], 7, s.agent === "acid" && i % 5 < [0, 3, 5][s.step] ? 1 : 0]));
    });
    return shapes;
  }

  var SUGAR = grid(14, 5, 92, 110, 44, 40, 10);
  var YEAST = [[108, 196], [160, 150], [214, 190], [258, 130], [130, 122]];
  var RODS = [[100, 190, -20], [150, 130, 35], [196, 196, 10], [250, 150, -40], [120, 150, 60], [222, 104, 20], [176, 172, -65], [270, 200, 25]];
  var GAS = grid(12, 4, 96, 94, 56, 40, 13);
  var CASEIN = grid(16, 4, 92, 100, 58, 34, 12);
  function fermentationScene(s) {
    var yeast = s.culture === "yeast";
    var step = s.step;
    var top = yeast ? [104, 90, 62][step] : 80;
    /* Both media are drawn; the one of the other culture is transparent. */
    var shapes = [
      shape("rect", "demo-dough", [62, yeast ? top : 104, 236, yeast ? 220 - top : 116, yeast ? 1 : 0], 12),
      shape("rect", "demo-milk", [62, 80, 236, 140, yeast ? 0 : 1], 12)
    ];
    for (var a = 0; a < 16; a++) for (var b = a + 1; b < 16; b++) {
      var right = b === a + 1 && a % 4 !== 3, below = b === a + 4;
      if (right || below) shapes.push(shape("line", "demo-gel", [CASEIN[a][0], CASEIN[a][1], CASEIN[b][0], CASEIN[b][1], !yeast && step === 2 ? 1 : 0]));
    }
    CASEIN.forEach(function (at) { shapes.push(shape("circle", "demo-casein", [at[0], at[1], 7, yeast ? 0 : 1])); });
    SUGAR.forEach(function (at, i) { shapes.push(shape("hex", "demo-sugar", [at[0], Math.max(at[1], top + 10), 7, i < [14, 9, 4][step] ? 1 : 0])); });
    YEAST.forEach(function (at) {
      var y = Math.max(at[1], top + 14);
      shapes.push(shape("oval", "demo-yeast", [at[0], y, 13, 10, -25, yeast ? 1 : 0]));
      shapes.push(shape("circle", "demo-yeast", [at[0] + 13, y - 9, 5, yeast ? 1 : 0]));
    });
    GAS.forEach(function (at, i) { shapes.push(shape("circle", "demo-gas", [at[0], Math.max(at[1], top + 10), [5, 6, 9][step], yeast && i < [0, 5, 12][step] ? 1 : 0])); });
    grid(8, 4, 120, 136, 48, 62, 16).forEach(function (at, i) { shapes.push(shape("dia", "demo-ethanol", [at[0], at[1], 6, yeast && i < [0, 4, 8][step] ? 1 : 0])); });
    RODS.forEach(function (at) { shapes.push(shape("oval", "demo-bacteria", [at[0], at[1], 14, 5, at[2], yeast ? 0 : 1])); });
    grid(12, 4, 118, 118, 52, 36, 18).forEach(function (at, i) { shapes.push(shape("tri", "demo-acid", [at[0], at[1], 6, !yeast && i < [0, 6, 12][step] ? 1 : 0])); });
    return shapes.concat(shape("path", "demo-glass", [1], BEAKER));
  }

  var SCENES = { emulsion: emulsionScene, maillard: maillardScene, denaturation: denaturationScene, fermentation: fermentationScene };

  /* ---- page ------------------------------------------------------------------------------- */
  function swatch(kind, cls) {
    var item = shape(kind, cls, { rect: [2, 4, 16, 12, 1], circle: [10, 10, 7, 1], line: [3, 16, 17, 4, 1], hex: [10, 10, 8, 1], dia: [10, 10, 8, 1], tri: [10, 10, 8, 1], oval: [10, 10, 9, 5, -25, 1] }[kind]);
    var node = create(item);
    apply(node, item.n);
    return '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">' + node.el.outerHTML + "</svg>";
  }
  function legendHtml(demo, state) {
    return demo.legend.filter(function (row) { return !row[3] || row[3] === state.culture; })
      .map(function (row) { return "<li>" + swatch(row[0], row[1]) + "<span>" + esc(row[2][lang()]) + "</span></li>"; }).join("");
  }
  function field(demo, id, label, options, current) {
    return '<fieldset class="demo-field"><legend>' + esc(label) + '</legend><div class="demo-options">' +
      options.map(function (option) {
        return '<label><input type="radio" name="demo-' + demo.id + "-" + id + '" value="' + esc(option[0]) + '" data-demo-control="' + id + '"' + (String(option[0]) === String(current) ? " checked" : "") + "><span>" + esc(option[1]) + "</span></label>";
      }).join("") + "</div></fieldset>";
  }
  function heading(text) { return "<h2>" + esc(text) + "</h2>"; }
  function badge() { return '<p class="demo-badge">' + esc(tr("Схематическая иллюстрация, не количественный прогноз", "Schematische Darstellung, keine quantitative Vorhersage")) + "</p>"; }

  function pageDemo(demo) {
    var state = stateOf(demo);
    var article = demo.article ? '<p><a class="demo-article" href="#science/technology/' + demo.article + '">' + esc(tr("Статья об этой технологии", "Artikel zum Verfahren")) + ' <span aria-hidden="true">→</span></a></p>' : "";
    return '<div class="science-wrap science-detail demo-page"><p><a href="#science/interactive">← ' + esc(tr("Все схемы", "Alle Modelle")) + "</a></p>" +
      '<h1 id="scienceTitle">' + esc(demo.title[lang()]) + '</h1><p class="science-lead">' + esc(demo.goal[lang()]) + "</p>" + badge() +
      '<section class="demo" data-demo="' + demo.id + '" aria-label="' + esc(tr("Интерактивная схема", "Interaktives Modell")) + '">' +
      '<figure class="demo-stage"><svg viewBox="0 0 360 240" aria-hidden="true" focusable="false"></svg><figcaption class="demo-now" aria-live="polite"></figcaption></figure>' +
      '<div class="demo-panel">' +
      demo.controls.map(function (control) {
        return field(demo, control.id, control.label[lang()], control.options.map(function (option) { return [option[0], option[1][lang()]]; }), state[control.id]);
      }).join("") +
      field(demo, "step", demo.step.label[lang()], demo.step.options.map(function (option, i) { return [i, option[lang()]]; }), state.step) +
      '<div class="demo-actions"><button type="button" class="demo-play" data-demo-play></button><button type="button" data-demo-reset>' + esc(tr("Сбросить", "Zurücksetzen")) + "</button></div>" +
      '<ul class="demo-legend" aria-label="' + esc(tr("Обозначения", "Legende")) + '"></ul></div></section>' +
      heading(tr("Что происходит и почему", "Was passiert und warum")) + demo.why.map(function (row) { return "<p>" + esc(row[lang()]) + "</p>"; }).join("") +
      heading(tr("Чего схема не показывает", "Was das Modell nicht zeigt")) + '<ul class="demo-limits">' + demo.limits.map(function (row) { return "<li>" + esc(row[lang()]) + "</li>"; }).join("") + "</ul>" +
      heading(tr("Источники", "Quellen")) + '<ul class="science-sources">' + demo.sources.map(function (source) { return '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.title) + "</a></li>"; }).join("") + "</ul>" +
      '<p class="science-source">' + esc(tr("Дата проверки", "Prüfdatum")) + ": " + esc(DATA.checkedAt.split("-").reverse().join(".")) + "</p>" + article + "</div>";
  }
  function pageIndex() {
    return '<div class="science-wrap science-detail"><p><a href="#science">← ' + esc(tr("Наука о пище", "Lebensmittelwissenschaft")) + "</a></p>" +
      '<h1 id="scienceTitle">' + esc(tr("Интерактивные схемы", "Interaktive Modelle")) + '</h1><p class="science-lead">' + esc(tr("Четыре процесса на кухне и в производстве: меняйте условия и смотрите, что происходит.", "Vier Vorgänge aus Küche und Produktion: Bedingungen ändern und beobachten, was passiert.")) + "</p>" + badge() +
      '<div class="science-grid demo-cards">' + DATA.demos.map(function (demo) {
        return '<article class="science-card"><h2><a href="#science/interactive/' + demo.id + '">' + esc(demo.title[lang()]) + "</a></h2><p>" + esc(demo.goal[lang()]) + "</p></article>";
      }).join("") + "</div></div>";
  }
  function pageMissing() {
    return '<div class="science-wrap"><h1 id="scienceTitle">' + esc(tr("Схема не найдена", "Modell nicht gefunden")) + '</h1><p><a href="#science/interactive">' + esc(tr("Все схемы", "Alle Modelle")) + "</a></p></div>";
  }

  /* ---- behaviour --------------------------------------------------------------------------- */
  function current() {
    var root = document.querySelector("#sciencePage [data-demo]");
    var demo = root && byId(root.dataset.demo);
    return demo ? { root: root, demo: demo, state: stateOf(demo) } : null;
  }
  function playLabel(view) {
    var button = view.root.querySelector("[data-demo-play]");
    var last = view.demo.step.options.length - 1;
    button.textContent = timer ? tr("⏸ Пауза", "⏸ Pause")
      : view.state.step > 0 && view.state.step < last ? tr("▶ Продолжить", "▶ Fortsetzen") : tr("▶ Показать по шагам", "▶ Schrittweise zeigen");
  }
  function update() {
    var view = current();
    if (!view) return;
    view.root.querySelectorAll("[data-demo-control]").forEach(function (input) {
      input.checked = input.value === String(view.state[input.dataset.demoControl]);
    });
    paint(view.root.querySelector(".demo-stage svg"), SCENES[view.demo.id](view.state));
    view.root.querySelector(".demo-now").textContent = view.demo.describe(view.state)[lang()];
    view.root.querySelector(".demo-legend").innerHTML = legendHtml(view.demo, view.state);
    playLabel(view);
  }
  function stop() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    var view = current();
    if (view) playLabel(view);
  }
  function tick() {
    var view = current();
    if (!view || view.root.closest("[hidden]") || document.hidden) { stop(); return; }
    var last = view.demo.step.options.length - 1;
    view.state.step = Math.min(last, view.state.step + 1);
    timer = view.state.step < last ? setTimeout(tick, STEP_MS) : 0;
    update();
  }
  function play() {
    var view = current();
    if (!view) return;
    if (timer) { stop(); return; }
    if (view.state.step >= view.demo.step.options.length - 1) view.state.step = 0;
    timer = setTimeout(tick, STEP_MS);
    update();
  }

  document.addEventListener("change", function (event) {
    var input = event.target;
    if (!input.matches || !input.matches("[data-demo-control]")) return;
    var view = current();
    if (!view) return;
    stop();
    view.state[input.dataset.demoControl] = input.dataset.demoControl === "step" ? Number(input.value) : input.value;
    update();
  });
  document.addEventListener("click", function (event) {
    if (!event.target.closest) return;
    if (event.target.closest("[data-demo-play]")) { play(); return; }
    if (!event.target.closest("[data-demo-reset]")) return;
    var view = current();
    if (!view) return;
    stop();
    states[view.demo.id] = initialState(view.demo);
    update();
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); });

  function handles(hash) { return /^#science\/interactive(?:\/|$)/.test(hash || ""); }
  function render() {
    var page = document.getElementById("sciencePage");
    if (!page) return;
    var id = location.hash.split("/")[2] || "";
    var demo = byId(id);
    clearTimeout(timer);
    timer = 0;
    if (observer) { observer.disconnect(); observer = null; }
    page.innerHTML = demo ? pageDemo(demo) : id ? pageMissing() : pageIndex();
    page.hidden = false;
    document.body.classList.add("science-mode");
    var title = page.querySelector("h1");
    title.setAttribute("tabindex", "-1");
    page.setAttribute("aria-label", title.textContent);
    if (!document.documentElement.classList.contains("first-route")) title.focus();
    document.title = title.textContent + " · MELORA";
    if (!demo) return;
    update();
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(function (entries) { if (!entries[entries.length - 1].isIntersecting) stop(); });
      observer.observe(page.querySelector(".demo-stage"));
    }
  }

  window.MeloraDemos = { handles: handles, render: render, data: DATA };
})();
