"use strict";

const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const target = JSON.parse(read("staging/staging-target.json"));
const production = JSON.parse(read("staging/production-target.json"));
const [mode, suppliedRef] = process.argv.slice(2);
if (!["rls","baseline","hardened","live"].includes(mode) ||
    !target.approvedAt || !target.approvedBy ||
    suppliedRef !== target.ref || target.ref === production.ref ||
    target.ref !== "mnexoodyzurttdglauuq") {
  console.error("REFUSED: supply mode and the approved staging project ref");
  process.exit(2);
}
const block = (file, tag) => {
  const sql = read(file);
  const start = "do $" + tag + "$";
  const end = "$" + tag + "$;";
  const first = sql.indexOf(start), last = sql.lastIndexOf(end);
  if (first < 0 || last <= first) throw new Error("Missing audit block " + tag);
  return sql.slice(first,last + end.length);
};
const rls = block("staging/pre-release-rls-all.sql","audit");
const revisions = block("staging/pre-release-revisions.sql","revision");
const parts = ["begin;", "set local melora.audit_target = '" + target.ref + "';"];
if (mode === "rls") {
  parts.push(rls);
} else if (mode === "baseline") {
  parts.push("set local melora.revision_test_mode = 'baseline';", revisions);
} else {
  // "live" checks the already-applied schema without executing any DDL.
  if (mode === "hardened") parts.push(read("supabase/drafts/pre-release-rls-hardening.sql"));
  parts.push(`do $metadata$
begin
  if (select count(*) from pg_policies where schemaname='public' and tablename in ('diary_entries','favorites','user_notes','user_settings','user_dishes') and (coalesce(qual,'') || coalesce(with_check,'')) like '%SELECT auth.uid()%') <> 20 then
    raise exception 'FAIL: expected 20 optimized policies';
  end if;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and proname in ('foodlab_set_updated_at','user_dishes_touch_updated_at') and not prosecdef and proconfig is not null) <> 2 then
    raise exception 'FAIL: functions not hardened';
  end if;
end
$metadata$;`);
  parts.push("savepoint rls_fixture;", rls, "rollback to savepoint rls_fixture;",
    "set local melora.revision_test_mode = 'hardened';", revisions);
}
parts.push("rollback;", "select 'PASS' as result, '" + mode + "' as mode;");
process.stdout.write(parts.join("\n") + "\n");
