# MELORA — compact mobile More menu

Baseline: `49e6cef8d9dc90cc4e7ef51883a49652878c2203`, branch `fix/melora-ux-navigation`.

## Changes

- Removed four duplicate destinations from More: favourites (Overview and catalog), recipes (Overview quick access and My dishes), language and account (header).
- Seven destinations remain in two named groups: Science, Lab, Compare, Notes; Tea, label guide and About. The separate comparison and notes shortcuts are retained because neither is directly available on the Overview screen.
- Compact two-column cards, consistent local Bootstrap icons, a visible close button, RU/DE labels, and viewport-bounded internal scrolling. The panel does not overlap the bottom navigation. Escape, explicit close and route selection release modal focus; desktop resize also closes the panel.
- Recipes now mark Overview as their parent section (`aria-current=location`) instead of implying they are a More destination. Notebook opens with focus on its heading; repeated label/about link selection closes the panel and focuses the intended section.
- Existing desktop sidebar functions, product calculations, storage, database and authentication contracts are unchanged.

## Visual evidence

[Mobile before and after — 390px RU, 320px DE](melora-ux-preview/mobile-more-before-after.jpg)

[Tablet after — 820px RU](melora-ux-preview/mobile-more-tablet.png)

Observed menu height at 390 × 844px RU: 500px → 343px (31.4% shorter). At 320 × 568px the old menu had 498px internal content and was clipped to 424px; the new menu fits in 340px RU / 355px DE without internal scrolling at that size. Very short landscape viewports retain internal scroll. Measurements are from isolated Chromium captures, not production metrics.

## Regression scope

- Existing tests updated to use the intended replacement paths, retaining the behavioral assertions for recipes, language, account and keyboard focus.
- New menu tests cover 320×568, 390×844, 820×1180 and 667×375 (RU/DE), visible bounds, accessible dialog/focus trap, close and Escape, safe resize, all remaining destinations and relocated favourites/recipes/language routes.
- Local Chromium guest/mock account fixture only. Real cloud account, device Safari, production and domain changes were not part of this task.

## Local test results

- Syntax check passed; 243/243 unit tests passed.
- Full browser regression: 86/86 passed (122.6s), no failures, skips or cancellations.
- Three focused navigation/menu scenarios rerun after final narrow-screen typography refinement: 3/3 passed. The full run was started before that CSS-only refinement; menu checks and later browser scenarios accessed the refined stylesheet.
- GitHub CI for the new commit is separate. No merge or deployment.
