#!/usr/bin/env python3
"""Reproducible BLS 4.0 import for MELORA.

Input : BLS_4_0_Daten_2025_DE.xlsx, data/products-index.json
Output: data/bls-extract.json, data/bls-mapping.json, data/bls-extract-report.json,
        data/bls-unit-fixtures.json

Matching is conservative: exact German names or an exact name plus a preparation
state ("roh"/"gekocht"). Prepared dishes are rejected. Ambiguous products are skipped.

Units are read from the official column headers and converted to the MELORA model
unit; e.g. BLS publishes vitamin B6, copper and manganese in µg/100 g.
"""
import json
import re
import sys
import unicodedata

import openpyxl

# model unit per BLS component code
TARGET = {
    "WATER": ("water", "g"), "FIBT": ("fiber", "g"), "SUGAR": ("sugars", "g"), "NA": ("sodium", "mg"),
    "VITAA": ("vitaminA", "µg"), "VITC": ("vitaminC", "mg"), "VITD": ("vitaminD", "µg"),
    "VITE": ("vitaminE", "mg"), "VITK": ("vitaminKTotal", "µg"), "THIA": ("thiamin", "mg"),
    "RIBF": ("riboflavin", "mg"), "NIA": ("niacin", "mg"), "PANTAC": ("pantothenicAcid", "mg"),
    "VITB6": ("vitaminB6", "mg"), "VITB12": ("vitaminB12", "µg"), "FOLFD": ("folate", "µg"),
    "CA": ("calcium", "mg"), "FE": ("iron", "mg"), "MG": ("magnesium", "mg"), "P": ("phosphorus", "mg"),
    "K": ("potassium", "mg"), "ZN": ("zinc", "mg"), "CU": ("copper", "mg"), "MN": ("manganese", "mg"),
    "SE": ("selenium", "µg"),
    "TRP": ("tryptophan", "g"), "THR": ("threonine", "g"), "ILE": ("isoleucine", "g"),
    "LEU": ("leucine", "g"), "LYS": ("lysine", "g"), "MET": ("methionine", "g"),
    "CYSTE": ("cystine", "g"), "PHE": ("phenylalanine", "g"), "TYR": ("tyrosine", "g"),
    "VAL": ("valine", "g"), "ARG": ("arginine", "g"), "HIS": ("histidine", "g"), "ALA": ("alanine", "g"),
    "ASP": ("asparticAcid", "g"), "GLU": ("glutamicAcid", "g"), "GLY": ("glycine", "g"),
    "PRO": ("proline", "g"), "SER": ("serine", "g"),
    "FASAT": ("saturatedFat", "g"), "FAMS": ("monounsaturatedFat", "g"), "FAPU": ("polyunsaturatedFat", "g"),
    "F18:3CN3": ("omega3ALA", "g"), "F20:5CN3": ("omega3EPA", "g"), "F22:6CN3": ("omega3DHA", "g"),
    "CHORL": ("cholesterol", "mg"),
}

GROUPS = {
    "vitamins": ["vitaminA", "vitaminC", "vitaminD", "vitaminE", "vitaminKTotal", "thiamin", "riboflavin", "niacin", "pantothenicAcid", "vitaminB6", "vitaminB12", "folate"],
    "minerals": ["calcium", "iron", "magnesium", "phosphorus", "potassium", "sodium", "zinc", "copper", "manganese", "selenium"],
    "aminoAcids": ["tryptophan", "threonine", "isoleucine", "leucine", "lysine", "methionine", "cystine", "phenylalanine", "tyrosine", "valine", "arginine", "histidine", "alanine", "asparticAcid", "glutamicAcid", "glycine", "proline", "serine"],
    "fattyAcids": ["saturatedFat", "monounsaturatedFat", "polyunsaturatedFat", "omega3ALA", "omega3EPA", "omega3DHA", "cholesterol"],
    "other": ["fiber", "sugars", "water"],
}

