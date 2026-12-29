// Pilot illustrations, variant B "soft volumetric": gradients, matte surfaces, no outlines.
// Deterministic: same input, byte-identical output.
// Run: node scripts/draw-pilot-art-b.mjs [outDir]   (default assets/pilot-art/b)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = process.argv[2]
  ? resolve(process.argv[2])
  : join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'pilot-art', 'b');

/* ---------- helpers ---------- */
const r1 = (v) => Math.round(v * 10) / 10;
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
const poly = (points) => `M${points.map(pt).join('L')}Z`;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Closed or open smooth curve through points (Catmull-Rom converted to cubic Bezier). */
function smooth(points, closed = false) {
  const count = points.length;
  const at = (i) => (closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))]);
  let d = `M${pt(points[0])}`;
  for (let i = 0; i < (closed ? count : count - 1); i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return closed ? `${d}Z` : d;
}

/** Filled ribbon along a polyline; `width(t)` is the full width at position 0..1. */
function ribbon(points, width) {
  const side = (k) =>
    points.map((p, i) => {
      const a = points[Math.max(0, i - 1)];
      const b = points[Math.min(points.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = width(i / (points.length - 1)) * k;
      return [p[0] - ((b[1] - a[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w];
    });
  return poly([...side(0.5), ...side(-0.5).reverse()]);
}

/** Points on a cubic curve. */
const curve = ([a, b, c, d], steps = 10) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]);
  });
const swell = (w) => (t) => w * (0.12 + 0.88 * Math.sin(Math.PI * t));

const stops = (list) =>
  list
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`)
    .join('');

// Linear gradient in canvas coordinates.
const lin = (id, x1, y1, x2, y2, list) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(list)}</linearGradient>`;

// Radial gradient in canvas coordinates.
const rad = (id, cx, cy, r, list) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;

// Radial gradient relative to the shape's box (becomes elliptical on ellipses).
const soft = (id, color, alpha) =>
  `<radialGradient id="${id}">${stops([[0, color, alpha], [0.55, color, Math.round(alpha * 550) / 1000], [1, color, 0]])}</radialGradient>`;

const ell = (cx, cy, rx, ry, fill, extra = '') =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${extra}/>`;

const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;

const line = (d, color, width, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${opacity === 1 ? '' : ` opacity="${opacity}"`}/>`;

const use = (id, fill = '', extra = '') => `<use href="#${id}"${fill ? ` fill="${fill}"` : ''}${extra}/>`;

/* ---------- shared light and support: identical in all ten files ---------- */
// Light comes from the upper left, so the support shadow leans to the lower right.
const SHADOW_DEFS = soft('sd', '#1b3226', 0.34);
// Shared highlight and contact shade, written only into the files that use them.
const SHARED = { hl: soft('hl', '#ffffff', 0.85), ao: soft('ao', '#1b3226', 0.4) };
const SHADOW = ell(126, 204, 100, 15, 'url(#sd)') + ell(122, 203, 70, 7, 'url(#sd)');

const gloss = (cx, cy, rx, ry, angle = 0, opacity = 0.5) =>
  ell(cx, cy, rx, ry, 'url(#hl)', ` opacity="${opacity}" transform="rotate(${angle} ${cx} ${cy})"`);

/* ---------- 1. chicken: one raw breast fillet with the small fillet along its edge ---------- */
function chicken() {
  const angle = (24 * Math.PI) / 180;
  // drop = cut thickness below the top face; it thins out towards the tail so there is one tip only
  const at = (points, drop = 0) =>
    points.map(([x, y]) => [
      128 + 1.11 * (x * Math.cos(angle) - y * Math.sin(angle)),
      139 + drop * Math.min(1, Math.max(0.1, (90 - x) / 80)) + 1.11 * (x * Math.sin(angle) + y * Math.cos(angle)),
    ]);
  const breast = [
    [-95, -2], [-88, -38], [-64, -60], [-32, -64], [-2, -54], [28, -37], [56, -20], [84, -5], [101, 11],
    [99, 18], [84, 21], [56, 20], [24, 24], [-10, 30], [-44, 33], [-76, 31], [-92, 18],
  ];
  const tender = [
    [-88, 33], [-72, 24], [-42, 22], [-8, 24], [22, 20], [50, 14], [70, 14], [58, 28], [32, 42], [0, 52],
    [-34, 56], [-68, 50],
  ];
  const along = (c, w) => ribbon(curve(at(c), 9), swell(w));
  const defs =
    lin('a', 60, 60, 190, 190, [[0, '#fbe2d5'], [0.45, '#f1c4b2'], [1, '#d99e8d']]) +
    lin('b', 50, 130, 190, 205, [[0, '#fbded0'], [0.55, '#edbca9'], [1, '#d29685']]);
  const body =
    path(smooth(at(breast, 14), true), '#c98d7d') +
    path(smooth(at(tender, 10), true), '#bd8172') +
    path(smooth(at(breast), true), 'url(#a)') +
    path(along([[-50, 16], [4, 24], [48, 4], [94, 12]], 18), '#c98876', ' opacity=".4"') +
    path(smooth(at(tender), true), 'url(#b)') +
    path(along([[-84, 27], [-34, 14], [20, 30], [76, 12]], 8), '#bf8272', ' opacity=".85"') +
    path(along([[-72, 32], [-34, 24], [12, 34], [52, 21]], 6), '#fff0e8', ' opacity=".8"') +
    // matte light from the upper left, then a few muscle fibres at the thick end
    path(along([[-82, -20], [-74, -50], [-46, -60], [-10, -46]], 17), '#fff1ea', ' opacity=".6"') +
    path(along([[-76, -5], [-62, -15], [-48, -16], [-32, -12]], 3.6), '#d99b89', ' opacity=".75"') +
    path(along([[-74, 10], [-60, 3], [-46, 2], [-32, 6]], 3.6), '#d99b89', ' opacity=".75"');
  return [defs, body];
}

/* ---------- 2. egg: whole brown egg and a halved boiled egg ---------- */
function egg() {
  const whole = 'M94 34C128 34 156 94 156 138C156 180 130 204 94 204C58 204 32 180 32 138C32 94 60 34 94 34Z';
  const face = 'M164 100C190 100 212 138 212 164C212 190 192 205 164 205C136 205 116 190 116 164C116 138 138 100 164 100Z';
  const rnd = rng(7);
  let dots = '';
  for (let i = 0; i < 22; i += 1) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    dots += `<circle cx="${r1(100 + Math.cos(a) * d * 46)}" cy="${r1(130 + Math.sin(a) * d * 62)}" r="${r1(0.8 + rnd())}"/>`;
  }
  const defs =
    rad('a', 70, 84, 150, [[0, '#fce8cb'], [0.35, '#eec593'], [0.72, '#cf9b69'], [1, '#a5714a']]) +
    lin('b', 140, 112, 210, 208, [[0, '#ffffff'], [0.55, '#f6f4ea'], [1, '#d9d8cb']]) +
    lin('c', 190, 110, 222, 200, [[0, '#e3e2d5'], [1, '#aeb3a4']]) +
    rad('y', 154, 156, 44, [[0, '#ffdd6e'], [0.5, '#f8b326'], [1, '#d97f10']]) +
    `<path id="p" d="${whole}"/><path id="q" d="${face}"/>`;
  const body =
    use('p', 'url(#a)') +
    `<g fill="#96603a" opacity=".32">${dots}</g>` +
    gloss(70, 82, 18, 32, 24, 0.65) +
    line('M126 186C138 176 146 164 149 150', '#f1cc9e', 4, 0.55) +
    // contact shade where the half leans against the whole egg
    ell(130, 168, 26, 50, 'url(#ao)', ' opacity=".75" transform="rotate(10 130 168)"') +
    `<g transform="rotate(10 164 164)">` +
    use('q', 'url(#c)', ' transform="translate(9 -3)"') +
    use('q', 'url(#b)') +
    ell(164, 165, 31, 31, '#e6e0c6') +
    ell(163, 164, 28.5, 28.5, 'url(#y)') +
    gloss(153, 153, 11, 8, -35, 0.6) +
    `</g>`;
  return [defs, body];
}

