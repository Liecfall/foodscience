# Draft Pull Request — MELORA v2 release

## Title
MELORA v2: release hardening and integration

## Base / compare
- base: `main`
- compare: `release/melora-v2`
- link: https://github.com/Liecfall/foodscience/compare/main...release/melora-v2

## Summary
- Allergen marks: real editor lifecycle hooks, scope|recipeId isolation, draft migration/cancel, no legacy draft migration.
- Scaling: buildRecipe validation, constructor limits, localized errors, focus retention, factor/mass/portion modes.
- Comparison: current recipe excluded from options and selected object; restored browser test.
- Release branch integrates current main; backup and migration docs preserved.
- Tests: 243 unit + 74 browser.

## Test plan
- `node --test tests/*.test.cjs`
- `node --test tests/*.browser.cjs`
- Manual: save/reopen allergen marks, cancel draft, scale 2→4 portions, oversized copy rejected, compare two saved recipes.

## Risk / rollback
No production changes, no Supabase migrations, no main merge. Revert `7357195` or drop `release/melora-v2`.
