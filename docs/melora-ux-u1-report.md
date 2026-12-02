# MELORA — UX / accessibility hardening (U1–U3)

Date: 2026-12-02. Base: main at `f84d24e1b76701c27931f4dfa69a15d67b3cdcfc`.
Implementation commit: `36f2221a84700f5fff9f5c58d00a3692e1e0527c`.
Local branch: `fix/melora-ux-navigation`. No merge, production deployment, Supabase write, migration, DNS change or SEO change.

## Scope and approach

All 17 findings in the existing MELORA UX v2 audit roadmap were addressed without changing the product illustrations, brand palette, nutrient calculations, sync contracts or product dataset. Navigation gets one screen activation owner, then catalog visibility, input state and localization, keyboard/touch access, and initial rendering were improved. Screenshots revealed additionally an untranslated label and weak Science discovery; both were fixed.

| Audit ID | Resolution | Verification |
|---|---|---|
| NAV-01 | Single exclusive screen activator for overview, catalog, product, diary, recipes, tea, Science and Lab; removed independent Science/Lab route listeners | Direct URLs, actual desktop/mobile clicks, reload, Back/Forward |
| NAV-02 | Desktop and mobile actions for Science / Lab use the same routing API | Real menu clicks |
| NAV-03 | Mobile More closes on selection; focus and aria-expanded update | Mobile route and account tests |
| CAT-01 | Collapsed-by-default Nutrient Explorer above the cards, with a meaningful bilingual summary | First card visible at 390px, ranking still works |
| REC-01 | Close nutrition drawer without closing the in-progress recipe | Unsaved recipe regression |
| LAB-01 | Row addition/removal clears stale result, disables copied result and persists the changed draft | Example, compute, add/remove, reload |
| LOC-01 | Common language event re-renders active Science/Lab; corrected untranslated mobile menu label | RU/DE, no reload; Lab inputs preserved |
| VIS-01 | Footer follows Science/Lab content in DOM, removed masking CSS | DOM order and screenshot |
| A11Y-01 | One visible main landmark; skip link targets current screen | Route assertions |
| A11Y-02 | Recipe tabs preserve focus, roving tabindex, arrow/Home/End and panel association | Keyboard regression |
| A11Y-03 | Explorer checkbox replacement restores focus; removed redundant search-on-blur rebuild | Bilingual search + Space regression |
| A11Y-04 | Explorer controls, comparison labels, view toggle and diary date controls enlarged | Responsive matrix and existing touch target tests |
| NAV-04 | Active bottom destination and submenu expose aria-current with visible state | Mobile route tests |
| LOC-02 | Explorer matches both canonical product language names regardless of UI language | German query in RU UI |
| NAV-05 | Science and Lab regrouped as knowledge/practice; understandable bilingual mobile labels and four Science shortcuts | Real mobile screenshots |
| NAV-06 | Explicit comparison instructions when fewer than two products are selected; focus routed to hint | Comparison sidebar test |
| PERF-01 | Build 304 product cards only when catalog opens; hidden hero image lazy-loads | Before/after DOM and request observation |

Additional usability improvements: Science category cards are meaningful links to a filtered additives directory, explicit shortcuts open full directories, sidebar account/language/collapse controls remain available while menu scrolls on short screens, same Bootstrap Icons 1.13.2 self-hosted with MIT license to avoid icons disappearing when CDN is unavailable.

## Measurements

Controlled Chromium fixture with external dependencies blocked (Supabase config mocked; before/after same dataset, viewport and browser). Values refer to observed local runs, not production network speed.

| Measurement | Before | After |
|---|---:|---:|
| Initial overview DOM elements | 9480 | 1037 |
| Hidden catalog cards on overview | 304 | 0 |
| First product card top, 390 × 844px | 1505.8px | 569.9px |
| Hidden hero PNG requested on overview | yes | no |

The catalog continues to render all 304 products on entry. The 89.1% reduction in initial DOM elements is not a measured LCP or production transfer-time claim.

## Visual evidence

- [Catalog before, mobile 390px](melora-ux-preview/before-catalog-390.png)
- [Catalog after, mobile 390px](melora-ux-preview/after-catalog-390.png)
- [Catalog after, tablet 820px](melora-ux-preview/after-catalog-820.png)
- [Catalog after, desktop 1440px](melora-ux-preview/after-catalog-1440.png)
- [Overview, mobile](melora-ux-preview/overview-390.png)
- [More menu, mobile](melora-ux-preview/mobile-more-390.png)
- [Science, mobile](melora-ux-preview/science-390.png)
- [Lab, mobile](melora-ux-preview/lab-390.png)

Screenshots use guest test context and local icon font. Google Fonts requests were blocked by the test fixture, so the system-font fallback is shown rather than a guaranteed production font rendering.

## Test commands

```sh
npm run check
npm test
CHROMIUM_PATH=/path/to/chromium node --test --test-concurrency=3 tests/*.browser.cjs
```

Final exact-code results: syntax checks passed (including all Science JS); 243/243 unit tests passed; 80/80 browser tests passed (94.6 s); zero failures, skips, or cancellations. Actual local Chromium 158.0.8127.0. The installed browser executable was missing in the execution environment, and standard Playwright browser download was denied; the temporary Chromium binary was obtained from the npm package @sparticuz/chromium without changing project dependencies or the lockfile. Existing 74 browser tests are retained, plus six regression tests. The matrix covers 320×740, 390×844, 820×1180 and 1440×900 in both RU and DE. Real account login, cloud writes and emails are not tested: test routes use isolated mock config. Real-device Safari/Firefox, assistive-technology user testing and production performance still require a release-stage check.

## Release gate

- Keep this work on the separate branch until reviewed.
- No changes to main, GitHub Pages, custom domain, Supabase, migrations, production flags, Academy or SEO.
- Publishing the source, tests, and screenshots to GitHub requires explicit authorization; remote CI is not yet a verified result.
- Once authorized, push only the named branch, check CI, review the screenshots and verify the diff before any merge.