/* ---------- 3. salmon: a portion with a straight cut, thinning towards the belly ---------- */
function salmon() {
  const top = 'M24 94L66 50Q73 44 84 44L138 42C178 44 208 76 222 104Q227 113 218 117C196 129 168 142 144 146C114 144 84 138 58 130Z';
  const cut = 'M24 94L58 130V187Q57 191 52 187L27 153Q24 149 24 143Z';
  const front = 'M58 130C84 138 114 144 144 146C168 142 196 129 222 111V118C200 146 178 174 154 194Q148 199 140 198C110 197 82 193 58 187Z';
  const defs =
    lin('a', 60, 48, 170, 160, [[0, '#fba583'], [0.5, '#f4825c'], [1, '#e26845']]) +
    lin('b', 70, 135, 190, 195, [[0, '#dc6a48'], [1, '#b34a2f']]) +
    lin('c', 24, 100, 58, 185, [[0, '#f08c6a'], [1, '#cc5c3d']]) +
    `<path id="p" d="${top}"/><path id="q" d="${front}"/><clipPath id="k">${use('p')}</clipPath><clipPath id="j">${use('q')}</clipPath>`;
  // chevron of fat: back edge, apex, front edge; the same front point carries on down the cut side
  let onTop = '';
  let onFront = '';
  for (const [back, apex, foot, w] of [
    [[72, 36], [95, 88], [76, 134], 5.6],
    [[104, 34], [130, 86], [103, 141], 7],
    [[138, 34], [164, 84], [135, 146], 6.4],
    [[168, 44], [190, 86], [170, 139], 6],
    [[198, 66], [208, 98], [198, 127], 4.6],
  ]) {
    const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const chevron = [back, mid(back, apex, 0.72), mid(mid(back, apex, 0.9), mid(foot, apex, 0.9), 0.5), mid(foot, apex, 0.72), foot];
    onTop += path(ribbon(chevron, () => w), '#ffd6c2') + path(ribbon(chevron, () => w * 0.36), '#fff1e9');
    onFront += path(ribbon([foot, [foot[0] - 9, foot[1] + 24], [foot[0] - 13, foot[1] + 60]], () => w * 0.8), '#f2a98c');
  }
  const body =
    use('q', 'url(#b)') +
    path(cut, 'url(#c)') +
    path('M26 112C36 122 46 134 56 144L56 148C44 138 34 126 26 118ZM27 134C36 146 46 160 55 170L55 174C44 162 34 148 27 140Z', '#f9b69c', ' opacity=".75"') +
    `<g clip-path="url(#j)">${onFront}` +
    // narrow silver skin along the bottom of the front side only
    path('M50 174C80 182 112 188 142 188Q150 189 156 184C178 166 200 142 228 106V122L156 206L50 196Z', '#8fa2a6') +
    path('M50 181C80 189 112 195 144 195Q152 196 158 190C180 172 202 148 228 114V124L158 210L50 200Z', '#57696f') +
    `</g>` +
    use('p', 'url(#a)') +
    `<g clip-path="url(#k)">${onTop}</g>` +
    // lit edge between the flat top and the sides
    line('M25 95L58 130C86 138 114 144 144 146C170 141 196 129 219 116', '#ffc3a8', 3, 0.85);
  return [defs, body];
}

