# MELORA Supabase accounts — setup

This repository remains a static GitHub Pages site. The browser uses the official Supabase JS v2 client; no server-side secret is included.

## 1. Create the Supabase project
1. Create a project in the Supabase dashboard.
2. Choose the data region yourself (EU region is recommended for an EU audience).
3. Wait until the database is ready.
4. Copy the Project URL and the public **publishable key** (or legacy anon key) from Project Settings → API.

Never put a secret key or `service_role` key in this repository.

## 2. Configure the client
Edit `supabase-config.js`:
- `url`: your Project URL
- `publishableKey`: your public publishable/anon key

These values are visible to visitors by design. Database access is protected by RLS, not by hiding the public key.

## 3. Configure Auth
In Authentication → URL Configuration:
- Site URL: `https://liecfall.github.io/foodscience/`
- Add Redirect URL: `https://liecfall.github.io/foodscience/`
- Keep the same path when testing the production GitHub Pages site.

Enable Email provider and email confirmations. The app redirects confirmation and recovery links to the existing repository page; it does not require a separate route that GitHub Pages might return as 404.

For a public launch, configure custom SMTP and verify sender/domain settings. The built-in email service is intended for limited testing.

## 4. Create tables and RLS
Review `supabase/schema.sql`, then paste it into Supabase SQL Editor and run it. It creates four user-owned tables and separate SELECT, INSERT, UPDATE and DELETE policies. Do not disable RLS.

## 5. Publish
Commit `supabase-config.js` with only the public URL and publishable key. GitHub Pages will serve the files from the repository root. No build step is required.

## Data model and sync behavior
- Diary entries are stored individually by `user_id + entry_id`; the original diary object is retained in JSONB.
- Favorites preserve MELORA catalog product IDs only.
- Notes and diary goal are stored as one row per user.
- Guest data remains under the original LocalStorage keys. Account data uses a user-specific local cache namespace.
- The browser storage keys keep their original `foodlab-` prefix so the MELORA rename can read existing data. The current GitHub Pages URL remains the callback URL for Supabase Auth.
- Import is explicit, adds only absent data, retains existing account notes, and leaves guest originals in place.
- The client compares the browser copy and the latest cloud copy against the last confirmed snapshot. Divergent edits are shown for explicit review. Choosing a version fetches the latest cloud value again before applying the choice.
- Updates use `updated_at` as an optimistic revision. The triggers in `schema.sql` must update that field on every change. Diary and favorite deletions use `deleted_at`; the local diary keeps an undo record.
- Offline edits stay in the browser. Ordinary logout retains the account copy. Removing the account copy from this browser requires explicit confirmation and a fresh, successful sync. Guest data remains separate.

## Manual verification checklist
1. Register a new email and confirm it using the email link.
2. Sign in with valid and invalid credentials.
3. Request a password reset and set a new password from the email link.
4. Reload the page and confirm the session is restored.
5. Sign out and verify the guest diary/notes/favorites are shown again.
6. Sign in as a second user on the same browser and verify the first user's cache is not shown.
7. In Supabase SQL Editor, test that user A cannot select/update/delete user B rows; test INSERT/UPDATE with a mismatched `user_id` is rejected.
8. Import guest data and repeat the import; verify no duplicates and no guest originals are removed.
9. Test offline edits and ordinary logout. Sign back in and confirm the pending edits and guest data are still available.
10. Sign in on two devices. Edit the same entry on both, check both conflict previews, change the cloud version again, and verify the client asks for a new decision.
11. Delete and undo a diary entry before synchronization, then repeat after a confirmed cloud deletion. Check both devices after the next sync.
12. Verify explicit logout with removal clears only that account’s browser copy, and that the option refuses to remove the copy if sync fails.

## Remaining manual configuration
- Supabase project creation, region choice, Auth settings, redirect URLs, SMTP, SQL execution, and public client config.
- End-to-end verification of real email delivery, RLS isolation, and two-device synchronization requires the configured Supabase project and test accounts.
- Before public launch, publish a privacy notice explaining email/account data, diary, favorites, notes, data region, export, and deletion request process.

## Проверка синхронизации на двух устройствах

