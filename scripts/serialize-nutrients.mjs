// One row per product keeps the public script compact and data changes reviewable.
export function serializeNutrients(entries) {
  const rows = Object.entries(entries).map(([id, entry]) =>
    JSON.stringify(id) + ":" + JSON.stringify(entry)
  );
  return "{\n" + rows.join(",\n") + "\n}";
}