/* ---------- 4. milk: bottle and glass, warm cream milk with a darker surface edge ---------- */
function milk() {
  const bottle = 'M66 40L102 40L102 62C102 76 126 82 126 106L126 188C126 198 118 204 108 204L60 204C50 204 42 198 42 188L42 106C42 82 66 76 66 62Z';
  const tumbler = 'M126 100L200 100L190 195C189 201 184 204 178 204L148 204C142 204 137 201 136 195Z';
  const fill = 'M130.6 126L195.4 126L188.5 193C187.5 197 183.5 199 178 199L148 199C142.5 199 138.5 197 137.5 193Z';
  const defs =
    lin('a', 42, 0, 126, 0, [[0, '#d9cda9'], [0.2, '#fffdf5'], [0.52, '#f6f0df'], [0.86, '#d6c89e'], [1, '#e4d9b8']]) +
    lin('b', 130, 0, 196, 0, [[0, '#e2d7b4'], [0.24, '#fffdf5'], [0.58, '#f6f0df'], [1, '#d3c59b']]) +
    lin('c', 64, 0, 104, 0, [[0, '#3c6b55'], [0.3, '#5c8a72'], [0.62, '#244b3c'], [1, '#19382c']]) +
    lin('d', 42, 0, 126, 0, [[0, '#3f6e58'], [0.25, '#5e8d74'], [0.6, '#2f5a47'], [1, '#1d4032']]) +
    `<path id="p" d="${bottle}"/><path id="q" d="${tumbler}"/><clipPath id="k">${use('p')}</clipPath>`;
  const body =
    use('p', 'url(#a)') +
    // empty glass above the milk in the neck, then the darker surface edge
    `<g clip-path="url(#k)">` +
    path('M40 30H128V55H40Z', '#d3e0da') +
    ell(84, 55, 19, 4.5, '#d2c394') +
    ell(84, 54, 15, 2.4, '#fbf7ea') +
    path('M40 118C62 126 106 126 128 118L128 172C106 180 62 180 40 172Z', 'url(#d)') +
    // cow spots on the label
    path('M54 130C62 126 72 130 70 139C69 146 74 152 64 154C54 156 50 148 54 142C57 137 49 134 54 130ZM92 148C100 143 112 146 111 155C110 162 118 166 108 171C100 174 92 170 93 163C94 157 86 153 92 148ZM103 125C109 122 118 124 116 131C114 137 106 136 104 132C102 129 100 127 103 125Z', '#f6f0df') +
    `</g>` +
    `<rect x="63" y="27" width="42" height="18" rx="5" fill="url(#c)"/>` +
    path('M67 31H101V35H67Z', '#8fb29e', ' opacity=".8"') +
    path('M50 108H56V190H50ZM70 66H75C75 76 66 82 58 92L54 90C62 80 70 76 70 66Z', '#ffffff', ' opacity=".8"') +
    ell(128, 168, 16, 46, 'url(#ao)') +
    // glass: walls, milk, surface edge, rim
    use('q', '#cfdfd8') +
    path('M132 103L194 103L185.5 195C185 199 182 200 178 200L148 200C144 200 141 199 140.5 195Z', '#e6efeb') +
    path(fill, 'url(#b)') +
    ell(163, 126, 32.4, 6.5, '#d8ca9c') +
    ell(163, 125, 28.5, 4.6, '#fbf7ea') +
    path('M126 100Q126 92.5 163 92.5Q200 92.5 200 100Q200 107.500 163 107.5Q126 107.5 126 100ZM131 100Q131 104 163 104Q195 104 195 100Q195 96 163 96Q131 96 131 100Z', '#a9c1b7', ' fill-rule="evenodd"') +
    path('M137 112L142 112L149 192L145 192ZM188 112L190.5 112L186 160L184 160Z', '#ffffff', ' opacity=".9"');
  return [defs, body];
}

