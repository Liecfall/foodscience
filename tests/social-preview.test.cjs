const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const head = fs.readFileSync(path.join(root, "index.html"), "utf8").split("</head>")[0];
const tags = [...head.matchAll(/<meta\s+(?:property|name)="((?:og|twitter):[^"]+)"\s+content="([^"]*)"\s*>/g)];
function value(key) {
  const matches = tags.filter((tag) => tag[1] === key);
  assert.equal(matches.length, 1, `expected exactly one static ${key}`);
  return matches[0][2];
}

test("homepage has complete and consistent social preview metadata", () => {
  assert.equal(value("og:type"), "website");
  assert.equal(value("og:site_name"), "MELORA");
  assert.equal(value("og:url"), "https://meloralab.de/");
  assert.equal(value("og:locale"), "de_DE");
  assert.equal(value("og:locale:alternate"), "ru_RU");
  assert.equal(value("twitter:card"), "summary_large_image");
  for (const key of ["title", "description", "image", "image:alt"]) {
    assert.ok(value(`og:${key}`));
    assert.equal(value(`og:${key}`), value(`twitter:${key}`));
  }
  assert.equal(value("og:image"), value("og:image:secure_url"));
  assert.equal(value("og:image:type"), "image/jpeg");
});

test("social preview points to a local JPEG matching declared dimensions", () => {
  const image = new URL(value("og:image"));
  assert.equal(image.origin, "https://meloralab.de");
  assert.match(image.pathname, /^\/assets\/[\w.-]+\.jpg$/);
  const bytes = fs.readFileSync(path.join(root, image.pathname.slice(1)));
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  assert.ok(bytes.length < 500_000);
  let dimensions;
  for (let i = 2; i + 8 < bytes.length;) {
    assert.equal(bytes[i++], 0xff);
    while (bytes[i] === 0xff) i++;
    const marker = bytes[i++];
    if (marker === 0xda || marker === 0xd9) break;
    const length = bytes.readUInt16BE(i);
    assert.ok(length >= 2 && i + length <= bytes.length);
    if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
      dimensions = [bytes.readUInt16BE(i + 5), bytes.readUInt16BE(i + 3)];
      break;
    }
    i += length;
  }
  assert.deepEqual(dimensions, [1200, 630]);
  assert.deepEqual(dimensions, [Number(value("og:image:width")), Number(value("og:image:height"))]);
});