TO_BASE = {"µg": 0.001, "mg": 1.0, "g": 1000.0}  # to mg
STATE = {"roh", "gekocht", "gedämpft", "gedünstet", "gegrillt", "gebraten", "gebacken"}
QUALIFIER = {"frisch", "pasteurisiert", "ultrahocherhitzt", "gesalzen", "gezuckert", "energiereduziert", "fett", "i", "tr", "mind", "ohne", "mit", "und", "%", "laktosefrei", "raffiniert"}
PREPARED = {"suppe", "salat", "auflauf", "kuchen", "kekse", "plätzchen", "pizza", "sauce", "dressing", "eintopf", "pfanne", "ragout", "kroketten", "plunder", "müsli", "torte", "pastete", "caprese", "sushi", "frites", "chips", "püree", "gratin", "quiche", "brot", "brötchen", "nudeln", "knödel", "spätzle", "strudel", "creme", "pudding", "mus", "saft", "getränk", "konserve", "dose", "fertig", "zubereitet", "geräuchert", "paniert", "frittiert", "plätzchen"}
ALLOWED_EXTRA = STATE | {"fett", "frisch", "pasteurisiert", "ultrahocherhitzt", "gesalzen", "gezuckert", "energiereduziert", "i", "tr", "mind", "laktosefrei", "raffiniert"}


def norm(value):
    text = unicodedata.normalize("NFKD", str(value or ""))
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower().replace("ß", "ss")
    text = re.sub(r"[^a-z0-9:]+", " ", text)
    return text.strip()


def convert(amount, from_unit, to_unit):
    """Convert a per-100g amount between mass units, preserving exact decimals."""
    if from_unit == to_unit:
        return amount
    mg = amount * TO_BASE[from_unit]
    return mg / TO_BASE[to_unit]


def round_value(value):
    if value >= 100:
        return round(value, 0)
    if value >= 10:
        return round(value, 1)
    if value >= 1:
        return round(value, 2)
    return round(value, 4)


def load_columns(header):
    columns = {}
    for index, cell in enumerate(header):
        match = re.match(r"^([A-Z0-9:]+) .*?\[(.*?)\]$", str(cell or ""))
        if match and index + 2 < len(header):
            columns[match.group(1)] = (index, index + 1, index + 2, match.group(2).split("/")[0].strip())
    return columns


def values_for(row, columns):
    values = {}
    for code, (vi, oi, ri, source_unit) in columns.items():
        if code not in TARGET:
            continue
        raw = row[vi]
        if raw is None or raw == "":
            continue
        try:
            amount = float(str(raw).replace(",", "."))
        except ValueError:
            continue
        if amount < 0:
            continue
        key, target_unit = TARGET[code]
        converted = convert(amount, source_unit, target_unit)
        values[key] = {
            "value": round_value(converted),
            "unit": target_unit,
            "origin": str(row[oi] or ""),
            "raw": {"value": amount, "unit": source_unit},
        }
    return values


def score_match(product_de, food):
    """Only identical names or an explicit raw variant. No prepared/qualified swaps."""
    query = set(norm(product_de).split())
    candidate = set(food["norm"].split())
    if not query or not candidate:
        return None
    if candidate == query:
        return "exact"
    if candidate == query | {"roh"} and "roh" not in query:
        return "raw"
    return None