/* ---------- 5. yogurt: cup with a crumpled foil lid on the rim, swirl and a light spoon ---------- */
function yogurt() {
  const cup = 'M52 104C54 116 88 126 125 126C162 126 196 116 198 104L184 193C182 201 156 204 125 204C94 204 68 201 66 193Z';
  // half disc of the lid, hinged on the rim; the jitter makes the foil look crumpled
  const jitter = rng(19);
  const lid = (rx, ry, ripple) => {
    const turn = (-20 * Math.PI) / 180;
    return Array.from({ length: 23 }, (_, i) => {
      const t = Math.PI * (0.5 + i / 22);
      const k = (i % 2 ? 1 : 1 - ripple) * (0.98 + jitter() * 0.04);
      const x = Math.cos(t) * rx * k;
      const y = Math.sin(t) * ry * k;
      return [68 + x * Math.cos(turn) - y * Math.sin(turn), 108 + x * Math.sin(turn) + y * Math.cos(turn)];
    });
  };
  const defs =
    lin('a', 54, 0, 198, 0, [[0, '#bac7bd'], [0.2, '#fbfcfa'], [0.5, '#e8ece4'], [0.88, '#a6b5aa'], [1, '#bfcbc1']]) +
    lin('b', 54, 0, 198, 0, [[0, '#4f7f67'], [0.22, '#7ba78f'], [0.55, '#45735d'], [1, '#274b3b']]) +
    lin('c', 20, 90, 60, 134, [[0, '#eef2f1'], [0.5, '#c3cecA'], [1, '#97a6a0']]) +
    rad('d', 106, 80, 100, [[0, '#ffffff'], [0.5, '#f6f1e0'], [1, '#d0c7a8']]) +
    lin('e', 56, 46, 112, 112, [[0, '#b7c4bf'], [0.5, '#94a49d'], [1, '#6d7e76']]) +
    `<path id="p" d="${cup}"/><clipPath id="k">${use('p')}</clipPath>`;
  const body =
    // thin crumpled foil lid, still stuck to the rim on the left: uneven crimp, creases, pull tab
    path('M29 119L12 122Q7 126 11 131Q15 135 20 132L33 128Z', '#a9b6b1') +
    path(poly(lid(53, 27, 0.06)), '#a9b7b1') +
    path(poly(lid(49, 24, 0)), 'url(#c)') +
    path(poly(lid(35, 17, 0)), '#f4f7f6', ' opacity=".85"') +
    path(poly(lid(28, 13, 0)), 'url(#c)') +
    path('M22 108L36 110L46 118L58 119L45 122L36 114Z', '#ffffff', ' opacity=".9"') +
    ell(125, 104, 74, 21, '#b4c2b8') +
    ell(125, 103, 70, 18, '#f2f5f1') +
    ell(125, 106, 65, 14.5, '#ece8d8') +
    path('M66 108C70 90 90 92 102 82C112 74 110 62 128 60C122 68 126 76 142 78C164 80 166 92 180 96C190 100 190 108 184 112C154 124 90 122 66 108Z', 'url(#d)') +
    path('M82 106C98 94 126 98 140 94C151 91 152 84 144 82C158 84 160 96 146 100C128 105 104 100 82 106ZM96 114C122 118 154 112 164 104C158 116 122 122 96 114Z', '#d9d2b9', ' opacity=".8"') +
    // light spoon, handle to the upper left
    ell(111, 107, 18, 6, 'url(#ao)') +
    path(ribbon(curve([[113, 111], [94, 94], [80, 70], [58, 46]]), (t) => 8 + 4 * t * t), 'url(#e)') +
    ell(56, 44, 11, 8.5, 'url(#e)', ' transform="rotate(46 56 44)"') +
    path(ribbon(curve([[104, 100], [90, 87], [80, 70], [62, 50]]), swell(3)), '#ffffff', ' opacity=".85"') +
    path('M98 110C104 102 112 108 118 103C123 101 129 105 130 110C120 116 108 116 98 110Z', '#fbf9f0') +
    use('p', 'url(#a)') +
    `<g clip-path="url(#k)">` +
    path('M50 137C74 153 176 153 202 137L202 181C176 196 74 196 50 181Z', 'url(#b)') +
    `</g>` +
    path('M125 149C145 157 147 175 125 185C103 175 105 157 125 149Z', '#ffffff') +
    path('M123.8 155H126.2V183H123.8Z', '#4f7f67') +
    path('M52 104C54 116 88 126 125 126C162 126 196 116 198 104L197.4 109C190 122 160 131 125 131C90 131 60 122 52.6 109Z', '#e9eeea') +
    path('M70 134L78 136L84 190L76 188Z', '#ffffff', ' opacity=".8"');
  return [defs, body];
}

