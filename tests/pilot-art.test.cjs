'use strict';
// Pilot illustrations (assets/pilot-art): completeness, SVG rules and reproducible generation.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const IDS = ['chicken', 'egg', 'salmon', 'milk', 'yogurt', 'apple', 'banana', 'broccoli', 'oats', 'rice'];
const VARIANTS = ['a', 'b'];
const MAX_BYTES = 8 * 1024;
const FORBIDDEN = {
  'script or event handler': /<script|javascript:|\son[a-z]+\s*=/i,
  'raster or embedded content': /<image|<foreignObject|data:/i,
  filter: /<filter|filter\s*[=:]/i,
  text: /<text[\s>]/i,
  'external reference': /(?:href\s*=\s*"(?!#)|url\(\s*["']?(?!#)|@import)/i,
  'broken number': /NaN|undefined|Infinity/,
};
// git may check the files out with CRLF, the generators write LF
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const artDir = (variant) => path.join(ROOT, 'assets', 'pilot-art', variant);

for (const variant of VARIANTS) {
  test(`pilot art ${variant}: exactly the ten pilot products`, () => {
    assert.deepEqual(fs.readdirSync(artDir(variant)).sort(), IDS.map((id) => `${id}.svg`).sort());
  });

  test(`pilot art ${variant}: size, canvas and self-contained markup`, () => {
    for (const id of IDS) {
      const svg = read(path.join(artDir(variant), `${id}.svg`));
      const name = `${variant}/${id}.svg`;
      assert.ok(Buffer.byteLength(svg) <= MAX_BYTES, `${name}: ${Buffer.byteLength(svg)} bytes`);
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="256" height="256" viewBox="0 0 240 240"/, name);
      for (const [rule, pattern] of Object.entries(FORBIDDEN)) assert.doesNotMatch(svg, pattern, `${name}: ${rule}`);
      const defined = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
      for (const [, ref] of svg.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) assert.ok(defined.has(ref), `${name}: missing #${ref}`);
    }
  });

  test(`pilot art ${variant}: one identical support shadow`, () => {
    const shadows = new Set(IDS.map((id) => {
      const svg = read(path.join(artDir(variant), `${id}.svg`));
      const ellipses = svg.match(/<\/(?:title|defs)>(<ellipse[^>]*\/><ellipse[^>]*\/>)/);
      assert.ok(ellipses, `${variant}/${id}.svg: no shadow`);
      const gradient = svg.match(/<radialGradient id="sd">.*?<\/radialGradient>/);
      return ellipses[1] + (gradient ? gradient[0] : '');
    }));
    assert.equal(shadows.size, 1);
  });

  test(`pilot art ${variant}: regeneration gives the same bytes`, (t) => {
    const script = path.join(ROOT, 'scripts', `draw-pilot-art-${variant}.mjs`);
    const runs = [0, 1].map(() => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), `pilot-art-${variant}-`));
      t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
      execFileSync(process.execPath, [script, dir], { stdio: 'pipe' });
      return dir;
    });
    for (const id of IDS) {
      const [first, second] = runs.map((dir) => fs.readFileSync(path.join(dir, `${id}.svg`)));
      assert.ok(first.equals(second), `${variant}/${id}.svg differs between two runs`);
      assert.equal(first.toString('utf8'), read(path.join(artDir(variant), `${id}.svg`)), `${variant}/${id}.svg is stale`);
    }
  });
}

// Variant A was chosen (29.12.2026): the site shows these drawings, so the generator stays their source
test('pilot art: the site uses variant A for the ten products', () => {
  for (const id of IDS) {
    assert.equal(read(path.join(ROOT, 'assets', 'melora-soft-vector', 'products', `${id}.svg`)), read(path.join(artDir('a'), `${id}.svg`)), id);
  }
});