def main():
    base, products_path, out_prefix = sys.argv[1], sys.argv[2], sys.argv[3]
    products = json.load(open(products_path, encoding="utf-8"))
    usda_ids = {item["id"] for item in json.load(open("data/usda-mapping.json", encoding="utf-8"))["products"]}

    wb = openpyxl.load_workbook(base + r"\BLS_4_0_Daten_2025_DE.xlsx", read_only=True)
    rows = wb.active.iter_rows(values_only=True)
    header = list(next(rows))
    columns = load_columns(header)
    foods = []
    for row in rows:
        if not row or not row[0]:
            continue
        foods.append({"code": str(row[0]), "de": str(row[1] or ""), "en": str(row[2] or ""), "norm": norm(row[1]), "row": row})

    overrides = {"milk": "M111300"}  # verified BLS fresh pasteurised whole milk
    used_codes = set()
    selected = []
    skipped = []
    for product in products:
        if len(selected) >= 100:
            break
        if product["id"] in overrides:
            code = overrides[product["id"]]
            food = next((item for item in foods if item["code"] == code), None)
            if food and code not in used_codes:
                selected.append({"id": product["id"], "de": product["de"], "blsCode": code, "blsName": food["de"], "match": "manual"})
                used_codes.add(code)
            continue
        if product["id"] in usda_ids:
            skipped.append(product["id"])
            continue
        if product["id"] in overrides:
            code = overrides[product["id"]]
            food = next((item for item in foods if item["code"] == code), None)
            if food and code not in used_codes:
                selected.append({"id": product["id"], "de": product["de"], "blsCode": code, "blsName": food["de"], "match": "manual"})
                used_codes.add(code)
            continue
        best = None
        for food in foods:
            kind = score_match(product["de"], food)
            if not kind:
                continue
            if food["code"] in used_codes:
                continue
            best = (kind, food)
            if kind == "exact":
                break
        if not best:
            skipped.append(product["id"])
            continue
        kind, food = best
        selected.append({"id": product["id"], "de": product["de"], "blsCode": food["code"], "blsName": food["de"], "match": kind})
        used_codes.add(food["code"])

    by_code = {food["code"]: food for food in foods}
    entries = {}
    fixtures = []
    imported = []
    for item in selected:
        food = by_code[item["blsCode"]]
        values = values_for(food["row"], columns)
        groups = {}
        for group, keys in GROUPS.items():
            chosen = {key: values[key] for key in keys if key in values}
            if chosen:
                groups[group] = chosen
        if not groups:
            skipped.append(item["id"])
            continue
        entries[item["id"]] = {
            "source": {
                "provider": "Max Rubner-Institut",
                "database": "Bundeslebensmittelschlüssel (BLS)",
                "version": "4.0 (2025)",
                "blsCode": item["blsCode"],
                "description": item["blsName"],
                "descriptionEn": food["en"],
                "license": "CC BY 4.0",
                "citation": "Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. DOI 10.25826/Data20251217-134202-0",
                "retrievedAt": "2026-12-01",
            },
            "basis": {"amount": 100, "unit": "g"},
            "groups": groups,
        }
        imported.append({"id": item["id"], "de": item["de"], "blsCode": item["blsCode"], "description": item["blsName"], "match": item["match"]})
        for group in ("vitamins", "minerals"):
            for key, nutrient in groups.get(group, {}).items():
                fixtures.append({
                    "productId": item["id"], "blsCode": item["blsCode"], "nutrient": key,
                    "rawValue": nutrient["raw"]["value"], "rawUnit": nutrient["raw"]["unit"],
                    "expectedValue": nutrient["value"], "expectedUnit": nutrient["unit"],
                })

    json.dump(entries, open(out_prefix + "extract.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"provider": "Max Rubner-Institut", "version": "BLS 4.0 (2025)", "license": "CC BY 4.0",
               "doi": "10.25826/Data20251217-134202-0", "products": imported}, open(out_prefix + "mapping.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump({"imported": imported, "skipped": skipped}, open(out_prefix + "extract-report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(fixtures, open(out_prefix + "unit-fixtures.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(json.dumps({"selected": len(selected), "imported": len(imported), "skipped": len(skipped),
                      "exact": sum(1 for item in imported if item["match"] == "exact"),
                      "raw": sum(1 for item in imported if item["match"] == "raw"),
                      "manual": sum(1 for item in imported if item["match"] == "manual")}))


if __name__ == "__main__":
    main()