/* ---------- 6. apple ---------- */
function apple() {
  const fruit = 'M120 66C102 50 68 50 50 74C32 100 37 146 58 175C72 196 89 207 104 205C112 203 115 199 120 199C125 199 128 203 136 205C151 207 168 196 182 175C203 146 208 100 190 74C172 50 138 50 120 66Z';
  const defs =
    rad('a', 90, 90, 140, [[0, '#ee7c62'], [0.3, '#d9503f'], [0.7, '#b93336'], [1, '#8a2229']]) +
    soft('y', '#f4d85a', 0.85) +
    lin('s', 112, 30, 134, 72, [[0, '#9a7449'], [1, '#5b3d27']]) +
    lin('l', 128, 26, 178, 62, [[0, '#a9cd68'], [0.5, '#6e9a45'], [1, '#3f6b32']]) +
    `<path id="p" d="${fruit}"/><clipPath id="k">${use('p')}</clipPath>`;
  const body =
    use('p', 'url(#a)') +
    `<g clip-path="url(#k)">` +
    // yellow-red flush high on the lit side
    ell(88, 86, 46, 34, 'url(#y)', ' transform="rotate(-28 88 86)"') +
    line('M62 190C92 214 156 212 190 164', '#e4735f', 7, 0.3) +
    `</g>` +
    ell(120, 69, 25, 8, 'url(#ao)') +
    ell(120, 68, 13, 4.5, '#7f2325', ' opacity=".7"') +
    line('M119 70C118 54 121 42 130 30', 'url(#s)', 7.5) +
    line('M117 66C117 54 119 45 125 36', '#c6a073', 2, 0.9) +
    path('M126 50C134 26 160 18 188 28C176 52 150 62 126 50Z', 'url(#l)') +
    line('M129 49C146 42 162 36 180 31', '#d8ebb0', 2, 0.85) +
    gloss(76, 100, 17, 27, 32, 0.6);
  return [defs, body];
}

/* ---------- 7. banana: bunch of three ---------- */
function banana() {
  // back, middle, front: each a curved, faceted fruit
  const b3 = 'M58 62C92 78 124 70 144 54C160 42 170 34 178 24L192 30C194 40 192 48 188 54C172 92 142 114 108 116C80 118 56 102 46 80Z';
  const b2 = 'M50 68C74 108 110 124 148 116C174 110 192 98 208 80L220 90C220 102 216 110 208 120C188 150 154 162 120 158C82 154 50 128 36 88Z';
  const b1 = 'M42 74C54 122 88 156 130 160C162 163 188 154 208 138L222 148C220 160 214 168 204 176C180 198 148 208 112 202C62 194 30 150 28 90Z';
  const defs =
    lin('a', 70, 50, 170, 118, [[0, '#f0d061'], [0.5, '#dcaa37'], [1, '#b08020']]) +
    lin('b', 80, 86, 156, 168, [[0, '#fbde7c'], [0.5, '#eab93a'], [1, '#bf8a20']]) +
    lin('c', 74, 112, 140, 210, [[0, '#fdea9c'], [0.45, '#f4cc52'], [1, '#ca9529']]) +
    lin('s', 26, 56, 64, 90, [[0, '#a9a657'], [0.55, '#8a7a34'], [1, '#5f4c24']]) +
    `<path id="p" d="${b3}"/><path id="q" d="${b2}"/><path id="t" d="${b1}"/><clipPath id="j">${use('q')}</clipPath><clipPath id="k">${use('t')}</clipPath><clipPath id="i">${use('p')}</clipPath>`;
  const body =
    use('p', 'url(#a)') +
    `<g clip-path="url(#i)">` +
    line('M54 72C86 98 130 94 186 40', '#fbe384', 5, 0.7) +
    use('q', '#7a560c', ' opacity=".22" transform="translate(2 -8)"') +
    `</g>` +
    use('q', 'url(#b)') +
    `<g clip-path="url(#j)">` +
    line('M44 82C66 122 108 142 150 136C180 131 200 116 218 94', '#ffe88e', 6, 0.75) +
    line('M42 92C62 140 116 170 170 148', '#b98218', 9, 0.35) +
    use('t', '#7a560c', ' opacity=".25" transform="translate(3 -9)"') +
    `</g>` +
    use('t', 'url(#c)') +
    `<g clip-path="url(#k)">` +
    // lower facet in shade, upper ridge in light
    path('M26 112C40 166 76 196 118 198C158 200 196 184 224 154L224 214L20 214Z', '#b98418', ' opacity=".42"') +
    line('M34 90C46 146 84 180 128 181C164 182 190 172 214 152', '#fff3ad', 6, 0.7) +
    `</g>` +
    // tips
    path('M208 137L222 147C223 151 222 154 220 157C213 152 208 147 204 141Z', '#6f5326') +
    path('M208 80L220 90C221 93 220 96 219 98C212 94 208 89 204 84Z', '#6f5326') +
    path('M178 24L192 30C192 33 192 36 191 38C184 36 180 32 174 30Z', '#6f5326') +
    // shared stem
    path('M36 58L24 40C27 33 39 32 43 38L52 52C60 54 68 60 70 66L58 74C52 80 46 86 38 92C32 92 28 90 27 84C27 74 30 64 36 58Z', 'url(#s)') +
    path('M24 40C27 33 39 32 43 38C38 43 30 44 24 40Z', '#4a3a1d') +
    line('M36 45L44 58C50 62 55 64 62 65', '#cbc77e', 2.6, 0.85) +
    line('M34 66C40 68 44 74 45 80', '#5f4c24', 1.8, 0.7);
  return [defs, body];
}

