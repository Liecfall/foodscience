// Pilot illustrations, variant A: refined soft vector for ten catalog products.
// Run: node scripts/draw-pilot-art-a.mjs [outDir]   (default assets/pilot-art/a; same bytes every run)
//
// Series rules:
//   canvas 240x240, one ground line (y = 204), one identical contact shadow;
//   one light from the upper left: light tone there, shade tone lower right;
//   three or four tones per material, flat fills only (no strokes, filters, text or rasters);
//   key features stay left or low: catalog card buttons cover the upper middle and right.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), "..", "assets", "pilot-art", "a");
const MAX_BYTES = 8 * 1024;

/* ---------- materials: [light, base, shade, deep] ---------- */
const TONE = {
  meat: ["#fce3d6", "#f2c7b5", "#dda592", "#c78674"],
  herb: ["#86a878", "#5c8452", "#426a3c"],
  shell: ["#f2d6b0", "#dcae7f", "#bd8a5c"],
  white: ["#ffffff", "#f6f1df", "#d8d0b6"],
  yolk: ["#fbd474", "#f0ac30", "#d38a1c"],
  salmon: ["#f3a989", "#e48763", "#c56a4f", "#aa533d"],
  fat: ["#fde3d5", "#f9cfbb", "#e6a98f"],
  skin: ["#b4c1bf", "#859596", "#627374"],
  carton: ["#fffdf5", "#f3eedf", "#d5cdb6"],
  blue: ["#93b4cc", "#5f88aa", "#486c8d"],
  glass: ["#eff5f4", "#cfdedd", "#a9c0bf"],
  cream: ["#fffdf4", "#f3edda", "#d6cbab"],
  metal: ["#eef2f1", "#bfcac6", "#919f9a"],
  foil: ["#f4f7f6", "#cdd6d3", "#a5b1ad"],
  bowl: ["#5f8f78", "#38664f", "#244b3c", "#19382c"],
  wood: ["#deab76", "#bd8251", "#94602f"],
  apple: ["#e59282", "#c8584a", "#a4443a"],
  stem: ["#a07a50", "#7d5a38", "#5e4128"],
  banana: ["#f8e09a", "#ecc555", "#c99c36"],
  tip: ["#8f7b47", "#6e5a2f", "#52421f"],
  floret: ["#80ae69", "#4d8042", "#335e2f"],
  stalk: ["#cbdca8", "#a9c282", "#85a062"],
  oat: ["#f9ebc4", "#ecd49b", "#dcbd7d", "#ab8246"],
  ear: ["#edcb7c", "#d3a548", "#a97d2b"],
};

/* ---------- geometry helpers ---------- */
const n = (v) => {
  const r = Math.round(v * 10) / 10;
  return Object.is(r, -0) ? "0" : String(r);
};
const pt = (p) => `${n(p[0])} ${n(p[1])}`;

const path = (d, fill, extra = "") => `<path d="${d}" fill="${fill}"${extra}/>`;
const oval = (cx, cy, rx, ry, fill, rot = 0, extra = "") =>
  `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"` +
  `${rot ? ` transform="rotate(${n(rot)} ${n(cx)} ${n(cy)})"` : ""}${extra}/>`;
