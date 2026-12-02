# MELORA pre-release performance audit — stage 2

## Scope and reproducibility

- Audited snapshot: remote `feature/melora-mobile-catalog-performance` `40940d6…`, represented by local worktree baseline `f5d65cab9066eebc6eb37fb32b8183bfe74e850d` (tree `a6ca12fb3c521920803055993fd34b27f1f4419b`). This report concerns the isolated performance changes, not other agents' later integrated modifications.
- 352 real catalog records in `food-data.js`, 151 enriched nutrient records in the snapshot; compare identical data for both implementations.
- Local runtime for measurements: Linux x64, Node v24.22.3. Browser executable absent. No production service, DNS, authentication or persistent storage was touched.
- `node scripts/benchmark-catalog.cjs --baseline 40940d6ac0e5c8a8d907c18464f327d758466c78` (use an accessible equivalent revision of the old source on another checkout). Without `--baseline`, the script reports only the current implementation; with it, it verifies the result *and its ordering* on 55 RU/DE, name/category/description, punctuation, empty-query, category and sort cases before measuring.

## Findings and changes

| Priority | Observed finding | Action / status |
|---|---|---|
| High | Every catalog input invokes `listProducts`, repeatedly normalizing both product names, both descriptions and category labels for every candidate. The same 352 record objects are reused. | WeakMap normalized product index: invalidate on a change to any of four original text fields, no persistent copies and no ID-only lookup; category labels normalized once per category per call, so translated/modified labels cannot go stale. Early reject nonmatching words without allocating a ranking array per product. Preserve matching and tie ordering. |
| Medium | When Nutrient Explorer is open, unrelated catalog search, sort or view changes rebuild its translated options, scan the nutrient registry, rank the same products and rebuild DOM even though its independent query has not changed. | Reuse a catalog Explorer context until the locale changes; refreshing the same context does no DOM/ranking work if the shell already exists. Opening the disclosure always performs a full refresh; language change creates new context. Explorer search/sort/compare still update directly. Browser regression asserts same row/option node identity on catalog search, translated replacement on locale change, and preserved search/checked selection. |
| Medium | Cache-busting on static scripts is manual. | Incremented query versions of the modified JS files in `index.html`. No service worker or cache policy changes. |
| Keep | Existing catalog already materializes 36 records per batch; initial dashboard does not render hidden product cards; collapsed Explorer does not enumerate/rank options. | No further rewrite, no premature virtualization; keep previous interaction and return-state behavior. |

## Measured CPU cost (isolated Node microbenchmark)

All timed inputs reuse the same 352 objects and the same query suite in both implementations. Each warm suite repeats 9 samples, 10 warm-up rounds; measured samples contain 15 repeats of 21 queries and 8 repeats of 34 mixed scenarios, respectively (ms per call, median and range). Execution order alternates each sample. First-search measurements use 15 fresh indexes and alternate implementation order. Browser layout, image load, parsing and actual device/network speeds are not measured by this script.

| Scenario | Baseline median | Updated median | Interpretation |
|---|---:|---:|---|
| Repeated bilingual search including prefixes, multiword, no match, empty query | 4.231 ms (4.009–4.560) | 0.074 ms (0.070–0.086) | ~57× faster isolated CPU, ~98.3% lower measured median |
| Mixed category/filter/name/calories/protein/popular sorts, RU/DE | 2.894 ms (2.799–3.333) | 0.107 ms (0.099–0.114) | ~27× faster isolated CPU, ~96.3% lower measured median |
| First uncached `Milch` query | 6.454 ms | 5.072 ms | Comparable single-digit milliseconds; not a confident improvement given run-to-run variation |

Earlier draft measurement under concurrent activity had warm medians 4.869→0.078 ms and 3.233→0.119 ms, but first-search 9.182→11.573 ms; the initial benchmark did not alternate cold implementations, so the final run corrected that order bias. Index creation has one-time cost and retained normalized strings while catalog records remain alive; no persistent storage. Do not equate any of these ratios to complete page responsiveness. An integrated larger/modified catalog needs a fresh run against the same final data.

## Static payload and caching audit

The benchmark follows the explicit same-origin JavaScript and stylesheet links in `index.html`, includes HTML itself, deduplicates URL paths, and sums raw bytes and separately gzip-compressed (zlib level 9) bytes. Gzip total is a synthetic size estimate, not the encoding or transfer size observed on GitHub Pages. Excludes remote styles/scripts, images, fonts, headers, dynamically requested resources and transport overhead.