/* ---------- 8. broccoli ---------- */
// Scalloped floret outline: arcs bulging out from points on an ellipse.
function floret(cx, cy, rx, ry, n, phase) {
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    const a = phase + (i / n) * Math.PI * 2;
    pts.push([r1(cx + Math.cos(a) * rx), r1(cy + Math.sin(a) * ry)]);
  }
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i <= n; i += 1) {
    const [x, y] = pts[i % n];
    const [px, py] = pts[i - 1];
    const r = r1(Math.hypot(x - px, y - py) * 0.6);
    d += `A${r} ${r} 0 0 1 ${x} ${y}`;
  }
  return `${d}Z`;
}

function broccoli() {
  const heads = [
    // cx, cy, rx, ry, bumps, phase
    [88, 62, 34, 28, 9, 0.2],
    [146, 58, 34, 28, 9, 0.5],
    [58, 100, 32, 27, 9, 0.9],
    [181, 98, 31, 27, 9, 0.1],
    [118, 84, 37, 30, 10, 0.35],
    [86, 116, 31, 25, 9, 0.6],
    [151, 114, 33, 26, 9, 0]
  ];
  const rnd = rng(11);
  const defs =
    lin('s', 92, 130, 150, 190, [[0, '#dcebb4'], [0.45, '#b4cf82'], [1, '#6f9150']]) +
    soft('v', '#1c4526', 0.6) +
    // one box-relative gradient lights every floret from the upper left
    `<radialGradient id="f" cx=".34" cy=".26" r=".82">${stops([[0, '#9cc460'], [0.42, '#5a9645'], [0.78, '#37703a'], [1, '#22502e']])}</radialGradient>`;
  const stem =
    path('M94 122C102 150 100 180 90 196C94 208 146 208 152 196C140 180 136 152 144 122Z', 'url(#s)') +
    line('M110 150C96 136 84 126 70 118', '#a6c377', 15) +
    line('M128 150C142 134 158 124 172 116', '#8cab62', 15) +
    line('M119 150V104', '#b4cf82', 20) +
    line('M106 148C110 164 108 182 102 196', '#ecf5cf', 4, 0.85) +
    line('M124 162C126 176 128 188 132 198', '#7c9c58', 3, 0.6) +
    line('M110 176C112 184 112 192 110 200', '#8fae68', 2.4, 0.7) +
    ell(120, 138, 46, 16, 'url(#v)');
  let crowns = '';
  heads.forEach(([cx, cy, rx, ry, n, phase], i) => {
    if (i > 1) crowns += ell(cx + 3, cy + 5, rx + 5, ry + 4, 'url(#v)', ' opacity=".75"');
    crowns += path(floret(cx, cy, rx, ry, n, phase), 'url(#f)');
    let light = '';
    let dark = '';
    for (let k = 0; k < 6; k += 1) {
      const a = Math.PI * (0.8 + rnd() * 1.1);
      const d = 0.2 + rnd() * 0.65;
      light += `<circle cx="${r1(cx + Math.cos(a) * rx * d)}" cy="${r1(cy + Math.sin(a) * ry * d)}" r="${r1(2.4 + rnd() * 1.8)}"/>`;
    }
    for (let k = 0; k < 4; k += 1) {
      const a = Math.PI * (-0.15 + rnd() * 0.9);
      const d = 0.3 + rnd() * 0.55;
      dark += `<circle cx="${r1(cx + Math.cos(a) * rx * d)}" cy="${r1(cy + Math.sin(a) * ry * d)}" r="${r1(2 + rnd() * 1.6)}"/>`;
    }
    crowns += `<g fill="#b9da80" opacity=".6">${light}</g><g fill="#1d4527" opacity=".4">${dark}</g>`;
  });
  return [defs, stem + crowns];
}

