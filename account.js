(function () {
  "use strict";
  const CFG = window.MELORALAB_SUPABASE_CONFIG || window.FOODLAB_SUPABASE_CONFIG || {};
  const scriptURL = document.currentScript?.src || location.href;
  const READY = window.MeloralabAccountReady = {};
  let resolveReady;
  READY.promise = new Promise(resolve => { resolveReady = resolve; });
  let client = null, user = null, busy = false, syncTimer = 0, syncTask = null;
  let retryAttempt = 0, retryTimer = 0;
  const RETRY_MAX = 5;
  let epoch = 0, again = false, lastStatus = "", lastKind = "", recovery = false;
  let conflicts = [], statuses = {}, cleanEpoch = -1, resolving = false;
  const $ = id => document.getElementById(id);
  const keys = { diary: "foodlab-nutrition-diary-v1", favorites: "foodlab-favorites-v1", notes: "foodlab-free-notes-v1", settings: "foodlab-diary-settings-v1" };
  const undoKey = "foodlab-diary-undo-v1";
  const dishesKey = "foodlab-dishes-v1";
  const recipeAllergensKey = "melora-recipe-allergens-v2"; // recipe-intelligence-ui.js
  const dishesEnabled = () => { try { return window.MeloraDishSync?.enabled(localStorage) === true; } catch { return false; } };
  let dishesAvailable = false, dishesChecked = false, deletingAccount = false;
  const activeNames = () => [...Object.keys(keys), ...(dishesEnabled() ? ["dishes"] : [])];
  const missingTable = error => ["42P01", "PGRST205"].includes(error?.code) ||
    error?.status === 404 || /does not exist|Could not find the table/i.test(error?.message || "");
  const diaryBackupKey = "foodlab-nutrition-diary-v1-backup-v2";
  const datasetOf = key => key === dishesKey ? (dishesEnabled() ? "dishes" : undefined) : Object.keys(keys).find(name => keys[name] === key);
  const prefix = id => "foodlab-user:" + id + ":";
  const scoped = key => user && (datasetOf(key) || key === undoKey || key === diaryBackupKey || key === dishesKey) ? prefix(user.id) + key : key;
  const lang = () => document.documentElement.lang === "de" ? "de" : "ru";
  const tr = (ru, de) => lang() === "de" ? de : ru;
  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function status(message, kind = "") {
    lastStatus = message; lastKind = kind;
    const el = $("accountStatus");
    if (el) {
      if (el.textContent !== message) el.textContent = message;
      el.dataset.kind = kind;
    }
    const btn = $("accountBtn");
    if (btn) btn.title = message;
  }
  function changed() { window.dispatchEvent(new Event("meloralab:account-data-loaded")); }
  function datasetMode(name) {
    if (!user) return "local";
    if (conflicts.some(item => item.dataset === name)) return "conflict";
    if (name === "dishes" && dishesEnabled() && dishesChecked && !dishesAvailable) return "unavailable";
    return statuses[name] || "pending";
  }
  function getState() {
    return {
      signedIn: Boolean(user),
      scope: user?.id || null,
      datasets: Object.fromEntries(activeNames().map(name => [name, datasetMode(name)])),
      conflicts: conflicts.map(item => window.MeloralabSync.copy(item))
    };
  }
  function publishState() {
    const el = $("accountLogoutDelete");
    if (el) el.hidden = !user || cleanEpoch !== epoch;
    const review = $("accountReviewConflicts");
    if (review) review.hidden = !conflicts.length;
    window.dispatchEvent(new CustomEvent("meloralab:sync-state", { detail: getState() }));
  }
  function markDataset(name) {
    statuses[name] = "pending";
    cleanEpoch = -1;
    publishState();
  }
  window.MeloralabStore = {
    getItem(key) { return localStorage.getItem(scoped(key)); },
    setItem(key, value) {
      localStorage.setItem(scoped(key), value);
      const dataset = datasetOf(key);
      if (user && dataset) {
        markDataset(dataset);
        status(tr("Сохранено на устройстве; ожидает отправки.", "Lokal gespeichert; Übertragung ausstehend."), "pending");
        window.dispatchEvent(new CustomEvent("meloralab:local-data-changed", { detail: { key } }));
      }
    },
    removeItem(key) {
      if (user && datasetOf(key)) {
        const value = key === keys.diary ? JSON.stringify({version:2,entries:[]}) : key === keys.favorites ? JSON.stringify({version:1,items:[]}) : key === keys.settings ? JSON.stringify({goal:null}) : "";
        this.setItem(key, value);
      } else localStorage.removeItem(scoped(key));
    }
  };
  function renderButton() {
    const btn = $("accountBtn");
    if (btn) { btn.textContent = user ? tr("Аккаунт", "Konto") : tr("Войти", "Anmelden"); btn.setAttribute("aria-label", btn.textContent); }
  }
  function openDialog() {
    const dialog = $("accountDialog");
    if (!dialog || dialog.open) return;
    const opener = document.activeElement;
    dialog.showModal();
    window.MeloralabModalFocus?.open(dialog, opener);
  }
  function closeDialog() {
    const dialog = $("accountDialog");
    if (!dialog?.open) return;
    const focus = window.MeloralabModalFocus;
    const opener = focus?.release(dialog);
    dialog.close();
    if (opener) focus.focus(opener, $("accountBtn"), $("mobileMoreBtn"));
  }
  function ensureUI() {
    $("accountBtn")?.addEventListener("click", () => user ? showAccount() : showAuth("login"));
    $("accountClose")?.addEventListener("click", closeDialog);
    $("accountDialog")?.addEventListener("click", e => { if (e.target === $("accountDialog")) closeDialog(); });
    $("accountDialog")?.addEventListener("cancel", event => {
      event.preventDefault();
      closeDialog();
    });
    window.addEventListener("meloralab:account-language", renderButton);
    window.addEventListener("online", updateDeleteConfirmation);
    window.addEventListener("offline", updateDeleteConfirmation);
    renderButton();
  }
  function showAuth(mode = "login", email = "") {
    const box = $("accountContent"); if (!box) return;
    if (!client) { box.innerHTML = '<h2 id="accountDialogTitle">'+tr("Аккаунты недоступны", "Konten nicht verfügbar")+'</h2><p>'+tr("Проверь настройку Supabase и подключение к сети.", "Supabase-Konfiguration und Netzwerk prüfen.")+'</p>'; openDialog(); return; }
    const titles = { login: tr("Вход в MELORA","Bei MELORA anmelden"), register: tr("Создать аккаунт","Konto erstellen"), reset: tr("Восстановить пароль","Passwort zurücksetzen"), password: tr("Новый пароль","Neues Passwort") };
    let fields = mode === "password" ? "" : '<label for="authEmail">Email</label><input id="authEmail" name="email" type="email" spellcheck="false" autocomplete="email" required maxlength="254">';
    if (mode !== "reset") fields += '<label for="authPassword">'+tr("Пароль","Passwort")+'</label><div class="auth-password"><input id="authPassword" name="password" type="password" autocomplete="'+(mode === "login" ? "current-password" : "new-password")+'" minlength="8" required><button type="button" id="toggleAuthPassword" aria-label="'+tr("Показать пароль","Passwort anzeigen")+'">◉</button></div>';
    box.innerHTML = '<div class="kicker">MELORA / ACCOUNT</div><h2 class="account-title" id="accountDialogTitle">'+titles[mode]+'</h2><form class="auth-form" id="authForm">'+fields+'<p id="authMessage" role="status" aria-live="polite"></p><button class="btn" type="submit" data-auth-submit>'+tr("Продолжить","Weiter")+'</button></form><div class="auth-links">'+(mode === "password" ? "" : ["login","register","reset"].filter(x => x !== mode).map(x => '<button type="button" data-auth-mode="'+x+'">'+titles[x]+'</button>').join(""))+'</div>';
    box.querySelectorAll("[data-auth-mode]").forEach(b => b.onclick = () => { if (!busy) showAuth(b.dataset.authMode, $("authEmail")?.value); });
    if ($("authEmail")) $("authEmail").value = email;
    $("toggleAuthPassword")?.addEventListener("click", e => {
      const input = $("authPassword"), show = input.type === "password";
      input.type = show ? "text" : "password";
      e.currentTarget.setAttribute("aria-label", show ? tr("Скрыть пароль","Passwort verbergen") : tr("Показать пароль","Passwort anzeigen"));
    });
    $("authForm").onsubmit = async e => {
      e.preventDefault(); if (busy) return;
      busy = true; const button = e.currentTarget.querySelector("[data-auth-submit]"), message = $("authMessage"); button.disabled = true;
      const passwordInput = $("authPassword");
      try {
        const email = $("authEmail")?.value.trim(), password = passwordInput?.value;
        const redirect = location.origin + location.pathname;
        let result;
        if (mode === "register") result = await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}});
        else if (mode === "reset") result = await client.auth.resetPasswordForEmail(email,{redirectTo:redirect+"?auth=recovery"});
        else if (mode === "password") result = await client.auth.updateUser({password});
        else result = await client.auth.signInWithPassword({email,password});
        if (result.error) throw result.error;
        if (mode === "register") message.textContent = tr("Проверь почту для подтверждения адреса.","Bitte bestätige deine E-Mail-Adresse im Postfach.");
        else if (mode === "reset") message.textContent = tr("Если адрес зарегистрирован, придёт письмо для восстановления.","Falls die Adresse registriert ist, erhältst du eine E-Mail.");
        else { if (mode === "password") { recovery = false; history.replaceState(null,"",location.pathname+location.hash); } closeDialog(); }
      } catch (error) {
        message.textContent = friendlyError(error);
      }
      finally {
        if (passwordInput) passwordInput.value = "";
        busy = false;
        button.disabled = false;
      }
    };
    openDialog(); ($("authEmail") || $("authPassword"))?.focus();
  }
  function friendlyError(error) {
    const text = String(error?.message || "");
    if (error?.code === "SYNC_CONFLICT") return tr("Конфликт версий. Выбери, какую версию оставить.","Versionskonflikt. Wähle, welche Version bleiben soll.");
    if (error?.code === "SYNC_STALE") return tr("Облачная запись изменилась во время отправки. Локальные данные сохранены. Повтори синхронизацию.","Beim Übertragen wurde ein Eintrag im Konto geändert. Lokale Daten bleiben erhalten. Wiederhole die Synchronisierung.");
    if (/invalid login credentials/i.test(text)) return tr("Неверный email или пароль.","E-Mail oder Passwort falsch.");
    if (/email not confirmed/i.test(text)) return tr("Подтверди адрес по ссылке из письма.","Bitte bestätige deine E-Mail-Adresse.");
    if (/fetch|network/i.test(text)) return tr("Нет соединения. Локальные данные сохранены.","Keine Verbindung. Lokale Daten bleiben erhalten.");
    return tr("Операция не завершена. Проверь подключение и настройки; локальные данные не удалены.","Vorgang nicht abgeschlossen. Verbindung und Einstellungen prüfen; lokale Daten wurden nicht gelöscht.");
  }
  function showAccount() {
    if (!user) return showAuth();
    $("accountContent").innerHTML = '<div class="kicker">MELORA / ACCOUNT</div><h2 id="accountDialogTitle" class="account-title">'+tr("Личный кабинет","Mein Konto")+'</h2><p>'+esc(user.email || "")+'</p><p id="accountStatus" role="status" aria-live="polite"></p><p class="account-copy">'+tr("При обычном выходе копия данных аккаунта остаётся в этом браузере.","Bei der normalen Abmeldung bleibt eine Kopie der Kontodaten in diesem Browser.")+'</p><div class="account-actions"><button type="button" class="btn ghost" id="accountSync">'+tr("Синхронизировать","Synchronisieren")+'</button><button type="button" class="btn ghost" id="accountReviewConflicts" hidden>'+tr("Выбрать версии","Versionen auswählen")+'</button><button type="button" class="btn ghost" id="accountImport">'+tr("Перенести гостевые данные","Gastdaten übertragen")+'</button><button type="button" class="btn ghost" id="accountExport">'+tr("Экспортировать мои данные","Meine Daten exportieren")+'</button><button type="button" class="btn" id="accountLogout">'+tr("Выйти","Abmelden")+'</button><button type="button" class="btn ghost" id="accountLogoutDelete" hidden>'+tr("Выйти и удалить копию","Abmelden und lokale Kopie löschen")+'</button></div>';
    $("accountContent").insertAdjacentHTML("beforeend", `<div class="account-danger"><button type="button" class="btn ghost" id="accountDelete">${tr(
      "Удалить аккаунт и облачные данные", "Konto und Cloud-Daten löschen"
    )}</button></div>`);
    $("accountDelete").onclick = showDeleteAccount;
    $("accountSync").onclick = () => { if (!busy) syncNow(); };
    $("accountImport").onclick = showImport;
    $("accountExport").onclick = exportData;
    $("accountLogout").onclick = () => logout();
    $("accountLogoutDelete").onclick = () => logout(true);
    $("accountReviewConflicts").onclick = () => { closeDialog(); window.dispatchEvent(new Event("meloralab:show-conflicts")); };
    status(lastStatus || tr("Облачное сохранение ещё не подтверждено.","Cloud-Speicherung noch nicht bestätigt."), lastKind);
    publishState();
    openDialog();
  }
  function deletionConfirmed(value, email) {
    const input = String(value ?? "").trim();
    return input.toLocaleUpperCase(lang()) === tr("УДАЛИТЬ", "LÖSCHEN") ||
      Boolean(email && input.toLowerCase() === email.toLowerCase());
  }

  function updateDeleteConfirmation() {
    const submit = $("accountDeleteSubmit");
    if (!submit) return;
    submit.disabled = busy || offline() || !deletionConfirmed($("accountDeleteConfirm").value, user?.email);
    const message = $("accountDeleteMessage");
    if (offline()) {
      message.dataset.kind = "offline";
      message.textContent = tr("Для удаления нужно подключение к интернету.", "Zum Löschen ist eine Internetverbindung erforderlich.");
    } else if (message.dataset.kind === "offline") {
      message.dataset.kind = "";
      message.textContent = "";
    }
  }

  function showDeleteAccount() {
    if (!user || busy) return;
    const heading = tr("Удалить аккаунт и облачные данные", "Konto und Cloud-Daten löschen");
    $("accountContent").innerHTML = '<h2 class="account-title" id="accountDialogTitle">'+heading+'</h2>'+
      '<p>'+tr(
        "Будут удалены аккаунт, email, дневник, избранное, блокнот и цель калорий в облаке. Действие нельзя отменить.",
        "Dein Konto, deine E-Mail-Adresse sowie Tagebuch, Favoriten, Notizbuch und Kalorienziel in der Cloud werden dauerhaft gelöscht."
      )+'</p><p>'+tr(
        "Копия в этом браузере останется, если не отметить её удаление. Гостевые данные сохранятся. После удаления снова войти в этот аккаунт нельзя.",
        "Die Kopie in diesem Browser bleibt erhalten, wenn du ihre Löschung nicht auswählst. Gastdaten bleiben erhalten. Eine erneute Anmeldung bei diesem Konto ist danach nicht möglich."
      )+'</p><p class="account-copy">'+tr(
        "Сначала экспортируй данные, если хочешь сохранить доступ к ним. Неотправленные изменения есть только в браузере.",
        "Exportiere deine Daten zuerst, wenn du sie behalten möchtest. Nicht synchronisierte Änderungen liegen nur im Browser."
      )+'</p><button type="button" class="btn ghost" id="accountDeleteExport">'+tr(
        "Экспортировать мои данные","Meine Daten exportieren"
      )+'</button><form class="auth-form" id="accountDeleteForm"><label for="accountDeleteConfirm">'+tr(
        "Введи УДАЛИТЬ или email аккаунта", "Gib LÖSCHEN oder die E-Mail-Adresse deines Kontos ein"
      )+'</label><input id="accountDeleteConfirm" name="confirmation" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="254" aria-describedby="accountDeleteMessage">'+
      '<label class="account-delete-copy"><input type="checkbox" id="accountDeleteCopy" name="removeCopy"> '+tr(
        "Удалить данные этого аккаунта также из браузера", "Kontodaten auch aus diesem Browser löschen"
      )+'</label><p id="accountDeleteMessage" class="auth-message" role="status"></p><button type="submit" id="accountDeleteSubmit" class="btn" disabled>'+heading+
      '</button><button type="button" id="accountDeleteBack" class="btn ghost">'+tr("Назад", "Zurück")+'</button></form>';
    $("accountDeleteExport").onclick = exportData;
    $("accountDeleteBack").onclick = () => { if (!busy) { showAccount(); $("accountDelete").focus(); } };
    $("accountDeleteConfirm").oninput = updateDeleteConfirmation;
    $("accountDeleteForm").onsubmit = event => {
      event.preventDefault();
      deleteAccount($("accountDeleteConfirm").value, $("accountDeleteCopy").checked);
    };
    updateDeleteConfirmation();
    $("accountDeleteConfirm").focus();
  }

  function deletionNotice(message) {
    status(message, "success");
    if (!document.createElement) return;
    let notice = $("accountNotice");
    if (!notice) {
      notice = document.createElement("p");
      notice.id = "accountNotice";
      notice.className = "account-notice";
      notice.setAttribute("role", "status");
      document.body.appendChild(notice);
    }
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(deletionNotice.timer);
    deletionNotice.timer = setTimeout(() => { notice.hidden = true; }, 8000);
  }

  async function deleteAccount(confirmation, removeCopy = false) {
    if (!user || !client || busy || resolving || offline() || !deletionConfirmed(confirmation, user.email)) return false;
    const id = user.id, token = epoch, authClient = client;
    const submit = $("accountDeleteSubmit"), message = $("accountDeleteMessage");
    busy = true;
    deletingAccount = true;
    clearTimeout(syncTimer);
    if (submit) submit.disabled = true;
    if (message) message.textContent = tr("Удаляем…", "Konto wird gelöscht…");
    try {
      if (syncTask) await bounded(syncTask, 5000);
      guard(id, token);
      const { data, error } = await bounded(authClient.auth.getSession(), 5000);
      if (error) throw error;
      guard(id, token);
      const session = data?.session;
      if (session?.user?.id !== id || !session.access_token || offline()) throw new Error("Session unavailable");

      const result = await authClient.functions.invoke("delete-account", {
        method: "POST", headers: { Authorization: "Bearer " + session.access_token },
        timeout: 30000
      });
      if (result.error || result.data?.data?.deleted !== true) throw new Error("Account deletion not confirmed");
      await finishAccountDeletion(id, token, authClient, removeCopy);
      return true;
    } catch {
      if (user?.id === id && epoch === token) {
        const failure = tr("Подтверждение удаления не получено. Проверь подключение и состояние аккаунта.",
          "Die Löschung wurde nicht bestätigt. Prüfe deine Verbindung und den Kontostatus.");
        if (message) { message.dataset.kind = "error"; message.textContent = failure; }
        status(failure, "error");
      }
      return false;
    } finally {
      busy = false;
      deletingAccount = false;
      if (user) scheduleSync();
      updateDeleteConfirmation();
    }
  }

  async function finishAccountDeletion(id, token, authClient, removeCopy) {
    let cleanupFailed = false;
    if (user?.id === id && epoch === token && client === authClient) {
      try { await leaveOffline(authClient); }
      catch {
        cleanupFailed = true;
        if (user?.id === id && epoch === token) await onAuthChange(null).catch(() => {});
      }
    }
    try { if (removeCopy) clearUserCache(id, true, true, true); }
    catch { cleanupFailed = true; }
    if (user) return;
    closeDialog();
    deletionNotice(cleanupFailed
      ? tr("Аккаунт удалён. Не удалось полностью очистить данные сеанса или локальную копию.",
        "Das Konto wurde gelöscht. Die Sitzungsdaten oder die lokale Kopie konnten nicht vollständig entfernt werden.")
      : tr("Аккаунт удалён.", "Das Konto wurde gelöscht."));
  }

  function validGoal(value) { return value === null || typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 100000; }
  function readValues(id, includeDishes = dishesEnabled()) {
    const out = {};
    for (const [name,key] of Object.entries(keys)) {
      const raw = localStorage.getItem(prefix(id)+key); if (raw === null) continue;
      if (name === "notes") { out.notes = raw; continue; }
      const parsed = JSON.parse(raw);
      if (name === "settings") { if (!parsed || !validGoal(parsed.goal)) throw new Error("Invalid settings"); out.settings = {goal:parsed.goal}; continue; }
      if (!(name === "diary" && Array.isArray(parsed)) && parsed?.version !== (name === "diary" ? 2 : 1)) throw new Error("Unsupported collection version");
      const rows = name === "diary" ? (Array.isArray(parsed) ? parsed : parsed?.entries) : parsed?.items;
      if (!Array.isArray(rows)) throw new Error("Invalid collection");
      if (name === "favorites" && rows.some(x => x?.source !== "catalog")) throw new Error("Invalid favorite source");
      window.MeloralabSync.planCollection({base:[],local:rows,remote:[]}); out[name] = rows;
    }
    if (includeDishes) {
      const raw = localStorage.getItem(prefix(id) + dishesKey);
      if (raw !== null) {
        const parsed = window.MeloraDishSync.parse(raw);
        window.MeloralabSync.planCollection({ base: [], local: parsed.items, remote: [] });
        out.dishes = parsed.items;
      }
    }
    return out;
  }
  const baseKey = id => prefix(id)+"foodlab-sync-base-v1";
  const conflictKey = id => prefix(id)+"foodlab-sync-conflicts-v1";
  function readBase(id) {
    const raw = localStorage.getItem(baseKey(id)); if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !parsed.values || typeof parsed.values !== "object" || Array.isArray(parsed.values)) throw new Error("Invalid sync snapshot");
    window.MeloralabSync.canonical(parsed.values); return parsed.values;
  }
  function isDiaryDeletionConfirmed(id) {
    if (!user) return false;
    try {
      const snapshot = JSON.parse(localStorage.getItem(baseKey(user.id)) || "null");
      return snapshot?.version === 1 && Array.isArray(snapshot.deletedDiary) && snapshot.deletedDiary.includes(id);
    } catch { return false; }
  }
  function writeBase(id, cloud) {
    const deletedDiary = cloud.rows.diary.filter(row => row.deleted_at).map(row => row.entry_id);
    localStorage.setItem(baseKey(id), JSON.stringify({ version: 1, values: cloud.values, deletedDiary }));
  }
  function guard(id, token) { if (user?.id !== id || epoch !== token) throw new Error("Account changed"); }
  const definitions = {
    diary:{table:"diary_entries",pk:"entry_id",collection:true},
    favorites:{table:"favorites",pk:"favorite_key",collection:true},
    notes:{table:"user_notes",pk:"user_id"}, settings:{table:"user_settings",pk:"user_id"},
    dishes:{table:"user_dishes",pk:"dish_id",collection:true,optional:true}
  };
  async function fetchCloud(id, token) {
    const cloud = {}, rows = {};
    if (dishesEnabled()) { dishesChecked = false; dishesAvailable = false; }
    for (const [name,def] of Object.entries(definitions)) {
      if (def.optional && !dishesEnabled()) continue;
      let all = [], start = 0;
      while (true) {
        guard(id,token);
        const result = await client.from(def.table).select("*").eq("user_id",id).order(def.pk).range(start,start+199);
        if (result.error) {
          if (def.optional && missingTable(result.error)) { dishesChecked = true; dishesAvailable = false; break; }
          throw result.error;
        }
        guard(id,token);
        if (!Array.isArray(result.data)) throw new Error("Incomplete cloud response");
        all.push(...result.data);
        if (result.data.length < 200) break;
        start += 200;
      }
      if (def.optional && dishesChecked && !dishesAvailable) continue;
      rows[name] = all;
      if (def.optional) { dishesChecked = true; dishesAvailable = true; }
      const active = all.filter(x => !x.deleted_at);
      if (name === "diary") { if (active.some(x=>!x.data || x.data.id!==x.entry_id)) throw new Error("Invalid remote diary"); cloud.diary = active.map(x=>x.data); }
      else if (name === "favorites") { if (active.some(x=>x.source!=="catalog" || x.favorite_key!=="catalog:"+x.catalog_product_id)) throw new Error("Invalid remote favorite"); cloud.favorites = active.map(x=>({source:"catalog",id:x.catalog_product_id})); }
      else if (name === "dishes") {
        if (active.some(x => !x.data || x.data.id !== x.dish_id)) throw new Error("Invalid remote dish");
        cloud.dishes = active.map(x => x.data);
      }
      else if (active.length) {
        if (active.length !== 1) throw new Error("Invalid singleton");
        if (name === "notes") { if (typeof active[0].content !== "string") throw new Error("Invalid note"); cloud.notes = active[0].content; }
        else { if (!validGoal(active[0].goal)) throw new Error("Invalid goal"); cloud.settings = {goal:active[0].goal}; }
      }
    }
    return {values:cloud,rows};
  }
  function plans(base, local, remote) {
    const result = {}, conflicts = [];
    for (const [name,def] of Object.entries(definitions)) {
      if (def.optional && (!dishesEnabled() || (dishesChecked && !dishesAvailable))) continue;
      const present = Object.prototype.hasOwnProperty.call(local,name);
      const value = present ? local[name] : base !== null ? base[name] : remote[name];
      if (def.collection) {
        const knownBase = name === "dishes" && base !== null && !Object.prototype.hasOwnProperty.call(base, "dishes") ? null : base;
        result[name] = window.MeloralabSync.planCollection({base:knownBase===null?null:knownBase[name]||[],local:value||[],remote:remote[name]||[]});
        conflicts.push(...result[name].conflicts.map(x=>({dataset:name,...x})));
      } else {
        const p = window.MeloralabSync.planValue({known:base!==null,base:base?.[name],local:value,remote:remote[name]});
        result[name] = {merged:p.value,operations:p.action==="none"||p.action==="conflict"?[]:[{action:p.action,value:p.value}],conflicts:[]};
        if (p.action === "conflict") conflicts.push({dataset:name,base:base?.[name],local:value,remote:remote[name]});
      }
    }
    return {result,conflicts};
  }
  function rowFor(cloud, dataset, id, userId) {
    const {pk,collection} = definitions[dataset];
    const key = dataset === "favorites" ? "catalog:" + id : collection ? id : userId;
    return (cloud.rows[dataset] || []).find(row => row[pk] === key);
  }
  function preview(base, local, cloud, userId) {
    const plan = plans(base, local, cloud.values);
    const items = plan.conflicts.slice();
    const dishBaseUnknown = base === null || !Object.prototype.hasOwnProperty.call(base, "dishes");
    if (base === null) {
      for (const name of ["diary", "favorites"]) {
        if (!plan.result[name]) continue;
        for (const op of plan.result[name].operations) {
          if (rowFor(cloud, name, op.id, userId)?.deleted_at) items.push({dataset:name,id:op.id,local:op.value,reason:"unknown-baseline-tombstone"});
        }
      }
      const journal = JSON.parse(localStorage.getItem(prefix(userId)+undoKey) || "null");
      if (journal !== null) {
        if (journal.version !== 1 || !Array.isArray(journal.batches) ||
          !journal.batches.every(batch => Array.isArray(batch) &&
            batch.every(record=>typeof record?.entry?.id==="string" && record.entry.id.trim()))) throw new Error("Invalid diary undo journal");
        const absent = new Set(journal.batches.flat().map(record=>record.entry.id));
        for (const row of local.diary || []) absent.delete(row.id);
        for (const remote of cloud.values.diary || []) {
          if (absent.has(remote.id)) items.push({dataset:"diary",id:remote.id,remote,reason:"unknown-baseline-local-delete"});
        }
      }
    }
    if (dishesEnabled()) {
      for (const dish of local.dishes || []) {
        const row = rowFor(cloud, "dishes", dish.id, userId);
        if (!row?.deleted_at) continue;
        const entry = window.MeloraDishSync?.restoreEntry(localStorage, userId, dish.id);
        const baseDish = (base?.dishes || []).find(item => item.id === dish.id);
        const localChanged = base === null || !baseDish || !window.MeloralabSync.equal(dish, baseDish);
        if ((!entry || entry.revision !== row.updated_at) && localChanged) {
          items.push({ dataset: "dishes", id: dish.id, local: dish, reason: "tombstone-conflict" });
        }
      }
    }
    const unique = [];
    const seen = new Set();
    for (const item of items) {
      const key = item.dataset + ":" + (item.id ?? "");
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }
    return {
      plan,
      items: unique.map(({dataset,id,local,remote,reason}) => ({
        dataset,
        ...(id === undefined ? {} : {id}),
        ...(local === undefined ? {} : {local}),
        ...(remote === undefined ? {} : {remote}),
        ...(reason ? {reason} : {}),
        revision: rowFor(cloud, dataset, id, userId)?.updated_at || null
      }))
    };
  }
  function rememberConflicts(id, items) {
    conflicts = items;
    cleanEpoch = -1;
    if (items.length) localStorage.setItem(conflictKey(id), JSON.stringify({version:1,items}));
    else localStorage.removeItem(conflictKey(id));
    publishState();
  }
  function conflict(id, items) {
    rememberConflicts(id, items);
    const error = new Error("Sync conflict"); error.code = "SYNC_CONFLICT"; throw error;
  }
  function stale() {
    const error = new Error("Remote revision changed"); error.code = "SYNC_STALE"; throw error;
  }
  async function applyOperation(id, token, name, op, remote) {
      guard(id,token);
      const def = definitions[name];
      const pk = name === "favorites" ? "catalog:"+op.id : def.collection ? op.id : id;
      const existing = rowFor(remote, name, op.id, id);
      const restoreEntry = name === "dishes" && op.action !== "delete" ? window.MeloraDishSync?.restoreEntry(localStorage, id, op.id) : null;
      if (name === "dishes" && existing?.deleted_at && op.action !== "delete") {
        if (!restoreEntry || restoreEntry.revision !== existing.updated_at) stale();
      }
      if (name === "dishes" && existing && !existing.deleted_at && op.action !== "delete" && window.MeloralabSync.equal(existing.data, op.value)) {
        if (restoreEntry) window.MeloraDishSync.consumeRestore(localStorage, id, op.id);
        return;
      }
      let payload;
      if (name === "dishes") payload = {data:op.value,deleted_at:null};
      else if (name === "diary") payload = {data:op.value,deleted_at:null};
      else if (name === "favorites") payload = {source:"catalog",catalog_product_id:op.id,deleted_at:null};
      else if (name === "notes") payload = {content:op.value};
      else payload = {goal:op.value?.goal??null};
      if (op.action === "delete") {
        if (!def.collection) throw new Error("Singleton must be explicitly cleared");
        payload = {deleted_at:new Date().toISOString()};
      }
      let query;
      if (existing) {
        if (typeof existing.updated_at !== "string" || !existing.updated_at) throw new Error("Missing remote revision");
        query = client.from(def.table).update(payload).eq("user_id",id).eq(def.pk,pk).eq("updated_at",existing.updated_at).select("*");
      } else {
        if (op.action !== "insert") stale();
        query = client.from(def.table).insert({...payload,user_id:id,[def.pk]:pk}).select("*");
      }
      const result = await query; guard(id,token);
      if (result.error?.code === "23505") stale();
      if (result.error) throw result.error;
      if (!Array.isArray(result.data) || result.data.length !== 1) stale();
      if (restoreEntry) window.MeloraDishSync.consumeRestore(localStorage, id, op.id);
  }
  function writeValue(id, name, value) {
      const keyName = name === "dishes" ? prefix(id)+dishesKey : prefix(id)+keys[name];
      if (name === "dishes") {
        if (value === undefined) return;
        const current = window.MeloraDishSync.parse(localStorage.getItem(keyName));
        value = window.MeloraDishSync.serialize(value, current.undo);
      }
      else if (name === "diary") value = JSON.stringify({version:2,entries:value});
      else if (name === "favorites") value = JSON.stringify({version:1,items:value});
      else if (value === undefined) { localStorage.removeItem(keyName); return; }
      else if (name === "settings") value = JSON.stringify(value);
      if (localStorage.getItem(keyName) !== value) localStorage.setItem(keyName, value);
  }
  function writeValues(id, plan) {
    for (const name of activeNames()) {
      if (plan[name]) writeValue(id, name, plan[name].merged);
    }
  }
  function localDishesAfter(id, result) {
    if (result && Object.prototype.hasOwnProperty.call(result, "dishes") && result.dishes) return result.dishes.merged || [];
    try { return window.MeloraDishSync.parse(localStorage.getItem(prefix(id)+dishesKey)).items; } catch { return []; }
  }
  function confirmedDishes(cloud) {
    return dishesEnabled() && dishesChecked && dishesAvailable && Array.isArray(cloud?.rows?.dishes) ? cloud.rows.dishes : null;
  }
  async function synchronize(id,token) {
    const base = readBase(id), remote = await fetchCloud(id,token);
    const sent = readValues(id), before = preview(base,sent,remote,id), first = before.plan;
    if (before.items.length) conflict(id,before.items);
    for (const [name, result] of Object.entries(first.result)) {
      for (const op of result.operations) await applyOperation(id,token,name,op,remote);
    }
    const confirmed = await fetchCloud(id,token); guard(id,token);
    // Rebase in-flight edits against the intended merged state, not against stale local data.
    const intended = Object.fromEntries(Object.entries(first.result).filter(([,p])=>p.merged!==undefined).map(([name,p])=>[name,p.merged]));
    const current = readValues(id);
    const rebased = plans(sent,current,intended);
    if (rebased.conflicts.length) {
      const updated=preview(sent,current,confirmed,id).items;
      if (updated.length) conflict(id,updated);
    }
    const rebasedValues = Object.fromEntries(Object.entries(rebased.result).filter(([,p])=>p.merged!==undefined).map(([name,p])=>[name,p.merged]));
    const {plan:final,items} = preview(intended,rebasedValues,confirmed,id);
    if (items.length) conflict(id,items);
    if (dishesEnabled() && window.MeloraDishSync) {
      const confirmedDishRows = confirmedDishes(confirmed);
      if (confirmedDishRows) {
        window.MeloraDishSync.recordRevisions(localStorage, id, confirmedDishRows);
        window.MeloraDishSync.pruneRestores(localStorage, id, localDishesAfter(id, final.result), confirmedDishRows);
      }
    }
    writeValues(id,final.result);
    writeBase(id,confirmed);
    guard(id,token); changed();
    const localDishes = (() => { try { return window.MeloraDishSync.parse(localStorage.getItem(prefix(id)+dishesKey)).items; } catch { return []; } })();
    const dishesUnavailable = dishesEnabled() && dishesChecked && !dishesAvailable && localDishes.length > 0;
    const pending = Object.values(final.result).some(p=>p.operations.length);
    if (pending) again = true;
    statuses = Object.fromEntries(Object.entries(final.result).map(([name,plan]) => [name,plan.operations.length ? "pending" : "synced"]));
    if (dishesEnabled()) statuses.dishes = dishesAvailable ? (statuses.dishes || "synced") : (localDishes.length ? "unavailable" : "local");
    cleanEpoch = pending || dishesUnavailable ? -1 : epoch;
    if (conflicts.length) conflicts = [];
    localStorage.removeItem(conflictKey(id));
    publishState();
    if (dishesUnavailable) status(tr("Сохранено на устройстве. Облачное хранилище рецептур недоступно.","Auf diesem Gerät gespeichert. Der Cloud-Speicher für Gerichte ist nicht verfügbar."), "pending");
    else status(pending ? tr("Новые изменения ожидают отправки.","Neue Änderungen warten auf Übertragung.") : tr("Сохранено в аккаунте.","Im Konto gespeichert."),pending?"pending":"success");
    clearTimeout(retryTimer); retryTimer = 0; retryAttempt = 0;
    return !pending && !dishesUnavailable;
  }
  async function syncNow(fromRetry = false) {
    if (!fromRetry) { retryAttempt = 0; clearTimeout(retryTimer); retryTimer = 0; }
    if (!client || !user || !window.MeloralabSync || resolving || deletingAccount) return false;
    if (syncTask) { again = true; return syncTask; }
    const id = user.id, token = epoch;
    cleanEpoch = -1;
    publishState();
    status(tr("Синхронизация…","Synchronisierung…"),"pending");
    syncTask = synchronize(id,token).catch(async error=>{
      if (user?.id!==id || epoch!==token) return false;
      if (error?.code === "SYNC_STALE") {
        try {
          const fresh = await fetchCloud(id,token); guard(id,token);
          const {items} = preview(readBase(id),readValues(id),fresh,id);
          rememberConflicts(id,items);
          if (items.length) error = {...error,code:"SYNC_CONFLICT"};
        } catch { /* Preserve the latest known conflict until it can be refreshed. */ }
      }
      if (user?.id===id && epoch===token) {
        if (error?.code !== "SYNC_CONFLICT") for (const name of activeNames()) statuses[name] = "error";
        status(friendlyError(error),error?.code === "SYNC_CONFLICT" ? "conflict" : "error");
        publishState();
        if (error?.code !== "SYNC_CONFLICT") scheduleRetry();
      }
      return false;
    }).finally(()=>{ syncTask=null; if(again && user?.id===id && epoch===token){again=false;scheduleSync();} });
    return syncTask;
  }
  function scheduleSync() { clearTimeout(syncTimer); retryAttempt = 0; if (syncTask || resolving || deletingAccount) again=true; else syncTimer=setTimeout(syncNow,700); }
  function scheduleRetry() {
    if (retryAttempt >= RETRY_MAX) { status(tr("Синхронизация приостановлена после нескольких попыток.","Synchronisierung nach mehreren Versuchen pausiert."), "error"); return; }
    clearTimeout(retryTimer);
    const delay = 700 * Math.pow(2, retryAttempt);
    retryAttempt++;
    retryTimer = setTimeout(() => syncNow(true), delay);
  }
  function conflictValue(values, item) {
    return definitions[item.dataset].collection ? values[item.dataset]?.find(row=>row.id===item.id) : values[item.dataset];
  }
  function setConflictValue(id, values, item, value) {
    if (definitions[item.dataset].collection) {
      const rows = (values[item.dataset] || []).filter(row=>row.id!==item.id);
      if (value !== undefined) rows.push(value);
      writeValue(id,item.dataset,rows);
    } else writeValue(id,item.dataset,value);
  }
  async function resolveConflict(selected, choice) {
    if (!user || !client || resolving || busy || !["local","remote"].includes(choice)) return {status:"pending"};
    const {id}=user, token=epoch, sync=window.MeloralabSync;
    if (!conflicts.some(item => sync.equal(item,selected))) return {status:"changed"};
    resolving=true;
    clearTimeout(syncTimer);
    try {
      if (syncTask) await syncTask;
      guard(id,token);
      const cloud=await fetchCloud(id,token), base=readBase(id), local=readValues(id);
      let {items}=preview(base,local,cloud,id);
      rememberConflicts(id,items);
      const current=items.find(item=>item.dataset===selected.dataset && item.id===selected.id);
      if (!current || !sync.equal(current,selected)) return {status:"changed"};

      if (choice==="local") {
        const existing=rowFor(cloud,current.dataset,current.id,id);
        if (current.dataset === "dishes" && current.local !== undefined && existing?.deleted_at) window.MeloraDishSync?.markRestore(localStorage, id, current.id, existing.updated_at);
        if (current.local===undefined && !definitions[current.dataset].collection) throw new Error("Missing local singleton");
        await applyOperation(id,token,current.dataset,{
          id:current.id, value:current.local,
          action:current.local===undefined ? "delete" : existing ? "update" : "insert"
        },cloud);
        const confirmed=await fetchCloud(id,token);
        if (!sync.equal(conflictValue(confirmed.values,current),current.local)) {
          ({items}=preview(base,readValues(id),confirmed,id));
          rememberConflicts(id,items);
          return {status:"changed"};
        }
      } else {
        if (current.dataset === "dishes" && current.remote === undefined) setConflictValue(id,local,current,undefined);
        else setConflictValue(id,local,current,current.remote);
        if (current.dataset === "dishes") { const freshCloud = await fetchCloud(id,token); const rows = confirmedDishes(freshCloud); if (rows) window.MeloraDishSync?.pruneRestores(localStorage, id, readValues(id).dishes || [], rows); }
        changed();
      }
      rememberConflicts(id,items.filter(item=>item!==current));
      markDataset(current.dataset);
      status(tr("Выбранная версия сохранена. Проверяем синхронизацию.","Die ausgewählte Version wurde gespeichert. Die Synchronisierung wird geprüft."),"pending");
      return {status:"resolved"};
    } catch(error) {
      if (user?.id===id && epoch===token) {
        if (error.code==="SYNC_STALE") {
          try {
            const latest=await fetchCloud(id,token);
            rememberConflicts(id,preview(readBase(id),readValues(id),latest,id).items);
            return {status:"changed"};
          } catch { /* The previous preview remains available if the refresh fails. */ }
        }
        status(friendlyError(error),"error");
        publishState();
      }
      return {status:"error"};
    } finally {
      resolving=false;
      if (user?.id===id && epoch===token && !conflicts.length) {
        again=false;
        scheduleSync();
      }
    }
  }
  window.MeloralabAccountSync = {getState,resolveConflict,isDiaryDeletionConfirmed};
  function readAllergenMarks() {
    const all = JSON.parse(localStorage.getItem(recipeAllergensKey) || "{}");
    if (!all || typeof all !== "object" || Array.isArray(all)) throw new Error("Invalid allergen marks");
    return all;
  }
  function clearRecipeAllergens(id) {
    const all = readAllergenMarks();
    const accountKeys = Object.keys(all).filter(key => key.startsWith(id + "|"));
    if (!accountKeys.length) return;
    for (const key of accountKeys) delete all[key];
    if (Object.keys(all).length) localStorage.setItem(recipeAllergensKey, JSON.stringify(all));
    else localStorage.removeItem(recipeAllergensKey);
  }
  function exportRecipeAllergens(id) {
    const scope = id + "|";
    try {
      return {recipeAllergens: Object.fromEntries(Object.entries(readAllergenMarks())
        .filter(([key]) => key.startsWith(scope)).map(([key, value]) => [key.slice(scope.length), value]))};
    } catch {
      // A damaged shared store cannot be exported without risking disclosure of other accounts.
      return {recipeAllergensUnavailable: true};
    }
  }
  function clearUserCache(id, confirmed, includeDishes = false, allowUnsynced = false) {
    if (!confirmed) return false;
    const scope = prefix(id);
    if (includeDishes) {
      const keepDishes = dishesEnabled() && !allowUnsynced && !canRemoveCache(id);
      for (let index = localStorage.length - 1; index >= 0; index--) {
        const key = localStorage.key(index);
        if (!key?.startsWith(scope)) continue;
        if (keepDishes && key === scope + dishesKey) continue;
        localStorage.removeItem(key);
      }
      // These recipe-sync metadata keys are independently scoped in dish-sync.js.
      // Remove only this account’s keys; keep metadata when retaining its recipes.
      if (!keepDishes) {
        localStorage.removeItem("melora-dish-restores-v1:" + id);
        localStorage.removeItem("melora-dish-revisions-v1:" + id);
        clearRecipeAllergens(id);
      }
      return true;
    }
    for (const key of [...Object.values(keys), undoKey, diaryBackupKey]) localStorage.removeItem(scope + key);
    localStorage.removeItem(baseKey(id));
    localStorage.removeItem(conflictKey(id));
    return true;
  }
  async function onAuthChange(nextUser) {
    if (user?.id === nextUser?.id) { user=nextUser||null; return; }
    clearTimeout(syncTimer); clearTimeout(retryTimer); retryTimer=0; retryAttempt=0; again=false; epoch++; user=nextUser||null;
    cleanEpoch=-1; conflicts=[]; statuses={};
    if (user) {
      try {
        const saved=JSON.parse(localStorage.getItem(conflictKey(user.id)) || "null");
        if (saved?.version===1 && Array.isArray(saved.items)) conflicts=saved.items;
      } catch { /* A fresh sync can rebuild the conflict preview. */ }
    }
    lastStatus=""; lastKind=""; renderButton(); changed(); publishState();
    if (user) { const id=user.id, token=epoch; if(syncTask)await syncTask; if(user?.id!==id || epoch!==token)return; const ok=await syncNow(); if (ok && !recovery && user?.id===id && epoch===token) closeDialog(); }
  }
  function bounded(task, milliseconds) {
    let timeout;
    const expired = new Promise((_,reject) => {
      timeout = setTimeout(() => { const error = new Error("Network timeout"); error.code = "NETWORK_TIMEOUT"; reject(error); }, milliseconds);
    });
    return Promise.race([task,expired]).finally(() => clearTimeout(timeout));
  }
  function offline() { return typeof navigator !== "undefined" && navigator.onLine === false; }
  function canRemoveCache(id) {
    try {
      const base=readBase(id), local=readValues(id);
      const dishesConfirmed = !dishesEnabled() || (Object.prototype.hasOwnProperty.call(base, "dishes") && window.MeloralabSync.equal(local.dishes || [], base.dishes || []));
      return base!==null && dishesConfirmed && Object.keys(keys).every(name => window.MeloralabSync.equal(
        local[name] ?? (definitions[name].collection ? [] : undefined),
        base[name] ?? (definitions[name].collection ? [] : undefined)
      ));
    } catch { return false; }
  }
  function showSignedOut(message) {
    const box=$("accountContent");
    if (box && $("accountDialog")?.open) {
      box.innerHTML='<h2 class="account-title" id="accountDialogTitle">'+tr("Выход выполнен","Abgemeldet")+
        '</h2><p role="status">'+esc(message)+'</p><button type="button" id="accountDone" class="btn">'+tr("Готово","Fertig")+'</button>';
      $("accountDone").onclick=closeDialog;
    }
    status(message,"success");
  }
  async function logout(removeCopy = false) {
    if (!user || !client || busy || resolving) return false;
    if (removeCopy && (cleanEpoch !== epoch || !confirm(tr(
      "Удалить синхронизированную копию аккаунта из браузера? Облачные записи, гостевые данные и локальные блюда останутся.",
      "Synchronisierte Kontokopie aus diesem Browser löschen? Cloud-Daten, Gastdaten und lokale Gerichte bleiben erhalten."
    )))) return false;
    const id=user.id, token=epoch;
    busy=true; clearTimeout(syncTimer);
    if ($("accountLogout")) $("accountLogout").disabled=true;
    if ($("accountLogoutDelete")) $("accountLogoutDelete").disabled=true;
    try {
      let synced=false;
      if (!offline()) {
        try { synced=await bounded(syncTask || syncNow(),5000); } catch { /* Ordinary logout keeps the unconfirmed copy. */ }
      }
      guard(id,token);
      if (removeCopy && (!synced || !canRemoveCache(id))) {
        status(tr("Синхронизация не подтверждена. Копия осталась в браузере. Можно выйти с сохранением копии.",
          "Synchronisierung nicht bestätigt. Die Kopie bleibt im Browser. Eine Abmeldung mit Kopie ist möglich."),"error");
        return false;
      }
      const authClient=client;
      const credential=localStorage.getItem(authStorageKey());
      let graceful=true;
      try {
        if (offline()) throw new Error("Network offline");
        const result=await bounded(authClient.auth.signOut({scope:"local"}),5000);
        if(result.error) throw result.error;
      } catch(error) {
        graceful=false;
        if (user?.id===id && epoch===token) {
          if (!offline() && !/network|fetch|timeout/i.test(String(error?.message||"")) && error?.name!=="AuthRetryableFetchError") throw error;
          await leaveOffline(authClient);
        } else if (user) throw error;
        else if (credential!==null && client===authClient && localStorage.getItem(authStorageKey())===credential) {
          await leaveOffline(authClient);
        }
      }
      if (user?.id===id && epoch===token) await onAuthChange(null);
      if (user) return false;
      const removed=removeCopy && synced && graceful && epoch===token+1 && canRemoveCache(id) && clearUserCache(id,true);
      showSignedOut(removed
        ? tr("Копия данных аккаунта удалена из браузера. Гостевые данные остались.", "Die lokale Kontokopie wurde gelöscht. Gastdaten bleiben erhalten.")
        : synced
          ? tr("Копия данных аккаунта осталась в этом браузере.", "Eine Kopie der Kontodaten bleibt in diesem Browser.")
          : tr("Синхронизация не подтверждена. Данные аккаунта остались в браузере для следующего входа.", "Synchronisierung nicht bestätigt. Kontodaten bleiben bis zur nächsten Anmeldung in diesem Browser."));
      return true;
    } catch(error) { status(friendlyError(error),"error"); return false; }
    finally {
      busy=false;
      if ($("accountLogout")) $("accountLogout").disabled=false;
      if ($("accountLogoutDelete")) $("accountLogoutDelete").disabled=false;
    }
  }
  function guestSnapshot() {
    const get = key => localStorage.getItem(key);
    const d=JSON.parse(get(keys.diary)||"null"), f=JSON.parse(get(keys.favorites)||"null"), s=JSON.parse(get(keys.settings)||"null");
    const diary=Array.isArray(d)?d:d?.entries||[], favorites=f?.items||[];
    window.MeloralabSync.planCollection({base:[],local:diary,remote:[]});
    window.MeloralabSync.planCollection({base:[],local:favorites,remote:[]});
    if(favorites.some(x=>x.source!=="catalog") || s && !validGoal(s.goal))throw new Error("Invalid guest data");
    const rawDishes = get(dishesKey);
    const dishes = rawDishes === null ? [] : window.MeloraDishSync.parse(rawDishes).items;
    window.MeloralabSync.planCollection({base:[],local:dishes,remote:[]});
    return {diary,favorites,notes:get(keys.notes)||"",settings:s?{goal:s.goal}:undefined,dishes};
  }
  function showImport() {
    if (busy) return;
    try {
      const g=guestSnapshot();
      $("accountContent").innerHTML='<h2 id="accountDialogTitle" class="account-title">'+tr("Гостевые данные","Gastdaten")+'</h2><p>'+tr("Дневник: ","Tagebuch: ")+g.diary.length+'; '+tr("избранное: ","Favoriten: ")+g.favorites.length+"; "+tr("блюда: ","Gerichte: ")+g.dishes.length+'</p><p>'+tr("Будут добавлены только отсутствующие записи. Локальный оригинал останется. Существующие заметки не заменяются.","Nur fehlende Einträge werden ergänzt. Das lokale Original bleibt. Vorhandene Notizen werden nicht ersetzt.")+'</p><button class="btn" id="confirmImport">'+tr("Подтвердить перенос","Import bestätigen")+'</button><button class="btn ghost" id="cancelImport">'+tr("Отмена","Abbrechen")+'</button><p id="importStatus" role="status"></p>';
      $("confirmImport").onclick=importGuest; $("cancelImport").onclick=showAccount;
    } catch(error) { status(friendlyError(error),"error"); }
  }
  async function importGuest() {
    if (!user || busy) return;
    busy=true; const id=user.id, token=epoch, button=$("confirmImport"); if(button)button.disabled=true;
    try {
      if(syncTask)await syncTask;
      guard(id,token);
      const g=guestSnapshot(), remote=await fetchCloud(id,token);
      guard(id,token);
      // Cloud reads may be delayed while this account is edited locally.
      // Read the latest local values only after the request and account guard.
      const local=readValues(id);
      for(const name of ["diary","favorites"]){
        const rows=local[name]||remote.values[name]||[], known=new Set([...rows,...(remote.values[name]||[])].map(x=>x.id));
        const extra=g[name].filter(x=>!known.has(x.id));
        if(extra.length) window.MeloralabStore.setItem(keys[name],JSON.stringify(name==="diary"?{version:2,entries:[...rows,...extra]}:{version:1,items:[...rows,...extra]}));
      }
      if (dishesEnabled() && g.dishes.length) {
        const rows = local.dishes || remote.values.dishes || [];
        const known = new Set([...rows, ...(remote.values.dishes||[])].map(x=>x.id));
        const extra = g.dishes.filter(x=>!known.has(x.id));
        if (extra.length) {
          const current = window.MeloraDishSync.parse(localStorage.getItem(prefix(id)+dishesKey));
          window.MeloralabStore.setItem(dishesKey, window.MeloraDishSync.serialize([...rows, ...extra], current.undo));
        }
      }
      if (!Object.prototype.hasOwnProperty.call(local,"notes") && !Object.prototype.hasOwnProperty.call(remote.values,"notes") && g.notes) window.MeloralabStore.setItem(keys.notes,g.notes);
      if (!Object.prototype.hasOwnProperty.call(local,"settings") && !Object.prototype.hasOwnProperty.call(remote.values,"settings") && g.settings) window.MeloralabStore.setItem(keys.settings,JSON.stringify(g.settings));
      changed(); const ok=await syncNow(); guard(id,token); showAccount();
      if(ok)status(tr("Перенос завершён. Гостевые оригиналы сохранены.","Import abgeschlossen. Gastoriginale bleiben erhalten."),"success");
    } catch(error) { if(user?.id===id && epoch===token) { showAccount();status(friendlyError(error),"error"); } }
    finally {busy=false;if(button)button.disabled=false;}
  }
  function exportSnapshot(id) {
    const rawDishes = localStorage.getItem(prefix(id) + dishesKey);
    let dishes;
    if (rawDishes !== null) {
      try { dishes = { dishes: JSON.parse(rawDishes) }; }
      catch { dishes = { dishesRaw: rawDishes }; }
    }
    return {
      // Recipes have their own recovery-friendly export above, even with sync enabled.
      version: 1, exportedAt: new Date().toISOString(), ...readValues(id, false),
      syncBase: readBase(id),
      conflicts: JSON.parse(localStorage.getItem(conflictKey(id)) || "null"),
      ...dishes, ...exportRecipeAllergens(id)
    };
  }
  function exportData() {
    if (!user) return;
    try {
      const data = exportSnapshot(user.id);
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
      const a=document.createElement("a");a.href=url;a.download="melora-export.json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error) {status(friendlyError(error),"error");}
  }
  window.addEventListener("meloralab:local-data-changed",scheduleSync);
  window.addEventListener("online",()=>{ retryAttempt = 0; scheduleSync(); });
  ensureUI();
  let authSubscription = null, retireAuthStorage = () => {};
  function authStorageKey() {
    return "sb-" + new URL(CFG.url).hostname.split(".")[0] + "-auth-token";
  }
  function createClient(detectSessionInUrl) {
    let retired=false;
    retireAuthStorage=()=>{retired=true;};
    return window.supabase.createClient(CFG.url,CFG.publishableKey,{
      auth:{
        storageKey:authStorageKey(), persistSession:true, autoRefreshToken:true, detectSessionInUrl, flowType:"pkce",
        storage:{
          getItem:key=>retired ? null : localStorage.getItem(key),
          setItem:(key,value)=>{if(!retired)localStorage.setItem(key,value);},
          removeItem:key=>{if(!retired)localStorage.removeItem(key);}
        }
      }
    });
  }
  function watchAuth(activeClient) {
    const result=activeClient.auth.onAuthStateChange((event,s)=>{setTimeout(async()=>{
      if(client!==activeClient)return;
      try {
        if(event==="PASSWORD_RECOVERY")recovery=true;
        await onAuthChange(s?.user||null);
        if(recovery&&s?.user)showAuth("password");
      } catch(error){status(friendlyError(error),"error");}
    },0);});
    authSubscription=result?.data?.subscription;
  }
  async function leaveOffline(activeClient) {
    const key=authStorageKey();
    retireAuthStorage();
    authSubscription?.unsubscribe();
    Promise.resolve(activeClient.auth.stopAutoRefresh?.()).catch(()=>{});
    for (const authKey of [key,key+"-code-verifier",key+"-user"]) localStorage.removeItem(authKey);
    if (localStorage.getItem(key)!==null) throw new Error("Session storage could not be cleared");
    await onAuthChange(null);
    client=createClient(false);
    watchAuth(client);
  }
  async function initialize() {
    try {
      if(!window.MeloralabSync)await import(new URL("sync-engine.js?v=2",scriptURL).href);
      if(!window.MeloralabSync || !window.supabase?.createClient || !CFG.url || !CFG.publishableKey)throw new Error("Missing configuration");
      client=createClient(true);
      recovery=new URLSearchParams(location.search).get("auth")==="recovery";
      const session=await client.auth.getSession(); if(session.error)throw session.error;
      await onAuthChange(session.data?.session?.user||null);
      watchAuth(client);
      if(recovery&&user)showAuth("password");
    } catch(error) {status(friendlyError(error),"error");}
    finally {resolveReady(client);}
  }
  initialize();
})();
