# Pull Request — C4.2 Release Hardening & Integration

## Title
C4.2: Recipe Intelligence hardening and release integration

## Summary
- Separate input mass, output mass and cooked mass in recipe analysis.
- Fix per-100 g calculations for cooked dishes; ingredient shares relative to input mass.
- Scaling by factor, target mass (input/output) and portions; copies match preview.
- Three nutrient states: complete, partial, no data; no nutrient-loss modelling.
- Allergen marks isolated per recipe, account/guest scope and draft; manual marks only.
- Regression tests for Lab and Recipe Intelligence; full suite green.

## Test plan
- `node --test tests/*.test.cjs`
- `node --test tests/*.browser.cjs`
- Manual: create dish with 200 g input / 150 g output, verify shares and per-100 g; scale 2→4 portions and reopen copy; check allergen isolation; RU/DE and mobile.

## Risk
- Low: no schema migrations, no production changes, existing recipe format unchanged.

## Rollback
Revert the hardening commit; local allergen marks use a separate storage key and do not affect recipes.