/* ---------- 9. oats: wooden bowl, large flat flakes and a sturdy oat panicle ---------- */
function oats() {
  const rnd = rng(23);
  // flakes are told apart by tone only: each has its own face colour and a darker underside
  const flake = (id, rx, ry, notch) => {
    const points = Array.from({ length: 15 }, (_, i) => {
      const a = (i / 15) * Math.PI * 2;
      const k = i === notch ? 0.76 : 0.9 + rnd() * 0.18;
      return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
    });
    const d = poly(points);
    return `<g id="${id}"><path d="${d}" fill="#a8854a" transform="translate(1 2.6)"/><path d="${d}"/><path d="M-9 3Q-2 7 9 1Q-1 4-9 3Z" fill="#c9a96b"/></g>`;
  };
  const put = ([id, x, y, angle, scale, tone]) =>
    use(id, `url(#${tone})`, ` transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})"`);
  const tone = (id, from, to) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">${stops([[0, from], [1, to]])}</linearGradient>`;
  const defs =
    lin('a', 60, 140, 190, 214, [[0, '#dcae78'], [0.45, '#bd8753'], [1, '#754a29']]) +
    lin('c', 20, 44, 84, 120, [[0, '#dfb651'], [1, '#94701f']]) +
    tone('x', '#fffaea', '#f0ddab') + tone('y', '#f6e5b8', '#dfc281') + tone('z', '#ebd397', '#cbaa66') +
    flake('f', 19, 12.5, 3) + flake('g', 17, 14, 10) + flake('h', 21, 11, 7) +
    `<path id="s" d="M0 0C9 5 11 20 1 34C-10 22-9 8 0 0Z"/>`;
  const spikelet = (x, y, angle) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(.92)">${use('s', 'url(#c)')}<path d="M0 3L2 28L-1 28Z" fill="#fbe9ac"/></g>`;
  const branch = (c, w) => path(ribbon(curve(c, 10), () => w), '#a8853a');
  const ear =
    branch([[78, 150], [50, 124], [42, 94], [52, 62]], 6) +
    branch([[47, 108], [40, 86], [28, 82], [24, 92]], 4.4) +
    branch([[46, 94], [56, 68], [74, 64], [78, 74]], 4.4) +
    spikelet(52, 63, 202) +
    spikelet(24, 90, 16) +
    spikelet(78, 72, -18);
  const body =
    ear +
    ell(130, 138, 80, 21, '#dfb581') +
    ell(130, 139, 73, 17, '#85582f') +
    path('M58 140C62 112 94 90 130 88C164 88 196 110 202 140C172 160 88 160 58 140Z', '#caa968') +
    [
      ['h', 128, 96, -10, 1.05, 'x'], ['f', 101, 109, -30, 1.05, 'y'], ['g', 155, 108, 24, 1, 'z'],
      ['f', 128, 117, 16, 1.2, 'x'], ['h', 82, 126, 22, 0.95, 'z'], ['g', 104, 131, -10, 1.15, 'y'],
      ['h', 177, 128, -26, 1, 'y'], ['f', 153, 130, 38, 0.95, 'x'], ['g', 72, 143, -18, 0.85, 'x'],
      ['f', 127, 143, -24, 1.2, 'y'], ['g', 165, 145, 8, 1.05, 'z'], ['h', 94, 146, 26, 1, 'x'],
    ].map(put).join('') +
    path('M48 138C50 160 86 162 130 162C174 162 210 160 212 138C210 180 174 204 130 204C86 204 50 180 48 138Z', 'url(#a)') +
    path('M48 138C54 154 86 163 130 163C174 163 206 154 212 138L211 146C202 160 172 170 130 170C88 170 58 160 49 146Z', '#efcd9b') +
    line('M66 178C98 192 160 192 194 176', '#8a5a33', 2.2, 0.55) +
    line('M62 166C76 172 92 175 106 176', '#ecc793', 2.2, 0.6) +
    gloss(78, 174, 18, 12, -20, 0.4) +
    // two flakes beside the bowl, on the ground line
    [['f', 34, 189, -10, 0.95, 'y'], ['h', 58, 191, 20, 0.85, 'x']].map(put).join('');
  return [defs, body];
}

