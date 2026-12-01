# Production backup before the recipe-sync migration

Backup is required before applying `20261201_user_dishes.sql` to production.
The script never writes into the repository and never prints the database password.

## 1. Choose a backup directory outside the repository

Example: `C:\Users\<user>\MELORA-backups\2026-12-01`.

## 2. Get a connection string

Supabase Dashboard → Project Settings → Database → Connection string (session pooler).
Use the production project only for this backup. Store the URL in an environment variable:

```powershell
$env:DATABASE_URL = "postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres"
```

## 3. Run the backup

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/backup-production-sync.ps1 `
  -OutputDirectory "C:\Users\<user>\MELORA-backups\2026-12-01" `
  -PgDump "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe"
```

The script dumps `diary_entries`, `favorites`, `user_notes`, `user_settings`
(schema + data, custom format), writes SHA256 and refuses to write inside the repo.

## 4. Verify

```powershell
pg_restore --list <dump-file> | Select-String "diary_entries|favorites|user_notes|user_settings"
Get-FileHash <dump-file> -Algorithm SHA256
```

Compare the SHA256 with the value printed by the script. Keep the dump and checksum outside git.

## 5. Rollback readiness

- Rollback SQL: `supabase/rollback/20261201_user_dishes_rollback.sql`.
- It removes only the new table, trigger, function and policies; existing tables are untouched.
- Feature flag stays off, so rollback of the migration does not affect clients.
- Code rollback: `git revert` of the merge commit; site deploys from `main`.

## 6. What is NOT in the backup

- Supabase Auth users and sessions (managed by Supabase; do not modify).
- Storage objects (the site has no user uploads).
- Production logs.