const dot = (cx, cy, r) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`;
const group = (fill, inner, extra = "") => `<g fill="${fill}"${extra}>${inner}</g>`;
const poly = (points) => `M${points.map(pt).join("L")}Z`;

/** Closed or open smooth curve through points (Catmull-Rom converted to cubic Bezier). */
function smooth(points, closed = false) {
  const count = points.length;
  const at = (i) => (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  let d = `M${pt(points[0])}`;
  const last = closed ? count : count - 1;
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

const bez = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [0, 1].map((i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]);
};
const bezNormal = (curve, t) => {
  const p = bez(curve, Math.max(0, t - 0.01));
  const q = bez(curve, Math.min(1, t + 0.01));
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return [-(q[1] - p[1]) / len, (q[0] - p[0]) / len];
};

/**
 * Band along a cubic spine. width(t) is the half width; from/to (-1..1) select the slice
 * across it, so one spine gives the body and its light and shade facets.
 */
function band(curve, width, from = -1, to = 1, steps = 9, t0 = 0, t1 = 1) {
  const side = (k) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = t0 + ((t1 - t0) * i) / steps;
      const p = bez(curve, t);
      const q = bezNormal(curve, t);
      const w = width(t) * k;
      return [p[0] + q[0] * w, p[1] + q[1] * w];
    });
  const a = side(from);
  const b = side(to).reverse();
  return `${smooth(a)}L${pt(b[0])}${smooth(b).replace(/^M[^C]+/, "")}Z`;
}

/** Deterministic pseudo random numbers (mulberry32). */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function leaf(x, y, x2, y2, bulge, tones = TONE.herb) {
  const mx = (x + x2) / 2;
  const my = (y + y2) / 2;
  const len = Math.hypot(x2 - x, y2 - y);
  const nx = (-(y2 - y) / len) * bulge;
  const ny = ((x2 - x) / len) * bulge;
  return (
    path(`M${n(x)} ${n(y)}Q${n(mx + nx)} ${n(my + ny)} ${n(x2)} ${n(y2)}Q${n(mx - nx)} ${n(my - ny)} ${n(x)} ${n(y)}Z`, tones[1]) +
    path(`M${n(x)} ${n(y)}Q${n(mx + nx)} ${n(my + ny)} ${n(x2)} ${n(y2)}Q${n(mx + nx * 0.12)} ${n(my + ny * 0.12)} ${n(x)} ${n(y)}Z`, tones[2])
  );
}

/* ---------- shared contact shadow (identical in all ten files) ---------- */
const SHADOW =
  `<ellipse cx="120" cy="203" rx="96" ry="12" fill="#26382c" opacity=".06"/>` +
  `<ellipse cx="120" cy="202" rx="72" ry="7" fill="#26382c" opacity=".11"/>`;

/* ---------- the ten products ---------- */

// One raw boneless breast without skin: thick round end, flat tail, the small fillet along one edge.
function chicken() {
  const [ml, mb, ms, md] = TONE.meat;
  const rad = (24 * Math.PI) / 180;
  // drop = cut thickness below the top face; it thins out towards the tail so there is one tip only
  const at = (points, drop = 0) =>
    points.map(([x, y]) => [
      119 + 1.09 * (x * Math.cos(rad) - y * Math.sin(rad)),
      139 + drop * Math.min(1, Math.max(0.1, (90 - x) / 80)) + 1.09 * (x * Math.sin(rad) + y * Math.cos(rad)),
    ]);
  const breast = [
    [-95, -2], [-88, -38], [-64, -60], [-32, -64], [-2, -54], [28, -37], [56, -20], [84, -5], [101, 11],
    [99, 18], [84, 21], [56, 20], [24, 24], [-10, 30], [-44, 33], [-76, 31], [-92, 18],
  ];
  const tender = [
    [-88, 33], [-72, 24], [-42, 22], [-8, 24], [22, 20], [50, 14], [70, 14], [58, 28], [32, 42], [0, 52],
    [-34, 56], [-68, 50],
  ];
  let s = "";
  // cut thickness below both pieces
  s += path(smooth(at(breast, 14), true), ms) + path(smooth(at(tender, 10), true), md);
  s += path(smooth(at(breast), true), mb);
  // the flank turned away from the light
  s += path(band(at([[-50, 18], [4, 24], [48, 5], [92, 12]]), (t) => 9 * Math.sin(Math.PI * t)), ms);
  // the small fillet: its own volume, set off by a shaded groove
  s += path(smooth(at(tender), true), mb);
  s += path(band(at([[-64, 46], [-28, 55], [18, 46], [50, 24]]), (t) => 4.6 * Math.sin(Math.PI * t), -1, 1, 8), ms);
  s += path(band(at([[-84, 27], [-34, 14], [20, 30], [76, 12]]), (t) => 4.2 * Math.sin(Math.PI * (0.05 + 0.9 * t)), -1, 1, 10), md);
  s += path(band(at([[-72, 31], [-34, 24], [12, 34], [50, 21]]), (t) => 2.6 * Math.sin(Math.PI * t), -1, 1, 8), ml);
  // one soft light from the upper left
  s += path(band(at([[-83, -24], [-74, -48], [-50, -58], [-22, -51]]), (t) => 6.5 * Math.sin(Math.PI * t), -1, 1, 8), ml);
  // two short fibres at the thick end
  const fibre = (c) => path(band(at(c), (t) => 1.8 * Math.sin(Math.PI * t), -1, 1, 5), "#e6b19e");
  s += fibre([[-76, -6], [-64, -13], [-52, -15], [-40, -13]]);
  s += fibre([[-74, 9], [-62, 4], [-50, 3], [-40, 5]]);
  return s;
}

function egg() {
  const [sl, sb, ss] = TONE.shell;
  const [wl, wb, ws] = TONE.white;
  const [yl, yb, ys] = TONE.yolk;
  let s = "";
  // whole brown egg
  s += path("M90 34C125 34 154 90 154 135C154 176 127 201 90 201C53 201 26 176 26 135C26 90 55 34 90 34Z", sb);
  s += path("M90 34C125 34 154 90 154 135C154 176 127 201 90 201C74 201 60 196 49 188C93 196 134 170 134 124C134 88 116 52 90 34Z", ss);
  s += path("M45 127C45 97 59 68 77 54C86 49 92 56 86 66C72 84 63 104 60 128C58 143 45 141 45 127Z", sl);
  // peeled boiled half in front: rim (depth), cut face, yolk
  s += `<g transform="rotate(9 162 152)">`;
  s += path("M164 94C193 94 217 133 217 162C217 188 194 204 164 204C134 204 111 188 111 162C111 133 135 94 164 94Z", ws);
  s += path("M160 96C187 96 209 132 209 159C209 183 188 198 160 198C132 198 112 183 112 159C112 132 133 96 160 96Z", wb);
  s += path("M119 156C120 135 134 110 151 102C159 99 162 105 155 110C141 121 132 139 129 158C127 170 118 168 119 156Z", wl);
  s += `</g>`;
  s += oval(160, 159, 31, 31, ws);
  s += oval(159, 158, 29, 29, ys);
  s += oval(156.5, 155.5, 25.5, 25.5, yb);
  s += oval(148, 146, 9, 7, yl, -40);
  return s;
}

// Fillet portion: thin irregular chevrons of fat run over the top and on down the cut side.
function salmon() {
  const [sl, sb, ss, sd] = TONE.salmon;
  const [, fb, fs] = TONE.fat;
  const [kl, kb, ks] = TONE.skin;
  const front = [[22, 124], [52, 137], [112, 146], [158, 151]];
  const right = [[158, 151], [178, 134], [198, 117], [218, 98]];
  const top = "M22 124Q22 119 28 111L60 58Q66 49 78 48L174 54Q192 55 199 64L218 89Q224 97 214 104L168 145Q162 151 152 151C112 146 52 137 29 130Q22 128 22 124Z";
  const face = "M22 124Q23 128 29 130C52 137 112 146 154 151Q160 151 164 148V197Q158 202 148 201C108 196 58 186 33 178Q22 174 22 165Z";
  const end = "M164 148L214 104Q221 98 220 92V118Q220 124 213 132L164 197Z";
  let s = "";
  s += `<clipPath id="salmon-top"><path d="${top}"/></clipPath><clipPath id="salmon-cut"><path d="${face}"/><path d="${end}"/></clipPath>`;
  s += path(face, ss) + path(end, sd);

  // one chevron: back edge, apex, front edge; the same point carries on down the side
  const strip = (points, width) => {
    const offset = (k) =>
      points.map((p, i) => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] - ((b[1] - a[1]) / len) * k * width, p[1] + ((b[0] - a[0]) / len) * k * width];
      });
    return poly([...offset(0.5), ...offset(-0.5).reverse()]);
  };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  let onTop = "";
  let onSide = "";
  for (const [back, apex, curve, t, width] of [
    [[52, 60], [70, 104], front, 0.17, 4.6],
    [[84, 38], [108, 94], front, 0.42, 6],
    [[120, 40], [144, 92], front, 0.72, 5.6],
    [[154, 44], [178, 88], front, 0.98, 6],
    [[188, 50], [199, 84], right, 0.55, 4.6],
  ]) {
    const foot = bez(curve, t);
    const up = mix(apex, back, 0.3);
    const down = mix(apex, foot, 0.3);
    onTop += path(strip([back, up, mix(mix(up, down, 0.5), apex, 0.6), down, foot], width), fb);
    const lean = [foot[0] - down[0], foot[1] - down[1]];
    const k = 52 / lean[1];
    onSide += path(strip([mix(foot, down, 0.03), mix(foot, [foot[0] + lean[0] * k * 0.5, foot[1] + 52], 0.5), [foot[0] + lean[0] * k * 0.35, foot[1] + 52]], width * 0.85), fs);
  }
  // thin silver skin along the bottom of the cut side
  const skin =
    path("M14 156C44 180 108 190 164 188C188 160 208 138 230 108V150L170 214L90 220L14 190Z", kb) +
    path("M14 166C44 188 108 199 164 196C188 170 208 150 230 119V160L170 220L90 226L14 200Z", ks) +
    path("M28 170C62 182 108 191 152 193L152 195.5C108 194 62 186 28 172.5Z", kl);
  s += group("none", onSide + skin, ` clip-path="url(#salmon-cut)"`);

  s += path(top, sb);
  // light along the far left, shade towards the near right
  const lit = path("M22 124Q22 119 28 111L60 58Q66 49 78 48L174 54Q186 55 192 60C150 58 108 56 82 60Q68 62 60 72L32 130Z", sl);
  const dim = path("M230 82L168 150Q160 156 148 154L40 134Q90 140 148 141Q156 141 162 136L210 93Q214 89 208 79L196 60Z", ss);
  s += group("none", lit + dim + onTop, ` clip-path="url(#salmon-top)"`);
  return s;
}

function milk() {
  const [cl, cb, cs] = TONE.carton;
  const [bl, bb, bs] = TONE.blue;
  const [gl, gb, gs] = TONE.glass;
  const [ml, mb, ms] = TONE.cream;
  const [xl, xb, xs] = TONE.foil;
  let s = "";
  // gable top carton in three quarter view
  s += path("M62 40L134 36V50L62 54Z", cb);
  s += path("M62 40L134 36V41L62 45Z", cs);
  s += path("M42 80L62 52L134 48L116 80Z", cb);
  s += path("M46 77L63 54L130 50L126 57L67 60Z", cl);
  s += path("M116 80L134 48L152 72Z", cs);
  s += path("M116 80L134 61L152 72Z", "#c6bda3");
  s += path("M42 80H116V202H47Q42 202 42 197Z", cb);
  s += path("M116 80L152 72V190Q152 193 149 194L116 202Z", cs);
  s += path("M42 80H116V84H42Z", cl);
  // blue label wraps round the corner
  s += path("M42 108H116V173H42Z", bb);
  s += path("M116 108L152 100V165L116 173Z", bs);
  s += path("M42 108H116V113H42Z", bl);
  // white milk drop on the label
  s += path("M78 116C86 130 97 139 97 151C97 161 89 168 78 168C67 168 59 161 59 151C59 139 70 130 78 116Z", cl);
  s += path("M66 151C66 145 69 140 73 136C71 143 71 149 73 156C74 162 66 160 66 151Z", ms);
  // white screw cap on the roof: its shadow, ribbed side wall and top
  s += oval(95, 71, 14, 5, "#d8d1ba");
  s += path("M80 60V68C80 70.6 85 72.6 92 72.6C99 72.6 104 70.6 104 68V60Z", xb);
  s += path("M96 64.5V72.4C101 71.8 104 70.2 104 68V60Z", xs);
  s += path("M84 63V71.5H86.2V63.6ZM90 64.6V72.5H92.2V64.6Z", xl);
  s += oval(92, 60, 12, 4.7, xs);
  s += oval(91.6, 59.5, 10.6, 3.9, xl);
  s += oval(92, 59.8, 6.6, 2.2, xb);
  // glass of milk in front
  s += path("M134 114H212L202 196Q201 203 192 203H154Q145 203 144 196Z", gs);
  s += path("M137 114H209L199.5 195Q198.5 200 192 200H154Q147.5 200 146.5 195Z", gl);
  s += path("M141 134H205L198 193Q197 197 192 197H154Q149 197 148 193Z", mb);
  s += path("M187 134H205L198 193Q197 197 192 197H183Z", ms);
  s += oval(173, 134, 32, 6.5, ms);
  s += oval(171.5, 133, 29, 5, ml);
  s += path("M147 141H155L159 189H154Z", ml);
  s += path("M134 114Q134 107 173 107Q212 107 212 114Q212 121 173 121Q134 121 134 114ZM139 114Q139 117.5 173 117.5Q207 117.5 207 114Q207 110.5 173 110.5Q139 110.5 139 114Z", gb, ` fill-rule="evenodd"`);
  return s;
}

// Yogurt pot: peeled foil at the left edge, spoon standing in it, a soft curl on top.
function yogurt() {
  const [cl, cb, cs] = TONE.cream;
  const [, bb, bs] = TONE.bowl;
  const [ml, mb, ms] = TONE.metal;
  const [xl, xb, xs] = TONE.foil;
  let s = "";
  // foil lid peeled off the rim and hanging to the left: half disc, fine crimp, pressed ring, pull tab
  const lid = (rx, ry, ripple) => {
    const turn = (-20 * Math.PI) / 180;
    return Array.from({ length: 25 }, (_, i) => {
      const t = Math.PI * (0.5 + i / 24);
      const k = i % 2 ? 1 : 1 - ripple;
      const x = Math.cos(t) * rx * k;
      const y = Math.sin(t) * ry * k;
      return [68 + x * Math.cos(turn) - y * Math.sin(turn), 108 + x * Math.sin(turn) + y * Math.cos(turn)];
    });
  };
  s += path("M29 119L13 121Q8 124 11 130Q15 134 20 132L33 128Z", xs);
  s += path(poly(lid(52, 27, 0.06)), xs);
  s += path(poly(lid(49, 24, 0)), xb);
  s += path(poly(lid(34, 16, 0)), xl);
  s += path(poly(lid(27, 12, 0)), xb);
  // rim of the pot and the yogurt inside
  s += oval(127, 105, 72, 19, cs);
  s += oval(127, 104, 69, 17, cl);
  s += oval(127, 106, 62, 12.5, cb);
  // soft curl of yogurt
  s += path("M104 108C104 96 120 94 134 90C144 87 147 78 140 68C156 68 166 78 162 89C175 91 184 98 183 108C166 119 120 119 104 108Z", cl);
  s += path("M140 68C156 68 166 78 162 89C175 91 184 98 183 108C176 113 166 115 154 116C170 108 170 97 152 96C158 86 154 74 140 68Z", cb);
  s += path("M118 108C128 99 150 103 158 94C158 104 140 111 118 108Z", cs);
  // metal spoon: handle up to the upper left, bowl under the surface
  const handle = [[112, 108], [92, 92], [78, 66], [54, 40]];
  s += oval(112, 108, 17, 5, cs);
  s += path(band(handle, (t) => 4.6 + 2.6 * t * t), mb);
  s += path(band(handle, (t) => 4.6 + 2.6 * t * t, 0.1, 1), ms);
  s += oval(53, 39, 12, 8.6, mb, 45);
  s += oval(51, 36.5, 7, 3.6, ml, 45);
  s += path(band(handle, () => 1.6, -1.7, -0.3, 8, 0.12, 0.86), ml);
  s += path("M96 109C101 102 108 107 113 103C118 100 126 105 127 110C118 115 104 115 96 109Z", cl);
  // tapered pot
  s += path("M55 106C69 119 97 125 127 125C157 125 185 119 199 106L186 191C183 201 157 204 127 204C97 204 71 201 68 191Z", cb);
  s += path("M199 106L186 191C183 200 162 204 134 204C160 199 170 194 173 186L184 118C190 115 196 111 199 106Z", cs);
  // green label band with a small leaf
  s += path("M59 135C73 146 98 150 127 150C156 150 181 146 195 135L189 176C175 185 152 188 127 188C102 188 79 185 65 176Z", bb);
  s += path("M195 135L189 176C184 179 178 181 171 183L178 146C185 143 191 139 195 135Z", bs);
  s += path("M104 181C101 165 117 156 144 156C145 173 131 184 110 182L102 187L100 185Z", cl);
  s += path("M104 181C113 171 125 164 144 156C145 173 131 184 110 182Z", cb);
  // highlight on the left side
  s += path("M64 122L74 126L85 194L76 190Z", cl);
  return s;
}

function apple() {
  const [al, ab, as] = TONE.apple;
  const [tl, tb, ts] = TONE.stem;
  let s = "";
  const body =
    "M120 70C133 56 158 49 180 61C205 75 213 107 205 137C195 174 171 202 148 202C137 202 131 196 120 196C109 196 103 202 92 202C69 202 45 174 35 137C27 107 35 75 60 61C82 49 107 56 120 70Z";
  s += path(body, ab);
  s += path("M180 61C205 75 213 107 205 137C195 174 171 202 148 202C137 202 131 196 120 196C110 196 105 201 96 202C142 192 181 163 189 122C194 97 192 76 180 61Z", as);
  s += path("M49 108C50 87 61 72 79 67C91 64 99 68 97 75C94 80 86 79 78 84C67 91 62 101 61 114C60 126 49 123 49 108Z", al);
  s += oval(60, 137, 5, 8, al, -20);
  // dimple around the stem
  s += path("M96 62C105 77 135 77 145 62C137 66 128 69 120 70C112 69 104 66 96 62Z", as);
  // stem leaning left and a leaf that stays clear of the card buttons
  s += path("M124 72C127 52 122 40 112 30L103 36C112 45 116 58 114 72Q119 75 124 72Z", tb);
  s += path("M118 73C119 55 114 43 103 36C112 45 116 58 114 72Z", ts);
  s += path("M109 46C97 22 70 17 46 26C57 50 86 60 109 46Z", TONE.herb[1]);
  s += path("M109 46C86 40 66 34 46 26C57 50 86 60 109 46Z", TONE.herb[2]);
  s += path("M103 40C92 28 77 23 62 24C77 29 90 33 103 40Z", TONE.herb[0]);
  return s;
}

function banana() {
  const [bl, bb, bs] = TONE.banana;
  const [tl, tb, ts] = TONE.tip;
  let s = "";
  const width = (max) => (t) => {
    if (t < 0.22) return 7 + (max - 7) * Math.sin((t / 0.22) * (Math.PI / 2));
    if (t > 0.7) return max - (max - 5) * ((t - 0.7) / 0.3) ** 1.5;
    return max;
  };
  // back, middle, front: each a ridged fruit with three faces
  for (const [curve, max] of [
    [[[66, 68], [98, 104], [152, 120], [214, 94]], 17],
    [[[62, 72], [80, 138], [145, 160], [218, 136]], 20],
    [[[54, 74], [34, 156], [103, 208], [196, 178]], 23],
  ]) {
    const w = width(max);
    s += path(band(curve, w, -1, 1, 10), bb);
    s += path(band(curve, w, 0.3, 1, 10), bs);
    s += path(band(curve, w, -0.72, -0.36, 8, 0.1, 0.84), bl);
    s += path(band(curve, w, -1, 1, 3, 0.94, 1), tb);
    const end = bez(curve, 1);
    const q = bezNormal(curve, 1);
    s += oval(end[0], end[1], 4, 5.4, ts, (Math.atan2(q[1], q[0]) * 180) / Math.PI + 90);
  }
  // crown that joins them
  s += path("M41 70C44 58 50 49 54 36L74 43C71 53 74 61 81 68C72 82 50 83 41 70Z", bs);
  s += path("M62 39L74 43C71 53 74 61 81 68C77 74 72 77 66 78C68 64 64 52 62 39Z", tl);
  s += path("M54 36L76 43.5L72 50L51 42.5Z", ts);
  s += path("M54 36L76 43.5L75 45.5L53 38Z", tb);
  return s;
}

function broccoli() {
  const [fl, fb, fs] = TONE.floret;
  const [kl, kb, ks] = TONE.stalk;
  let s = "";
  const stalk =
    "M92 199C97 181 95 164 85 150C76 137 66 130 56 122L90 108L112 132L122 108L152 108L160 122L180 108L192 124C176 135 164 143 156 153C147 166 145 182 150 199C138 205 104 205 92 199Z";
  // one scalloped cluster of buds, reused for every floret
  const bumps = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return [Math.cos(a) * 31, Math.sin(a) * 28];
  });
  const scallop =
    `M${pt(bumps[0])}` + bumps.map((_, i) => `A11.5 11.5 0 0 1 ${pt(bumps[(i + 1) % 10])}`).join("") + "Z";
  s += `<defs><clipPath id="broc-stalk"><path d="${stalk}"/></clipPath><path id="bud" d="${scallop}"/></defs>`;
  s += path(stalk, kb);
  s += path("M150 199C145 182 147 166 156 153C164 143 176 135 192 124L182 118C164 132 144 146 138 162C132 176 132 190 134 204C141 203 147 202 150 199Z", ks);
  s += path("M101 196C105 181 104 167 97 154C107 161 113 176 112 196C108 198 104 197 101 196Z", kl);
  s += path(band([[122, 190], [122, 172], [124, 160], [136, 146]], (t) => 3.6 * (1 - t) + 0.8), ks);
  // shade that the crown casts on the stalk
  s += path("M40 100H200V128C180 142 160 138 146 146C134 152 110 150 98 142C84 136 62 140 40 130Z", ks, ` clip-path="url(#broc-stalk)"`);
  // florets back to front: dark rim, lit body, one light patch each
  const use = (x, y, k, turn, fill) =>
    `<use href="#bud" fill="${fill}" transform="translate(${n(x)} ${n(y)}) scale(${Math.round(k * 100) / 100}) rotate(${turn})"/>`;
  const cluster = (cx, cy, r, turn) => {
    const k = r / 27;
    s += use(cx, cy, k, turn, fs) + use(cx - 2.6, cy - 3.6, k * 0.87, turn, fb);
    const lit =
      dot(cx - 0.4 * r, cy - 0.44 * r, 0.3 * r) + dot(cx - 0.12 * r, cy - 0.6 * r, 0.25 * r) +
      dot(cx - 0.58 * r, cy - 0.16 * r, 0.2 * r);
    const buds = dot(cx + 0.34 * r, cy + 0.22 * r, 0.12 * r) + dot(cx + 0.02 * r, cy + 0.42 * r, 0.1 * r);
    s += group(fl, lit) + group(fs, buds);
  };
  cluster(76, 74, 29, 12);
  cluster(160, 72, 29, 30);
  cluster(119, 57, 32, 0);
  cluster(51, 108, 26, 24);
  cluster(182, 108, 27, 6);
  cluster(119, 98, 33, 18);
  cluster(153, 113, 18, 0);
  return s;
}

// Rolled oats: flat ragged flakes of several sizes in a wooden bowl, a sturdy panicle on the left.
function oats() {
  const [ol, ob, om, os] = TONE.oat;
  const [el, eb, es] = TONE.ear;
  const [wl, wb, ws] = TONE.wood;
  let s = "";
  const r = rng(41);
  // a rolled flake: thin, torn edge with a notch, one short fibre line off centre
  const flake = (id, rx, ry, face, fibre, notch) => {
    const points = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * Math.PI * 2;
      const k = i === notch ? 0.74 : 0.9 + r() * 0.18;
      return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
    });
    const d = poly(points);
    const line = `M${n(-rx * 0.55)} ${n(ry * 0.3)}Q${n(-rx * 0.1)} ${n(ry * 0.55)} ${n(rx * 0.5)} ${n(ry * 0.1)}Q${n(-rx * 0.05)} ${n(ry * 0.32)} ${n(-rx * 0.55)} ${n(ry * 0.3)}Z`;
    return `<g id="${id}">${path(d, os, ` transform="translate(.8 2.2)"`)}${path(d, face)}${path(line, fibre)}</g>`;
  };
  s += `<defs>${flake("oat-a", 19, 12.5, ol, om, 2)}${flake("oat-b", 17, 14, ob, os, 9)}${flake("oat-c", 21, 11, "#fff6da", om, 6)}</defs>`;
  const put = ([kind, x, y, a, k]) =>
    `<use href="#oat-${kind}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`;
  // oat panicle on the left, thick enough to survive small sizes
  const stem = [[74, 150], [46, 126], [36, 98], [52, 60]];
  s += path(band(stem, (t) => 3.4 - 0.7 * t, -1, 1, 8), es);
  const spikelet = (x, y, x2, y2) => leaf(x, y, x2, y2, 12, [el, eb, es]);
  for (const [t, x, y] of [[0.5, 16, 90], [0.72, 74, 75]]) {
    const from = bez(stem, t);
    const knee = [(from[0] + x) / 2, Math.min(from[1], y) - 14];
    s += path(band([from, knee, [x, y - 16], [x, y]], () => 2.2, -1, 1, 6), es);
  }
  s += spikelet(16, 86, 23, 120) + spikelet(74, 71, 80, 106) + spikelet(50, 66, 65, 36);
  // bowl opening, heap, flakes from the top of the heap down to the rim
  s += oval(130, 138, 78, 19, ws);
  s += path("M56 139C62 110 92 90 128 88C164 88 196 110 204 140C188 152 162 157 130 157C98 157 72 151 56 139Z", os);
  s += [
    ["c", 127, 95, -12, 1.05], ["a", 100, 108, -32, 1.05], ["b", 155, 108, 24, 1], ["a", 128, 116, 16, 1.2],
    ["c", 80, 125, 22, 0.95], ["b", 103, 130, -10, 1.15], ["c", 179, 127, -26, 1], ["a", 153, 129, 38, 0.9],
    ["a", 68, 142, -18, 0.85], ["c", 92, 144, 26, 1], ["a", 127, 142, -24, 1.25], ["b", 164, 144, 8, 1.1],
    ["b", 191, 141, 28, 0.8],
  ].map(put).join("");
  // wooden bowl
  s += path("M50 138C54 151 88 161 130 161C172 161 206 151 210 138C210 168 192 188 169 196C160 201 146 203 130 203C114 203 100 201 91 196C68 188 50 168 50 138Z", wb);
  s += path("M210 138C210 168 192 188 169 196C160 201 146 203 130 203C124 203 118 203 113 202C158 196 192 176 195 152C202 148 208 143 210 138Z", ws);
  s += path("M60 157C64 173 75 185 93 192C83 181 77 171 75 160Z", wl);
  s += path("M50 138C54 151 88 161 130 161C172 161 206 151 210 138L209 148C200 159 169 168 130 168C91 168 60 159 51 148Z", wl);
  s += path(band([[60, 172], [96, 190], [164, 190], [200, 172]], (t) => 1.8 * Math.sin(Math.PI * t), -1, 1, 7), ws);
  // two flakes beside the bowl
  s += [["a", 36, 189, -10, 0.95], ["c", 60, 192, 20, 0.9]].map(put).join("");
  return s;
}