| Scope | Before | Updated |
|---|---:|---:|
| Local HTML + explicitly linked JS/CSS files | 54 | 54 |
| Raw bytes | 1,484,676 | 1,485,905 |
| Estimated gzip bytes | 305,142 | 305,510 |

The principal local raw payloads are `food-nutrients.js` (399,301 bytes, 33,166 gzip), `style.css` (171,740, 33,338 gzip), `food-data.js` (159,032, 28,131 gzip), `script.js` (~142 KB, ~40.5 KB gzip), `bootstrap-icons.min.css` (87,008 bytes, 13,443 gzip). The local icon WOFF2 file is 134,012 bytes if requested. `index.html` references the external Google Fonts stylesheet and a pinned Supabase CDN script followed by synchronous config, sync-engine and account scripts before the deferred application chain. These dependencies and several route-specific eager scripts can delay first usable UI under slow connections; current app/auth initialization and search/recipe integrations share globals and order-sensitive code. No untested async/defer reorder or dynamic module split was attempted. Existing CSS contains legacy sections/overrides; not safe to delete by superficial string scans or without complete visual coverage.

The legacy hero PNG is 641,052 bytes; 11 legacy category art PNGs total 1,859,377 bytes. These are potential resource footprints, **not claimed initial downloads**: the art uses `loading=lazy`, current `body #catalog .category :is(.emoji,.category-art)` hides category art, and view routing hides the old landing region accordingly. Product cards also have lazy/async artwork with dimensions. Do not add a duplicate WebP asset collection without observing actual requests. If loaded images are confirmed to dominate the waterfall, use lossless WebP/appropriate dimensions and verify visual parity/fallbacks before pruning assets.

No production `Cache-Control`, CDN cache hit, field performance or user-specific timing was measured. Query versions provide cache invalidation for modified assets, not a guarantee of effective caching. Recommended follow-up: compare actual same-origin transfer bytes and cache directives on the verified domain; collect cold/warm navigation from real browsers; split route-specific data and optional SDK only if waterfall and interaction evidence justify the change. Preserve state, RU/DE localization, direct-hash routing and auth initialization with tests. Check external font weight requests, icon font subsetting or local SVG alternatives independently; do not remove icons unverified.

## Browser diagnostics / verification limits

`node scripts/measure-browser-performance.cjs` runs a guest-only local gzip HTTP server, never loads live Supabase, blocks third-party requests, disables browser cache (`no-store` and Playwright routing), and runs three fresh contexts each at 390×844 mobile and 1440×900 desktop with reduced motion. It captures Navigation Timing, first contentful paint if available, loaded same-origin resource count and encoded/decoded bytes through a `networkidle` snapshot, initial catalog nodes, and synthetic sync input event handler / two animation-frame durations. These are controlled diagnostic values, not Lighthouse, production transfer times, LCP/CLS/TBT/INP, or field Core Web Vitals. No numerical CI threshold; inspect repeated samples. Compare old/new checkouts on the same runner using `--root /path/to/old-checkout` with the updated script. Timing while other browser tests run concurrently is noisy; prefer a separate sequential step after the ordinary functional suite.

Example CI (with installed Playwright Chromium):

```bash
export CHROMIUM_PATH="$(node -p "require('playwright').chromium.executablePath()")"
mkdir -p artifacts/performance
node scripts/measure-browser-performance.cjs > artifacts/performance/browser-performance.json
node scripts/benchmark-catalog.cjs > artifacts/performance/catalog-cpu.json
```

If full history is available, pass `--baseline <verified baseline revision>` to the CPU script. No workflow changed in this isolated worktree; the integrating agent may attach the diagnostic artifacts to CI separately.

Local validation: 247/247 unit tests passed (including new cache invalidation regression), syntax checks and `git diff --check` passed. A new browser regression was authored, **not falsely marked as passed locally**: the Playwright Chromium 1255 path is absent, `/usr/bin/chromium` is a stub pointing into the missing Chromium directory, and the standalone diagnostics returned an explicit `browserType.launch` missing-executable error. CI with installed Chromium must run the full browser suite and new regression. Lighthouse and real-device/production performance remain separate unmeasured follow-up work. No changes were made to production, DNS, Supabase database/config, main or deployment settings.