1. **Выполняет владелец.** Используй отдельный тестовый проект и один тестовый аккаунт на устройствах A и B. Добавь порцию на A, синхронизируй A и B и сверь дату, массу и КБЖУ.
2. **Выполняет владелец.** Отключи сеть на A и B. Измени массу порции на B, удали её на A и перезагрузи A. Проверь доступность «Отменить». Повтори удаление, верни сеть сначала на B, затем на A. Должны появиться локальная и облачная версии конфликта. Выбери версию и сверь оба устройства.
3. **Выполняет владелец.** Удали тестовую запись и синхронизируй удаление. Обнови A и нажми «Отменить», снова синхронизируй оба устройства и проверь, что порция восстановлена один раз.
4. **Выполняет владелец.** Отключи сеть на A, добавь порцию и выйди обычной кнопкой. Проверь, что гостевые записи видны. После возвращения сети войди в тот же аккаунт на A и проверь, что правка дошла до B. После подтверждённой синхронизации попробуй выход с удалением копии, затем проверь, что гостевые данные и облачная запись сохранились.
5. **Выполняет владелец.** На тестовой базе проверь, что из двух конкурентных изменений с одним исходным `updated_at` проходит только одно. В тесте изоляции используй клиент двух авторизованных тестовых аккаунтов с действующими токенами, поскольку SQL Editor обычно выполняет команды от роли с обходом RLS. Для каждого набора проверь чужие SELECT, INSERT, UPDATE и DELETE, включая попытку изменить `user_id` собственной строки.

В файле схемы у всех четырёх таблиц включена RLS, политики привязывают доступ к `auth.uid()`, а INSERT и UPDATE проверяют новые значения `user_id`. У дневника и избранного составные первичные ключи. Триггеры `BEFORE UPDATE` есть у всех четырёх таблиц. Они используют `now()`, фиксированное в пределах транзакции, поэтому два UPDATE одной строки в транзакции могут иметь одинаковую версию. [Черновик функции с монотонной версией](drafts/monotonic-updated-at.sql) требует отдельного подтверждения и проверки на тестовом проекте.

## Удаление аккаунта

1. **Выполняет владелец.** Выбери отдельный тестовый проект Supabase. Если CLI ещё не настроен для этого проекта, выполни `supabase init` в тестовой рабочей копии. Проверь, что у функции включена проверка JWT на шлюзе.
2. **Выполняет владелец.** Проверь доступность встроенных переменных `SUPABASE_URL`, `SUPABASE_ANON_KEY` и `SUPABASE_SERVICE_ROLE_KEY` в среде Edge Functions. Ключ с правами `service_role` хранится в этой среде. Установи `MELORA_SITE_ORIGIN` в origin отдельной тестовой страницы, включая схему и порт, если он задан, без пути. Для страницы GitHub Pages достаточно значения по умолчанию `https://liecfall.github.io`.
3. **Выполняет владелец.** Из рабочей копии с файлом `supabase/functions/delete-account/index.ts` выполни `supabase functions deploy delete-account --project-ref <test-project-ref>`. Направь тестовую веб-копию только на этот проект с публичным ключом.
4. **Выполняет владелец.** Создай два тестовых аккаунта. В первом добавь дневник, избранное, блокнот и цель. Проверь экспорт, отказ без подтверждения и в офлайне, затем подтверди удаление. Сверь исчезновение пользователя Auth и всех четырёх наборов в тестовом проекте, сохранность данных второго аккаунта и невозможность повторного входа в удалённый аккаунт.
5. **Выполняет владелец.** Повтори на новом тестовом аккаунте с отмеченной очисткой браузера. Проверь, что ключи выбранного аккаунта исчезли, а гостевые записи и данные других аккаунтов остались. Если галочка снята, данные остаются в браузере, но прежний аккаунт больше недоступен. Экспорт до удаления даёт читаемую копию.
6. **Выполняет владелец.** Проверив тестовый проект, отдельно подтверди развёртывание для публичной страницы.

Supabase разъясняет [настройку секретов Edge Functions](https://supabase.com/docs/guides/functions/secrets), [проверку авторизации](https://supabase.com/docs/guides/functions/auth-headers) и [эффект удаления Auth-пользователя](https://supabase.com/docs/guides/auth/managing-user-data).

Локальный браузерный тест форм входа и фокуса запускается командой `node --test tests/account-auth.browser.cjs` с Playwright, доступным Node.js, и установленным Chrome. Для другого Chromium укажи его путь в `CHROMIUM_PATH`. Тест подставляет клиент Supabase и тестовую конфигурацию.