// Dry rice: one wide dark bowl, a tall heap with a jagged edge of long grains, a few in front.
function rice() {
  const [wl, wb, ws, wd] = TONE.bowl;
  let s = "";
  const r = rng(5);
  s +=
    `<defs><g id="grain"><ellipse cx="1.1" cy="2" rx="9" ry="3.1" fill="#b9ab85"/>` +
    `<ellipse rx="9" ry="3.1" fill="#fffdf5"/></g></defs>`;
  const grain = (x, y, a) => `<use href="#grain" transform="translate(${n(x)} ${n(y)}) rotate(${Math.round(a)})"/>`;
  s += oval(120, 134, 88, 21, wd);
  // the heap itself, then loose grains on it and along its outline
  s += path("M42 134C58 112 82 66 119 64C154 64 182 110 198 134C180 148 150 152 120 152C90 152 60 148 42 134Z", "#e9e1c8");
  s += path("M119 64C154 64 182 110 198 134C184 144 166 148 148 150C172 130 154 86 119 64Z", "#d8ceb0");
  let grains = "";
  for (const [x, y, a] of [
    [52, 124, -52], [62, 111, -46], [72, 97, -54], [82, 84, -38], [93, 74, -46], [106, 66, -12], [120, 63, 8],
    [134, 67, 26], [147, 75, 48], [157, 85, 36], [167, 98, 56], [177, 111, 42], [188, 124, 50],
  ]) {
    grains += grain(x, y, a);
  }
  for (const [y, from, to] of [[82, 108, 134], [95, 90, 152], [108, 82, 164], [121, 68, 176], [134, 62, 180], [144, 90, 150]]) {
    for (let x = from; x <= to; x += 17) grains += grain(x + (r() - 0.5) * 7, y + (r() - 0.5) * 5, (r() - 0.5) * 130);
  }
  s += grains;
  // dark green bowl
  s += path("M32 134C36 150 74 160 120 160C166 160 204 150 208 134C207 166 188 188 160 196C150 202 136 204 120 204C104 204 90 202 80 196C52 188 33 166 32 134Z", wb);
  s += path("M208 134C207 166 188 188 160 196C150 202 136 204 120 204C112 204 105 203 100 202C150 196 188 176 192 150C200 146 206 140 208 134Z", ws);
  s += path("M43 156C47 172 62 186 82 192C70 180 62 170 58 160Z", wl);
  s += path("M32 134C36 150 74 160 120 160C166 160 204 150 208 134L207 144C198 158 162 168 120 168C78 168 42 158 33 144Z", wl);
  // a few grains in front, lying on the ground line
  s += [[38, 189, -20], [52, 197, 24], [68, 192, 62], [180, 197, -34], [196, 191, 18]].map(([x, y, a]) => grain(x, y, a)).join("");
  return s;
}

