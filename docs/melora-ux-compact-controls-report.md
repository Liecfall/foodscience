# MELORA — compact everyday interface

Date: 2026-12-02. Continuation of `fix/melora-ux-navigation`, following the Nutrient Explorer disclosure update.

## Visual review and implemented changes

Fresh guest-session Chromium captures were made at 390 × 844 and 1440 × 900 on overview, catalog, recipes, Science, Lab and tea. The changes target the first three flows; Science, Lab, tea, dietary calculations, product data, account and sync contracts are unchanged.

| Screen | Before | After |
| --- | --- | --- |
| Catalog | Search, sorting, horizontally clipped category pills, view toggle, categories/favorites, count and Explorer occupied separate rows before products. | Search, favourites and result count stay visible. A native **Filter & Ansicht / Фильтры и вид** disclosure contains category choices, sorting and table/grid view. Active category remains removable outside the disclosure; active non-default sort/table view are shown in the summary. |
| Overview | Search entry had no visible submit action; empty recent history occupied its own panel. | Explicit localized submit button; compact quick cards with understandable action names. Empty history is hidden until a product is visited, and focus returns to search if history is cleared. |
| Recipes | Create, import and export all competed for attention. | Create remains primary; file transfer is a secondary native disclosure, retaining the existing import/export actions and disabled export state. |
| Narrow German catalog | Regression uncovered page overflow with table view and header controls. | Table heading is contained in the table scrolling region; only at widths below 360px the header calculator displays its icon while preserving its accessible name. |

[Mobile comparison: before and after (catalog, overview, recipes)](melora-ux-preview/compact-controls-mobile.jpg)

[Desktop comparison: before and after](melora-ux-preview/compact-controls-desktop.jpg)

[Expanded German catalog settings at 320px](melora-ux-preview/compact-catalog-de-320.png)

The compact catalog and files disclosure use native details/summary keyboard interaction, decorative icons are hidden from assistive technology, and controls retain at least 44px touch targets. The existing Nutrient Explorer disclosure is unchanged.

## Verification scope

- Existing workspace tests were adapted only to open the intentionally collapsed catalog settings before using their controls.
- Added three browser scenarios: settings and category-token focus across 320/390/820/1440px with RU/DE; explicit dashboard search and recent-history appearance/clear/focus; recipe file controls and real file chooser opening.
- Existing browser and unit tests continue to exercise product pages, recipe drafts, compare, navigation, storage and sync against fixtures.
- Test fixture uses local Chromium with external network and Supabase configuration blocked; no real user data, cloud writes, Safari/Firefox certification or production deployment were performed.
- No merge, main modifications, database changes, migrations, DNS or SEO changes.

## Final local test results

- `npm run check`: passed.
- `npm test`: 243/243 passed.
- `CHROMIUM_PATH=/path/to/chromium node --test --test-concurrency=3 tests/*.browser.cjs`: 84/84 passed (118.4 seconds), no failed, skipped or cancelled tests.
- Chromium 158 local browser fixture. GitHub CI for this new commit is separate.
