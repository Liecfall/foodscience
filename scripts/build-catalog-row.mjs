import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const index = resolve(root, "index.html");
const origin = "http://melora.test";

// Start on the overview so the normal renderer, never the saved row, supplies the cards.
async function build(page, html) {
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || url.pathname === "/supabase-config.js") return route.fulfill({ body: "" });
    const file = url.pathname === "/" ? index : resolve(root, "." + url.pathname);
    if (!file.startsWith(root + sep)) return route.abort();
    return route.fulfill({ path: file });
  });
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.goto(origin + "/#catalog");
  await page.waitForSelector("#nutrientExplorer summary");
  const rows = [], counts = [];
  for (const lang of ["ru", "de"]) {
    if (lang === "de") await page.locator("#langBtn").click();
    await page.waitForSelector('html[lang="' + lang + '"] #products .product:nth-child(4)');
    const cards = await page.locator("#products .product:nth-child(-n+4)").evaluateAll(nodes =>
      nodes.map(node => {
        const card = node.cloneNode(true);
        card.lang = document.documentElement.lang;
        return card.outerHTML;
      }));
    rows.push(...cards);
    counts.push('<span lang="' + lang + '">' + await page.locator("#count").innerHTML() + '</span>');
  }
  const summary = await page.locator("#nutrientExplorer summary").evaluate(node => node.outerHTML);
  const marker = /<!-- catalog-row:start -->[\s\S]*?<!-- catalog-row:end -->/;
  const count = /<p class="count" id="count" role="status">.*?<\/p>/;
  if (!marker.test(html) || !count.test(html)) throw new Error("Missing catalog markup");
  // The energy builder sits inside the markers but is static markup: keep it as written.
  const energy = html.match(/<details class="nutrient-explorer energy-builder" id="energyBuilder">[\s\S]*?<\/details>/)?.[0];
  const block = [
    '<!-- catalog-row:start -->',
    ...(energy ? ['  ' + energy] : []),
    '  <details class="nutrient-explorer" id="firstExplorer">' + summary + '</details>',
    '  <template id="catalogRow">',
    ...rows.map(card => "   " + card),
    '  </template>',
    '  <div class="products" id="products"></div>',
    '  <!-- catalog-row:end -->'
  ].join(html.includes("\r\n") ? "\r\n" : "\n");
  return html.replace(marker, () => block).replace(count, () =>
    '<p class="count" id="count" role="status">' + counts.join("") + '</p>');
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH
  ? { executablePath: process.env.CHROMIUM_PATH } : { channel: "chrome" });
try {
  const html = await readFile(index, "utf8");
  const result = await build(await browser.newPage({ viewport: { width: 390, height: 844 } }), html);
  if (process.argv.includes("--check")) {
    if (html !== result) throw new Error("Stale catalog row. Run node scripts/build-catalog-row.mjs");
  } else if (html !== result) await writeFile(index, result);
} finally {
  await browser.close();
}