/* ---------- 10. rice: dry long grains heaped in one dark bowl ---------- */
function rice() {
  const rnd = rng(31);
  const grain = (x, y, angle) => `<use href="#g" transform="translate(${r1(x)} ${r1(y)}) rotate(${Math.round(angle)})"/>`;
  const defs =
    lin('a', 40, 136, 196, 208, [[0, '#6a9d83'], [0.4, '#38664f'], [1, '#173527']]) +
    lin('b', 60, 66, 190, 150, [[0, '#f6f1df'], [1, '#cfc4a0']]) +
    `<g id="g"><ellipse cx="1" cy="2" rx="9" ry="3" fill="#a89a72"/><ellipse rx="9" ry="3" fill="#fffef6"/></g>`;
  let grains = '';
  // grains along the outline keep the heap from looking like flour
  for (const [x, y, a] of [
    [52, 124, -52], [62, 111, -46], [72, 97, -54], [82, 84, -38], [93, 74, -46], [106, 66, -12], [120, 63, 8],
    [134, 67, 26], [147, 75, 48], [157, 85, 36], [167, 98, 56], [177, 111, 42], [188, 124, 50],
  ]) {
    grains += grain(x, y, a);
  }
  for (const [y, from, to] of [[82, 108, 134], [95, 90, 152], [108, 82, 164], [121, 68, 176], [134, 62, 180], [144, 90, 150]]) {
    for (let x = from; x <= to; x += 17) grains += grain(x + (rnd() - 0.5) * 7, y + (rnd() - 0.5) * 5, (rnd() - 0.5) * 130);
  }
  const body =
    ell(120, 134, 88, 21, '#12281e') +
    path('M42 134C58 112 82 66 119 64C154 64 182 110 198 134C180 148 150 152 120 152C90 152 60 148 42 134Z', 'url(#b)') +
    grains +
    path('M32 134C36 150 74 160 120 160C166 160 204 150 208 134C207 166 188 188 160 196C150 202 136 204 120 204C104 204 90 202 80 196C52 188 33 166 32 134Z', 'url(#a)') +
    path('M32 134C36 150 74 160 120 160C166 160 204 150 208 134L207 142C198 156 162 167 120 167C78 167 42 156 33 142Z', '#8fb8a3', ' opacity=".85"') +
    path('M45 160C50 174 64 187 82 192C72 181 64 170 60 162Z', '#a9cdba', ' opacity=".7"') +
    [[46, 187, -20], [60, 194, 24], [76, 194, 62], [170, 196, -34], [188, 189, 18]].map(([x, y, a]) => grain(x, y, a)).join('');
  return [defs, body];
}

/* ---------- output ---------- */
// [scale, dx, dy] per object: scaling is anchored on the ground line (120, 204).
const FIT = {
  chicken: [1, 0, 0],
  egg: [1, -1, -1],
  salmon: [1, -4, 4],
  milk: [1, 0, -1],
  yogurt: [1, 5, 0],
  apple: [0.97, 0, -1],
  banana: [1, -5, 0],
  broccoli: [0.95, 0, -1],
  oats: [1, -2, -1],
  rice: [1, 0, 0],
};
const fit = (id, body) => {
  const [k, dx, dy] = FIT[id];
  return `<g transform="matrix(${k} 0 0 ${k} ${r1(120 * (1 - k) + dx)} ${r1(204 * (1 - k) + dy)})">${body}</g>`;
};

const svg = (id, label, [defs, body]) => {
  const shared = Object.entries(SHARED)
    .filter(([name]) => body.includes(`url(#${name})`))
    .map(([, gradient]) => gradient)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 240 240" role="img" aria-label="${label}"><title>${label}</title><defs>${SHADOW_DEFS}${shared}${defs}</defs>${SHADOW}${fit(id, body)}</svg>\n`;
};

const PRODUCTS = [
  ['chicken', 'Куриная грудка', chicken],
  ['egg', 'Яйцо куриное', egg],
  ['salmon', 'Лосось', salmon],
  ['milk', 'Молоко 3,5 %', milk],
  ['yogurt', 'Йогурт натуральный', yogurt],
  ['apple', 'Яблоко', apple],
  ['banana', 'Банан', banana],
  ['broccoli', 'Брокколи', broccoli],
  ['oats', 'Овсяные хлопья', oats],
  ['rice', 'Рис белый, сухой', rice],
];

mkdirSync(OUT, { recursive: true });
let failed = 0;
for (const [id, label, draw] of PRODUCTS) {
  const source = svg(id, label, draw());
  const bytes = Buffer.byteLength(source);
  writeFileSync(join(OUT, `${id}.svg`), source);
  const ok = bytes <= 8192;
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'BIG '} ${id.padEnd(9)} ${bytes} B`);
}
process.exitCode = failed ? 1 : 0;
