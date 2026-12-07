# MELORA — SEO and custom domain release

Prepared against main 3532cae (UX release). This is a staged release: **do not merge before the domain is verified, DNS points to GitHub Pages and the new host serves HTTPS.**

## Code
- `node scripts/build-reference.mjs`: deterministic static reference generator from existing public MELORA datasets. 304 foods, 20 additives, 14 allergens, 12 technologies, 30 glossary entries and one directory per language (762 pages).
- `node scripts/build-reference.mjs --check`: verify checked-in outputs. Regenerate on data edits, check files before deployment; if data entries are removed, remove the corresponding obsolete generated pages as a reviewed change.
- Public reference pages contain real HTML, localized canonical URLs and reciprocal hreflang, metadata, links and WebPage JSON-LD. They do not load Auth or user data. Existing interactive routes and data storage are unchanged.
- `sitemap.xml` targets https://meloralab.de and excludes app fragments, personal data and private areas. `robots.txt` points to the sitemap.
- Tests check generated HTML, link integrity, bilingual data, reproducibility, and a JavaScript-disabled mobile page.
 
## Cutover order
1. The owner verifies meloralab.de under GitHub account Pages settings (DNS TXT supplied by GitHub); keep that TXT.
2. Before switching domains, warn or back up user data stored only on liecfall.github.io. LocalStorage and session credentials do not migrate across origins; check export availability, sync and restore feasibility. Do not copy auth tokens to a new origin.
3. Ensure Supabase allows exact `https://meloralab.de/` and `https://meloralab.de/?auth=recovery` (current account.js constructs these); keep legitimate old redirect URLs during transition. Set Site URL to production host when HTTPS is operational.
4. Save the verified custom domain in repo Pages and use Netcup apex A records (185.199.108.153, .109.153, .110.153, .111.153) and www CNAME liecfall.github.io; remove conflicting parking-only records; do not use wildcard GitHub records. Record the original DNS values for rollback.
5. Verify HTTPS, Enforce HTTPS, redirect behavior, catalog/assets, auth registration and recovery with a test account. Avoid writing real production account data.
6. Merge the reviewed SEO branch (not before domain validation), verify published files, sitemap URLs and canonical links.
7. Add domain property in Search Console, save its TXT record in Netcup, verify, submit sitemap.xml and request indexing for the root and representative product URLs. Indexing and ranking are not guaranteed.

No DNS, auth configuration, domain setting, main-branch change, or Search Console submission is implied by this report.
