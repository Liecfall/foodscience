"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const html = read("index.html");
const js = read("script.js");
const title = "MELORA (MeloraLab) — энциклопедия продуктов и пищевой науки";
const url = "https://meloralab.de/";

test("homepage metadata and WebSite structured data identify MELORA and MeloraLab", () => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const websites = blocks.map(match => JSON.parse(match[1])).filter(data => data["@type"] === "WebSite");
  assert.equal(websites.length, 1);
  const website = websites[0];
  assert.equal(website["@context"], "https://schema.org");
  assert.equal(website.name, "MELORA");
  assert.equal(website.url, url);
  assert.ok(website.alternateName.includes("MeloraLab"));
  assert.deepEqual(website.inLanguage, ["ru", "de"]);
  assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
  assert.ok(html.includes(`<title>${title}</title>`));
  assert.ok(html.includes(`property="og:title" content="${title}"`));
  assert.ok(html.includes('property="og:site_name" content="MELORA"'));
  assert.ok(html.includes(`name="description" content="${website.description}"`));
  assert.ok(html.includes(`property="og:description" content="${website.description}"`));
  assert.ok(html.includes('href="assets/meloralab-favicon.png"'));
  assert.ok(js.includes(`homePageTitle:${JSON.stringify(title)}`));
  assert.ok(js.includes('homePageTitle:"MELORA (MeloraLab) — Lebensmittellexikon"'));
});

test("homepage and bilingual reference links remain crawlable", () => {
  assert.ok(read("sitemap.xml").includes(`<loc>${url}</loc>`));
  assert.ok(read("robots.txt").includes("Allow: /"));
  assert.ok(!/<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html));
  assert.ok(html.includes('href="reference/ru/"'));
  assert.ok(html.includes('href="reference/de/"'));
});
