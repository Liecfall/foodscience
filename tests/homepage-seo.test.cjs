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
  assert.ok(html.includes('property="og:title" content="MELORA – Lebensmittelwissenschaft &amp; Technologie"'));
  assert.ok(html.includes('property="og:site_name" content="MELORA"'));
  assert.ok(html.includes(`name="description" content="${website.description}"`));
  assert.ok(html.includes('property="og:description" content="Digitale Plattform für Lebensmittelwissenschaft, Lebensmitteltechnologie und Ernährung. Fachwissen, Nährwerte und praktische Rechner auf Deutsch und Russisch."'));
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

test("homepage exposes its introduction before startup and has a social preview", () => {
  assert.doesNotMatch(html.match(/<section id="overviewPage"[^>]+>/)[0], /\bhidden\b/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /property="og:locale" content="de_DE"/);
  assert.match(html, /property="og:locale:alternate" content="ru_RU"/);
});

test("the bundled icon subset covers app and science classes", () => {
  const css = read("assets/vendor/bootstrap-icons/font/melora-icons.css");
  const files = ["index.html", ...fs.readdirSync(root).filter(name => name.endsWith(".js")),
    ...fs.readdirSync(path.join(root, "science"), { recursive: true })
      .filter(name => name.endsWith(".js")).map(name => path.join("science", name))];
  for (const file of files) {
    for (const icon of read(file).match(/\bbi-[a-z0-9-]+/g) || []) {
      assert.ok(css.includes("." + icon + "::before"), icon + " missing, run scripts/build-icons.py");
    }
  }
  assert.ok(html.includes("melora-icons.css"));
  assert.ok(fs.existsSync(path.join(root, "assets/vendor/bootstrap-icons/font/fonts/melora-icons.woff2")));
});
