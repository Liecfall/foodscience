#!/usr/bin/env node
/* Draws the simple SVG illustrations for the products in data/usda-additions.json.
   Output: assets/melora-soft-vector/products/usda-<fdcId>.svg (256x256, same shadow as the Soft Vector set).
   Deterministic: no randomness beyond a fixed seed, so a rerun gives identical files. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const list = JSON.parse(fs.readFileSync(path.join(root, "data/usda-additions.json"), "utf8")).products;

let seed = 7;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const n = v => +v.toFixed(1);
const E = (cx, cy, rx, ry, fill, extra = "") => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const C = (cx, cy, r, fill, extra = "") => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const P = (d, fill, extra = "") => `<path d="${d}" fill="${fill}" ${extra}/>`;
const L = (d, stroke, w = 3, extra = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const R = (x, y, w, h, rx, fill, extra = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
const G = (t, inner) => `<g transform="${t}">${inner}</g>`;
const shine = (cx, cy, rx, ry, rot = -25) => E(cx, cy, rx, ry, "#fff", `opacity="0.32" transform="rotate(${rot} ${cx} ${cy})"`);
const scatter = (cx, cy, r, count, make) => Array.from({ length: count }, () => {
  const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
  return make(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
}).join("");

function slice(cx, cy, r, rim, face, deco) {
  return C(cx, cy, r, rim) + C(cx, cy, r - 5, face) + deco(cx, cy, r - 8) + shine(cx - r * 0.3, cy - r * 0.38, r * 0.3, r * 0.12);
}
const twoSlices = (rim, face, deco) => slice(138, 108, 52, rim, face, deco) + slice(106, 130, 58, rim, face, deco);

function wedge(face, top, rind, holes = "") {
  return P("M38 180 H208 V134 L38 156 Z", face) + P("M38 156 L208 134 L194 108 L22 132 Z", top) + R(38, 172, 170, 8, 3, rind, 'opacity="0.55"') + holes;
}
function glass(liquid, level, extra = "") {
  const xl = y => 78 + 10 * (y - 56) / 128, xr = y => 162 - 10 * (y - 56) / 128;
  return P("M78 56 H162 L152 184 Q152 193 143 193 H97 Q88 193 88 184 Z", "#dce9ef", 'opacity="0.7"')
    + P(`M${n(xl(level))} ${level} H${n(xr(level))} L152 184 Q152 193 143 193 H97 Q88 193 88 184 Z`, liquid)
    + E(120, level, (xr(level) - xl(level)) / 2, 4, "#fff", 'opacity="0.35"')
    + R(88, 66, 7, 100, 3.5, "#fff", 'opacity="0.35"') + extra
    + L("M78 56 H162 L152 184 Q152 193 143 193 H97 Q88 193 88 184 Z", "#b4c8d2", 2.5);
}
function wineGlass(liquid) {
  const bowl = "M86 50 H154 Q160 112 120 122 Q80 112 86 50 Z";
  return `<clipPath id="b">${P(bowl, "#000")}</clipPath>` + P(bowl, "#e6f0f4", 'opacity="0.75"')
    + `<g clip-path="url(#b)">${R(80, 84, 80, 44, 0, liquid)}${E(120, 84, 40, 5, "#fff", 'opacity="0.3"')}</g>`
    + L(bowl, "#b4c8d2", 2.5) + R(117.5, 120, 5, 58, 2, "#cfdde4") + E(120, 182, 30, 7, "#cfdde4") + R(94, 58, 6, 38, 3, "#fff", 'opacity="0.4"');
}
function fish(back, belly, fin, scaleY, spots = "", scales = false) {
  const body = "M36 118 C58 80 138 74 174 110 L210 86 Q204 118 210 150 L174 126 C138 166 58 160 36 118Z";
  return G(`translate(0 ${n(120 * (1 - scaleY))}) scale(1 ${scaleY})`,
    P("M96 84 Q118 56 150 90Z", fin) + P("M104 150 Q120 176 142 142Z", fin) + P(body, back)
    + P("M44 124 C70 152 140 154 172 126 C140 142 70 142 44 124Z", belly, 'opacity="0.9"')
    + (scales ? Array.from({ length: 12 }, (_, i) => L(`M${78 + (i % 4) * 22} ${96 + Math.floor(i / 4) * 17} q10 8 0 16`, "#fff", 2, 'opacity="0.35"')).join("") : "")
    + spots + C(66, 108, 5.5, "#fff") + C(67, 108, 3, "#27323a") + L("M92 96 Q86 118 94 140", "#000", 2, 'opacity="0.12"'));
}
function drumstick(meat, dark, rot) {
  return G(`rotate(${rot} 120 118)`,
    R(130, 99, 66, 14, 7, "#f3ead8") + C(200, 96, 9, "#f3ead8") + C(200, 117, 9, "#f3ead8")
    + P("M30 104 C28 60 108 50 138 84 C152 100 152 114 138 126 C110 154 32 148 30 104Z", meat)
    + P("M40 100 C44 70 100 62 124 86", "none", `stroke="${dark}" stroke-width="3" stroke-linecap="round" opacity="0.5"`)
    + shine(78, 82, 24, 9, -12));
}
function lobe(fill, dark, light) {
  return P("M46 124 C40 80 86 56 128 66 C176 76 198 100 190 132 C182 164 140 180 106 176 C70 172 50 154 46 124Z", fill)
    + L("M128 66 C118 96 122 128 144 150", dark, 4, 'opacity="0.55"')
    + L("M70 108 C90 100 104 110 112 126", dark, 3, 'opacity="0.4"') + shine(86, 92, 26, 9, -20)
    + E(158, 132, 12, 5, light, 'opacity="0.55" transform="rotate(-30 158 132)"');
}
function leaf(x, y, rot, s, fill) { return G(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, P("M0 0 C12 -16 34 -16 44 0 C34 16 12 16 0 0Z", fill)); }
function mushroom(x, y, s, cap, stem, gills) {
  return G(`translate(${x} ${y}) scale(${s})`,
    P("M-16 40 Q-12 6 -26 -8 L26 -8 Q12 6 16 40 Q0 46 -16 40Z", stem)
    + P("M-52 -6 Q0 -62 52 -6 Q34 12 0 12 Q-34 12 -52 -6Z", cap)
    + [-30, -15, 0, 15, 30].map(i => L(`M${i} 6 L${i * 0.5} -8`, gills, 2, 'opacity="0.55"')).join("")
    + shine(-14, -22, 16, 5, -15));
}

const icons = {
  "slice-pink": () => twoSlices("#cd8f8a", "#eeb0a9", (cx, cy, r) => scatter(cx, cy, r - 6, 9, (x, y) => C(x, y, 2.2 + rnd() * 1.6, "#f9dcd5"))),
  "slice-salami": () => twoSlices("#74292c", "#a8323a", (cx, cy, r) => scatter(cx, cy, r - 6, 16, (x, y) => C(x, y, 2 + rnd() * 2, "#f1dccb"))),
  "slice-mortadella": () => twoSlices("#d38f8c", "#f1b4b0", (cx, cy, r) => scatter(cx, cy, r - 8, 7, (x, y) => R(x - 4, y - 4, 8, 8, 2, "#fff6ee")) + scatter(cx, cy, r - 6, 8, (x, y) => C(x, y, 1.6, "#5a3a3a")) + scatter(cx, cy, r - 8, 3, (x, y) => C(x, y, 2.6, "#8aa65a"))),
  "slice-liver": () => twoSlices("#6e5446", "#b59c8d", (cx, cy, r) => scatter(cx, cy, r - 6, 14, (x, y) => C(x, y, 1.8 + rnd() * 1.6, "#d8c6b9"))),
  "ham": () => G("rotate(-8 120 120) translate(-8 -16)", P("M44 96 Q70 70 120 78 Q170 70 196 100 Q204 140 170 160 Q120 176 70 162 Q36 140 44 96Z", "#e99b94")) +
    P("M44 106 Q70 80 120 88 Q170 80 196 110 Q204 148 170 168 Q120 184 70 170 Q36 150 44 106Z", "#f2aaa2") + L("M46 110 Q70 84 120 92 Q170 84 194 112", "#fbe3dc", 5, 'opacity="0.9"') +
    L("M76 120 Q110 108 130 142", "#e08d87", 3) + L("M134 104 Q150 132 170 140", "#e08d87", 3) + shine(92, 112, 26, 8),
  "turkey-slices": () => G("rotate(-8 120 120) translate(-8 -16)", P("M44 96 Q70 70 120 78 Q170 70 196 100 Q204 140 170 160 Q120 176 70 162 Q36 140 44 96Z", "#e3b79a")) +
    P("M44 106 Q70 80 120 88 Q170 80 196 110 Q204 148 170 168 Q120 184 70 170 Q36 150 44 106Z", "#f0d0b8") + L("M46 110 Q70 84 120 92 Q170 84 194 112", "#fbeede", 5) +
    L("M80 124 Q112 110 128 144", "#dcb094", 3) + L("M138 106 Q152 130 168 138", "#dcb094", 3) + shine(92, 112, 26, 8),
  "bacon": () => `<clipPath id="s1">${P("M34 80 Q80 60 120 82 T206 74 L214 112 Q170 130 126 112 T40 120Z", "#000")}</clipPath><clipPath id="s2">${P("M30 130 Q76 110 116 132 T202 124 L210 162 Q166 180 122 162 T36 170Z", "#000")}</clipPath>` +
    [["s1", "M34 80 Q80 60 120 82 T206 74 L214 112 Q170 130 126 112 T40 120Z"], ["s2", "M30 130 Q76 110 116 132 T202 124 L210 162 Q166 180 122 162 T36 170Z"]].map(([id, d]) =>
      P(d, "#f1d6b0") + `<g clip-path="url(#${id})">` + [0, 1, 2].map(i => P(`M${30 + i * 62} 60 l26 0 l-30 130 l-26 0Z`, "#b8473a", 'opacity="0.88"')).join("") + `</g>` + L(d, "#8e3126", 2, 'opacity="0.35"')).join(""),
  "lard": () => P("M36 176 H200 V122 H36Z", "#f1e3d5") + P("M36 122 L62 98 H226 L200 122Z", "#fbf4ec") + P("M200 176 L226 152 V98 L200 122Z", "#e5d2bf") + R(36, 122, 164, 9, 0, "#d3ae8c") +
    L("M60 148 H170", "#e5d2bf", 3) + L("M70 164 H150", "#e5d2bf", 3),
  "mince": () => { const d = "M40 182 Q32 128 80 104 Q120 62 164 104 Q212 128 204 182 Q122 194 40 182Z"; return `<clipPath id="m">${P(d, "#000")}</clipPath>` + P(d, "#b94a45") +
    `<g clip-path="url(#m)">` + scatter(122, 142, 58, 40, (x, y) => G(`rotate(${Math.round(rnd() * 180)} ${n(x)} ${n(y)})`, E(x, y, 10, 2.6, rnd() > 0.5 ? "#d9766e" : "#8c3532", 'opacity="0.9"'))) + `</g>` + shine(100, 112, 22, 7); },
  "cubes": () => [[44, 124, 62], [112, 112, 64], [82, 56, 58]].map(([x, y, s], i) => R(x, y, s, s * 0.82, 9, ["#a8453a", "#b24d3f", "#9c3f35"][i]) + P(`M${x} ${y + 9} Q${x} ${y} ${x + 9} ${y} H${x + s - 9} Q${x + s} ${y} ${x + s} ${y + 9} V${y + 14} H${x}Z`, "#cd6a5b") + R(x + 12, y + 28, 18, 5, 2.5, "#f1d3c8", 'opacity="0.75"')).join(""),
  "steak-pale": () => P("M52 120 Q60 70 120 64 Q184 66 190 124 Q186 176 126 182 Q60 184 52 120Z", "#e5a597") + P("M64 120 Q72 80 122 76 Q176 78 180 124 Q176 168 124 172 Q74 174 64 120Z", "#f1c2b5") +
    L("M84 110 Q118 96 150 112", "#fbe6df", 3) + L("M92 142 Q124 128 160 146", "#fbe6df", 3) + shine(96, 94, 24, 8),
  "rabbit": () => drumstick("#d99d86", "#a8654f", 24) + L("M60 104 Q90 96 112 112", "#f3d3c6", 3, 'opacity="0.7"'),
  "drumstick": () => drumstick("#efb59a", "#b8704f", 24),
  "liver": () => lobe("#7d2d2d", "#4b1717", "#c46a62"),
  "chicken-liver": () => G("translate(18 46) scale(0.62)", lobe("#a4493f", "#6a2621", "#d98a7c")) + G("translate(86 82) scale(0.58) rotate(10 120 120)", lobe("#98402f", "#5f2218", "#d98a7c")),
  "squid": () => P("M120 20 L170 70 L138 82Z", "#e2bfbb") + P("M120 20 L70 70 L102 82Z", "#e2bfbb") + P("M120 30 Q154 52 148 112 Q142 132 120 134 Q98 132 92 112 Q86 52 120 30Z", "#f1ddd9") +
    scatter(120, 90, 22, 11, (x, y) => C(x, y, 2.4, "#c27d92", 'opacity="0.7"')) +
    [96, 106, 116, 126, 136, 146].map((x, i) => L(`M${x} 130 q${i % 2 ? -8 : 8} 20 0 32 q${i % 2 ? 8 : -8} 10 ${i % 2 ? -2 : 2} 22`, "#e8c7c2", 7)).join("") + C(108, 118, 4, "#27323a") + C(132, 118, 4, "#27323a") + shine(106, 62, 8, 18, 8),
  "fish-gold": () => fish("#bf9748", "#ecd9a0", "#a9803a", 1.05, "", true),
  "fish-long": () => fish("#778f61", "#dfe3c0", "#5f774c", 0.72, scatter(110, 104, 48, 10, (x, y) => E(x, y, 5, 3, "#d3d89c", 'opacity="0.9"'))),
  "fish-silver": () => fish("#8b9ba7", "#e6edf1", "#6d7f8c", 0.9, L("M60 120 Q110 108 168 120", "#5e707c", 2.5, 'opacity="0.5"')),
  "sour-cream": () => P("M54 110 H186 Q184 172 120 178 Q56 172 54 110Z", "#c5d6e3") + E(120, 110, 66, 15, "#e4edf3") + E(120, 108, 57, 11, "#fffdf3") + P("M96 106 Q120 78 144 106 Q120 114 96 106Z", "#fffdf3") +
    L("M104 98 Q120 90 136 98", "#ece4cf", 2.5) + leaf(122, 86, -30, 0.5, "#5fa04a") + leaf(116, 90, -150, 0.45, "#79b560") + R(70, 130, 8, 30, 4, "#fff", 'opacity="0.4"'),
  "camembert": () => E(120, 150, 72, 30, "#e8d8a6") + R(48, 112, 144, 38, 0, "#e8d8a6") + E(120, 112, 72, 30, "#f6efd2") + E(120, 112, 58, 22, "#fbf6e2", 'opacity="0.9"') +
    scatter(120, 112, 40, 6, (x, y) => C(x, y, 1.6, "#e1d3a3")) + G("translate(150 128) scale(0.34)", wedge("#f1e6bd", "#fbf6e2", "#e8d8a6")),
  "brie": () => wedge("#f3e7b8", "#fbf6e2", "#ffffff", E(96, 160, 5, 3, "#e5d79f") + E(150, 164, 4, 2.5, "#e5d79f")) + L("M38 158 L208 136", "#fffdf3", 5) + L("M208 136 V180", "#fffdf3", 5),
  "edam": () => C(120, 124, 62, "#c8342b") + shine(92, 90, 22, 9) + P("M120 124 L182 124 A62 62 0 0 1 148 180Z", "#f1c35a") + L("M182 124 A62 62 0 0 1 148 180", "#a02720", 6) +
    C(150, 146, 5, "#d9a63f") + C(138, 160, 3.5, "#d9a63f") + C(166, 134, 3, "#d9a63f"),
  "blue-cheese": () => wedge("#f0e6c8", "#faf4e0", "#e3d6ad", scatter(122, 160, 62, 10, (x, y) => E(x, Math.min(Math.max(y, 138), 168), 8, 3.5, "#5e8088", 'opacity="0.85"'))) + scatter(110, 124, 70, 6, (x, y) => E(x, 112 + (y % 18), 7, 2.6, "#5e8088", 'opacity="0.75"')),
  "glass-milk": () => glass("#faf6ea", 84),
  "beer": () => R(66, 70, 92, 118, 12, "#dfeaef", 'opacity="0.7"') + R(70, 84, 84, 100, 8, "#e6a62a") + R(76, 92, 8, 82, 4, "#fff", 'opacity="0.35"') +
    L("M158 96 H182 Q196 96 196 112 V142 Q196 158 182 158 H158", "#cfdbe1", 11) + [[78, 64, 16], [98, 56, 20], [122, 58, 20], [142, 66, 15]].map(([x, y, r]) => C(x, y, r, "#fffaf0")).join("") +
    E(112, 74, 46, 10, "#fffaf0") + scatter(112, 140, 30, 7, (x, y) => C(x, y, 2, "#fff", 'opacity="0.55"')) + L("M66 70 V176 Q66 188 78 188 H146 Q158 188 158 176 V70", "#b4c8d2", 2.5),
  "wine-red": () => wineGlass("#7a1d39"),
  "wine-white": () => wineGlass("#ead98c"),
  "glass-apple": () => glass("#e7b94a", 80) + C(176, 170, 22, "#d6453a") + shine(168, 160, 7, 4) + L("M176 148 q2 -10 8 -14", "#6a4a2a", 3) + leaf(180, 138, -30, 0.35, "#5fa04a"),
  "glass-tomato": () => glass("#d3382d", 80) + C(176, 170, 22, "#e24a3a") + shine(168, 160, 7, 4) + leaf(168, 150, -20, 0.3, "#4c9440") + leaf(184, 150, -160, 0.3, "#4c9440"),
  "cup-green": () => E(120, 178, 76, 11, "#e3dcc9") + P("M64 98 H176 Q176 170 120 170 Q64 170 64 98Z", "#f8f3e8") + E(120, 98, 56, 11, "#9fb752") + E(120, 98, 50, 8, "#b8cb68") +
    L("M176 112 Q204 112 200 138 Q196 156 170 152", "#f1ebdc", 9) + R(76, 116, 8, 34, 4, "#fff", 'opacity="0.6"') + leaf(150, 166, -20, 0.5, "#6a9a3a"),
  "mandarin": () => C(110, 128, 58, "#f08d2a") + E(124, 146, 44, 34, "#d9731c", 'opacity="0.35"') + shine(88, 98, 22, 9) + C(110, 74, 4, "#8a5a1e") + leaf(112, 72, -20, 0.8, "#4f9a45") +
    P("M168 164 Q190 142 204 166 Q196 188 172 186Z", "#f7b25a") + L("M176 168 Q188 162 196 170", "#fbd79c", 2.5),
  "pumpkin": () => E(76, 134, 44, 52, "#d9791f") + E(164, 134, 44, 52, "#d9791f") + E(96, 132, 44, 58, "#e68a2c") + E(144, 132, 44, 58, "#e68a2c") + E(120, 130, 38, 62, "#f09c40") +
    L("M120 70 V192", "#c7691a", 2, 'opacity="0.5"') + P("M112 74 Q112 52 124 46 Q132 46 130 54 Q124 58 126 74Z", "#6f7a3a") + L("M130 56 q16 -6 18 8", "#6f7a3a", 3) + shine(96, 110, 14, 22, 10),
  "raisins": () => scatter(120, 128, 54, 14, (x, y) => { const a = Math.round(rnd() * 180); return G(`rotate(${a} ${n(x)} ${n(y)})`, E(x, y, 20, 12, "#4e2f47") + E(x - 4, y - 3, 10, 3, "#80597a", 'opacity="0.8"') + L(`M${n(x - 10)} ${n(y + 2)} q6 -5 12 0`, "#2f1a2b", 1.6, 'opacity="0.7"')); }),
  "dried-apricot": () => [[84, 126, 0], [152, 118, 30], [118, 160, -20]].map(([x, y, r]) => G(`rotate(${r} ${x} ${y})`, E(x, y, 40, 32, "#df9835") + E(x, y, 34, 26, "#eab04c") + E(x, y, 12, 9, "#b86f1f") + E(x - 12, y - 14, 12, 4, "#fff", 'opacity="0.3"') + L(`M${x - 28} ${y + 6} q10 -12 20 -2`, "#c27d27", 2, 'opacity="0.6"'))).join(""),
  "chinese-cabbage": () => P("M120 36 C174 58 184 140 154 190 H86 C56 140 66 58 120 36Z", "#b5cf72") + P("M120 46 C162 68 168 140 144 188 H96 C72 140 78 68 120 46Z", "#d0e394") + P("M120 62 C150 84 152 140 134 188 H106 C88 140 90 84 120 62Z", "#e8f3c2") +
    L("M120 70 V186", "#fbfdf0", 7) + L("M120 104 L104 92 M120 128 L100 114 M120 152 L102 140 M120 104 L136 92 M120 128 L140 114 M120 152 L138 140", "#f3f8dc", 3) + P("M82 60 Q120 28 158 60 Q120 46 82 60Z", "#9dbb58", 'opacity="0.75"'),
  "chanterelle": () => mushroom(78, 126, 0.78, "#e8a42a", "#f0c46a", "#c98414") + mushroom(158, 120, 0.7, "#eaa92f", "#f2c970", "#c98414") + mushroom(118, 140, 1, "#efb23a", "#f5d07e", "#c98414"),
  "oyster-mushroom": () => G("translate(-8 20)", P("M36 128 Q46 72 116 66 Q186 70 198 128 Q158 106 116 110 Q76 106 36 128Z", "#a99b8c") + L("M116 110 L70 120 M116 110 L96 124 M116 110 L116 128 M116 110 L138 124 M116 110 L162 120", "#e2d8cb", 2.5, 'opacity="0.8"')) +
    G("translate(40 -16) scale(0.8)", P("M36 128 Q46 72 116 66 Q186 70 198 128 Q158 106 116 110 Q76 106 36 128Z", "#bfb2a3") + L("M116 110 L70 120 M116 110 L96 124 M116 110 L116 128 M116 110 L138 124 M116 110 L162 120", "#ede5da", 2.5, 'opacity="0.8"')) + shine(100, 90, 26, 7, -10),
  "parsley": () => [[120, 190, 120, 110], [120, 190, 76, 120], [120, 190, 164, 124]].map(([x1, y1, x2, y2]) => L(`M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 10} ${x2} ${y2}`, "#6aa14f", 4)).join("") +
    [[120, 100], [76, 110], [164, 114], [100, 70], [140, 74], [60, 76], [180, 82]].map(([x, y], i) => [0, 120, 240].map(a => leaf(x, y, a - 90 + i * 11, 0.62, i % 2 ? "#5f9e47" : "#4b8c3c")).join("")).join(""),
  "pickles": () => [[92, 150, -32], [148, 126, 28]].map(([x, y, r]) => G(`rotate(${r} ${x} ${y})`, E(x, y, 62, 25, "#7a9c3f") + E(x, y - 6, 54, 12, "#97b95a", 'opacity="0.7"') + scatter(x, y, 44, 13, (a, b) => C(a, b, 2.2, "#5a7a2c", 'opacity="0.8"')))).join("") +
    L("M60 80 q20 -26 30 -2 M76 70 q4 -22 20 -26 M90 82 q18 -12 26 -34", "#4f9a45", 2.5),
  "olives": () => [[84, 130, -30], [132, 112, 24], [150, 160, 0], [100, 168, 40]].map(([x, y, r]) => G(`rotate(${r} ${x} ${y})`, E(x, y, 30, 22, "#322c38") + E(x - 8, y - 8, 12, 4.5, "#8a8294", 'opacity="0.8"') + E(x + 22, y, 5, 8, "#1c181f", 'opacity="0.5"'))).join("") + leaf(120, 70, -40, 0.8, "#6a9a3a") + leaf(122, 72, -140, 0.7, "#78a845")
};

const outDir = path.join(root, "assets/melora-soft-vector/products");
let written = 0;
for (const item of list) {
  const draw = icons[item.icon];
  if (!draw) throw new Error("no drawing for icon " + item.icon);
  seed = 7;
  const name = item.ru.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 240 240" role="img" aria-label="${name}"><title>${name}</title>${E(120, 196, 69, 7, "#8a947e", 'opacity="0.1"')}${draw()}</svg>\n`;
  fs.writeFileSync(path.join(outDir, "usda-" + item.fdcId + ".svg"), svg, "utf8");
  written++;
}
console.log("icons written:", written);
