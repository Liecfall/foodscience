#!/usr/bin/env python3
"""Verify the 48 reviewed foods against the pinned official USDA CSV zip (offline)."""
import argparse
import csv
import hashlib
import io
import json
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
# FDC nutrient IDs, not legacy nutrient numbers. Exact semantics and source units.
FIELDS = {
    'energy_kcal': (1008, 'KCAL'), 'protein_g': (1003, 'G'),
    'fat_g': (1004, 'G'), 'saturated_fat_g': (1258, 'G'),
    'monounsaturated_fat_g': (1292, 'G'), 'polyunsaturated_fat_g': (1293, 'G'),
    'cholesterol_mg': (1253, 'MG'), 'carbs_g': (1005, 'G'),
    'fiber_g': (1079, 'G'), 'sugars_g': (2000, 'G'), 'sodium_mg': (1093, 'MG'),
    'potassium_mg': (1092, 'MG'), 'calcium_mg': (1087, 'MG'),
    'iron_mg': (1089, 'MG'), 'magnesium_mg': (1090, 'MG'),
    'phosphorus_mg': (1091, 'MG'), 'zinc_mg': (1095, 'MG'),
    'vitamin_a_rae_ug': (1106, 'UG'), 'vitamin_c_mg': (1162, 'MG'),
    'vitamin_d_ug': (1114, 'UG'), 'vitamin_e_mg': (1109, 'MG'),
    'vitamin_k_ug': (1185, 'UG'),  # phylloquinone (K1), NOT total K
    'vitamin_b6_mg': (1175, 'MG'), 'vitamin_b12_ug': (1178, 'UG'),
    'folate_dfe_ug': (1190, 'UG'), 'thiamin_mg': (1165, 'MG'),
    'riboflavin_mg': (1166, 'MG'), 'niacin_mg': (1167, 'MG'),
    'caffeine_mg': (1057, 'MG'), 'alcohol_g': (1018, 'G'), 'water_g': (1051, 'G'),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(archive):
    batch = json.loads((ROOT / 'data/catalog-expansion.json').read_text(encoding='utf-8'), parse_float=Decimal)
    products = batch['products']
    sha = hashlib.sha256(archive.read_bytes()).hexdigest()
    require(sha == batch['source']['archiveSha256'], f'Archive hash differs: {sha}; re-audit before updating pin')
    ids = {p['source']['fdc_id'] for p in products}
    require(len(products) == len(ids) == 48, 'Expected 48 unique FDC IDs')
    require(len({p['id'] for p in products}) == 48, 'Duplicate product ID')
    with ZipFile(archive) as z:
        require(z.testzip() is None, 'Archive CRC failure')

        def rows(table):
            paths = [name for name in z.namelist() if name.endswith('/' + table + '.csv')]
            require(len(paths) == 1, f'Expected one {table}.csv')
            with io.TextIOWrapper(z.open(paths[0]), encoding='utf-8-sig', newline='') as stream:
                yield from csv.DictReader(stream)

        foods = {r['fdc_id']: r for r in rows('food') if r['fdc_id'] in ids}
        meta = {int(r['id']): r for r in rows('nutrient')}
        categories = {r['id']: r['description'] for r in rows('food_category')}
        legacy = {r['fdc_id'] for r in rows('sr_legacy_food') if r['fdc_id'] in ids}
        nutrients = defaultdict(lambda: defaultdict(list))
        mapped_ids = {str(f[0]) for f in FIELDS.values()}
        for r in rows('food_nutrient'):
            if r['fdc_id'] in ids and r['nutrient_id'] in mapped_ids:
                nutrients[r['fdc_id']][int(r['nutrient_id'])].append(r['amount'])
    require(set(foods) == ids == legacy, 'Missing SR Legacy FDC record')
    for key, (nid, unit) in FIELDS.items():
        require(meta[nid]['unit_name'] == unit, f'{key}: incorrect source unit')
    results = []
    for p in products:
        s, v = p['source'], p['values']
        fdc = s['fdc_id']
        row = foods[fdc]
        require(p['id'] == 'usda-' + fdc, f'{fdc}: mismatched stable catalog ID')
        require(row['description'] == s['usda_description'], f'{fdc}: descriptor mismatch')
        require(row['data_type'] == s['usda_data_type'] == 'sr_legacy_food', f'{fdc}: data type mismatch')
        require(set(v) <= set(FIELDS), f'{fdc}: unmapped field {set(v)-set(FIELDS)}')
        matched = missing = 0
        for key, (nid, unit) in FIELDS.items():
            vals = nutrients[fdc][nid]
            require(len(vals) <= 1, f'{fdc}: duplicate nutrient rows {nid}')
            present = len(vals) == 1 and vals[0] != ''
            require((key in v) == present, f'{fdc} {key}: mismatch in measurement availability')
            if present:
                require(Decimal(v[key]) == Decimal(vals[0]), f'{fdc} {key}: {v[key]} != {vals[0]} {unit}')
                matched += 1
            else:
                missing += 1
        results.append({'id': p['id'], 'matched': matched, 'missing': missing,
                        'usdaCategory': categories[row['food_category_id']], 'category': p['category']})
    total_matched = sum(r['matched'] for r in results)
    total_missing = sum(r['missing'] for r in results)
    require(total_matched == batch['source']['matchedValues'], 'Recorded matched sum differs')
    require(total_missing == batch['source']['missingValues'], 'Recorded missing sum differs')
    return {'archiveSha256': sha, 'products': len(results), 'matched': total_matched,
            'missing': total_missing, 'results': results}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path, help='Official USDA SR Legacy CSV zip; never store the archive in the repo')
    args = parser.parse_args()
    print(json.dumps(verify(args.archive), indent=2, ensure_ascii=False))