/* ---------- output ---------- */
// [scale, dx, dy] per object: scaling is anchored on the ground line (120, 204).
const FIT = {
  chicken: [1, 9, 0],
  egg: [1, -1, -1],
  salmon: [1, -5, 0],
  milk: [1, -4, 0],
  yogurt: [1, 4, 0],
  apple: [0.95, 0, 1],
  banana: [1, -5, -3],
  broccoli: [0.93, 0, 0],
  oats: [1, -1, 0],
  rice: [1, 0, 0],
};
const fit = (id, body) => {
  const [k, dx, dy] = FIT[id];
  return `<g transform="matrix(${k} 0 0 ${k} ${n(120 * (1 - k) + dx)} ${n(204 * (1 - k) + dy)})">${body}</g>`;
};
const PRODUCTS = [
  ["chicken", "Куриная грудка", chicken],
  ["egg", "Яйцо куриное", egg],
  ["salmon", "Лосось", salmon],
  ["milk", "Молоко 3,5 %", milk],
  ["yogurt", "Йогурт натуральный", yogurt],
  ["apple", "Яблоко", apple],
  ["banana", "Банан", banana],
  ["broccoli", "Брокколи", broccoli],
  ["oats", "Овсяные хлопья", oats],
  ["rice", "Рис белый, сухой", rice],
];

mkdirSync(OUT, { recursive: true });
let tooBig = false;
for (const [id, label, draw] of PRODUCTS) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 240 240" role="img" aria-label="${label}">` +
    `<title>${label}</title>${SHADOW}${fit(id, draw())}</svg>\n`;
  const bytes = Buffer.byteLength(svg, "utf8");
  writeFileSync(join(OUT, `${id}.svg`), svg, "utf8");
  if (bytes > MAX_BYTES) tooBig = true;
  console.log(`${id.padEnd(9)} ${String(bytes).padStart(5)} B${bytes > MAX_BYTES ? "  OVER 8 KB" : ""}`);
}
if (tooBig) process.exit(1);
