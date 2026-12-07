# MELORA — mobile catalog, data expansion and performance

Baseline: main `3532cae7915f516370f70f01993774972100e4c1`. No production, DNS, Supabase or SEO changes.

## Mobile usability and performance

- Progressive catalog batches of 36 items, preserving full-dataset search, filter and sort. Both grid and table use the same limit and return snapshot; the load-more action focuses the first newly shown product.
- Collapsed Nutrient Explorer skips its ranking, comparison and controls re-render. Opening the native details element initializes the contents.
- Touch targets for catalog controls, iOS-friendly 16px form input size, responsive Explorer control grid, consistent mobile header/bottom navigation up to 899px, wrapping long data source metadata and native table scrolling.
- Browser tests cover 320/390/430/768/844 landscape/899 widths and catalog return, focus, load more and full search. The CI job saves mobile screenshots. Existing dual-language and desktop tests remain.
- Initial catalog renders 36 cards instead of 304 (88.2% fewer), or 36 instead of the expanded 352 (89.8% fewer). Nutrient JS file raw bytes: 658,911 → 399,301 (39.4% smaller), despite 48 additional products. Gzip: 36,761 → 37,088 bytes. No unmeasured claims about LCP or actual network speed.

## Data

**Stage 2 update (2026-12-02):** the 48 additions have since been verified against the official USDA SR Legacy archive. See [pre-release data audit](pre-release-data-audit.md) and [integrated stage 2 report](melora-pre-release-audit.md). The following describes the earlier state.

304 → 352 catalog products, 103 → 151 with expanded nutrient values. 48 new unique FDC IDs, bilingual names, illustrations, state-specific descriptions, allergens and missing nutrient values omitted. Existing IDs and numeric values preserved. 13 seafood items reclassified from meat to fish.

Source: USDA SR Legacy 2018-04 (CC0), via derived CSV snapshot [pinned at commit 8122e0e](https://github.com/DavidArthur2/food-nutrition-dataset/blob/8122e0ee99db68086b2d741e8b6ef43a98c9c4b2/foods.csv), blob SHA `53da612a4da20ee0b156f79d412e78fd4f648923`. The chosen subset and original field values are recorded in `data/catalog-expansion.json`. Direct USDA downloads/API were not available in the execution environment; data are explicitly labelled derived and direct source confirmation is still pending. Do not treat this batch as independently verified against USDA before release. Vitamin K was not imported because the mirrored column does not distinguish the required nutrient identity. Source fields retain original snapshot dates, not the current date. No allergen safety claims.

Regenerate: `node scripts/expand-catalog.mjs && node scripts/export-products.mjs`. Generator is idempotent and BLS merge reapplies the reviewed batch.

## Verification and release

Local unit tests and syntax checks; CI browser tests must be green before merging. Direct USDA source cross-check and a real iPhone Safari / Android Chrome smoke test are recommended before production. Existing deployed site and main remain untouched.

First CI run: 246 unit, 87/88 browser; the only assertion failure was a case-sensitive old search test because the new chicken liver ranks above chicken breast. The corrected test asserts all result names match the case-insensitive query and retains the original chicken ID. The two new mobile/batch tests passed. The first six mobile screenshots also exposed a tablet-width header inconsistency and prompted the final 899px navigation and source-metadata improvements.
