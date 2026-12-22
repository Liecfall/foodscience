(function (root) {
  "use strict";

  const node = typeof require === "function";
  const store = root.MeloraFitStore || (node ? require("./fit-store.js") : null);
  const sync = root.MeloralabSync || (node ? require("../sync-engine.js") : null);

  // On for every signed-in account: the coach reads the adult mark from the synced profile. "0" keeps one device local.
  const FLAG = "melora-fit-sync-v1";
  const TABLE = "fit_records";
  const PAGE = 200;

  const fail = (code, message) => Object.assign(new Error(message), { code });
  const missing = error => ["42P01", "PGRST205", "PGRST202"].includes(error?.code) || error?.status === 404;
  const rowKey = row => store.keyOf({ kind: row.kind, id: row.record_id });
  const epochOf = rows => rows.find(row => row.kind === "meta")?.data?.epoch || 0;

  // One account's Fit data against public.fit_records. Kept apart from the diary sync on purpose:
  // nothing that goes wrong here can block or change the diary. `isCurrent` aborts on an account switch.
  function createSync({ client, storage, userId, isCurrent = () => true }) {
    function guard() {
      if (!isCurrent()) throw fail("FIT_ACCOUNT", "Account changed");
    }
    function check(result) {
      if (result.error) throw missing(result.error) ? fail("FIT_UNAVAILABLE", "Fit cloud storage is not available") : result.error;
      guard();
      return result.data;
    }

    async function fetchRows() {
      const rows = [];
      for (let start = 0; ; start += PAGE) {
        guard();
        const page = check(await client.from(TABLE).select("*").eq("user_id", userId)
          .order("kind").order("record_id").range(start, start + PAGE - 1));
        if (!Array.isArray(page)) throw fail("FIT_RESPONSE", "Incomplete cloud response");
        rows.push(...page);
        if (page.length < PAGE) return rows;
      }
    }

    function live(rows) {
      const active = rows.filter(row => row.kind !== "meta" && !row.deleted_at);
      if (!active.every(row => store.isRecord(row.data) && row.data.id === row.record_id && row.data.kind === row.kind)) {
        throw fail("FIT_RESPONSE", "Invalid cloud record");
      }
      return active.map(row => row.data);
    }

    // Writes one record (or its deletion). An update must match the revision that was read.
    async function apply(rows, key, value, epoch) {
      const [kind, id] = key.split("/");
      const row = rows.find(item => rowKey(item) === key);
      const payload = { data: value || { id, kind }, epoch, deleted_at: value ? null : new Date().toISOString() };
      guard();
      let query;
      if (row) query = client.from(TABLE).update(payload).eq("user_id", userId).eq("kind", kind).eq("record_id", id).eq("updated_at", row.updated_at).select("*");
      else if (value) query = client.from(TABLE).insert({ ...payload, user_id: userId, kind, record_id: id }).select("*");
      else return;
      const result = await query;
      if (result.error?.code === "23505") throw fail("FIT_STALE", "The cloud record changed");
      const written = check(result);
      if (!Array.isArray(written) || written.length !== 1) throw fail("FIT_STALE", "The cloud record changed");
    }

    // The snapshot keeps what the cloud held when we merged, so a later foreign change is pulled, not overwritten.
    // `unsure` lists records of a first sync that still wait for a decision.
    function settle(epoch, base, sent, merged, operations, conflicts) {
      const index = list => new Map((list || []).map(item => [store.keyOf(item), item]));
      const before = index(base?.records), was = index(sent), now = index(store.read(storage, userId)), want = index(merged);
      const held = new Set(conflicts.map(item => item.id)), pushed = new Set(operations.map(op => op.id));
      const local = [], next = [];
      for (const key of new Set([...was.keys(), ...now.keys(), ...want.keys(), ...before.keys()])) {
        const edited = !sync.equal(now.get(key), was.get(key));
        // A conflict, or a pull that raced an edit, keeps its old snapshot and surfaces next time.
        const snapshot = held.has(key) || (edited && !pushed.has(key)) ? before.get(key) : want.get(key);
        if (snapshot) next.push(snapshot);
        const value = held.has(key) || edited ? now.get(key) : want.get(key);
        if (value) local.push(value);
      }
      if (!store.write(storage, userId, local)) throw fail("FIT_STORAGE", "Cannot store Fit data");
      const unsure = [...held].filter(key => !before.has(key));
      store.writeBase(storage, userId, { epoch, records: next, unsure });
    }

    async function run() {
      const rows = await fetchRows();
      const epoch = epochOf(rows);
      let base = store.readBase(storage, userId);
      if (base && epoch > base.epoch) {
        // "Delete all" happened on another device: this copy goes too.
        if (!store.write(storage, userId, [])) throw fail("FIT_STORAGE", "Cannot store Fit data");
        base = { epoch, records: [], unsure: [] };
        store.writeBase(storage, userId, base);
      }
      const sent = store.read(storage, userId);
      const plan = sync.planCollection({ base: base ? base.records : null, local: sent, remote: live(rows), idOf: store.keyOf });
      const conflicts = plan.conflicts.slice();
      const operations = [];
      for (const op of plan.operations) {
        const deleted = op.action === "insert" && rows.find(row => rowKey(row) === op.id)?.deleted_at;
        // Without a snapshot a local copy of something deleted elsewhere cannot be told from a new record.
        if (deleted && (!base || base.unsure.includes(op.id))) conflicts.push({ id: op.id, local: op.value });
        else operations.push(op);
      }
      for (const op of operations) await apply(rows, op.id, op.value, epoch);
      guard();
      settle(epoch, base, sent, plan.merged, operations, conflicts);
      return { conflicts: conflicts.map(({ id, local, remote }) => ({ id, local, remote })) };
    }

    // The person picked a side. Returns false when either version moved since it was shown.
    async function resolve(conflict, choice) {
      const rows = await fetchRows();
      const epoch = epochOf(rows);
      const base = store.readBase(storage, userId);
      const remote = live(rows).find(item => store.keyOf(item) === conflict.id);
      const mine = store.read(storage, userId).find(item => store.keyOf(item) === conflict.id);
      if ((base && epoch > base.epoch) || !sync.equal(remote, conflict.remote) || !sync.equal(mine, conflict.local)) return false;
      const value = choice === "local" ? mine : remote;
      if (choice === "local") await apply(rows, conflict.id, value, epoch);
      const put = list => {
        const others = list.filter(item => store.keyOf(item) !== conflict.id);
        return value ? [...others, value] : others;
      };
      if (!store.write(storage, userId, put(store.read(storage, userId)))) throw fail("FIT_STORAGE", "Cannot store Fit data");
      store.writeBase(storage, userId, {
        epoch, records: put(base?.records || []), unsure: (base?.unsure || []).filter(key => key !== conflict.id)
      });
      return true;
    }

    // Removes everything in the cloud first; other devices learn about it from the raised epoch.
    async function wipe() {
      guard();
      const epoch = check(await client.rpc("fit_wipe"));
      if (!Number.isInteger(epoch)) throw fail("FIT_RESPONSE", "Deletion not confirmed");
      if (!store.write(storage, userId, [])) throw fail("FIT_STORAGE", "Cannot store Fit data");
      store.writeBase(storage, userId, { epoch, records: [], unsure: [] });
    }

    return { run, resolve, wipe };
  }

  // Glue between the page, the account and the store. What Fit says about saving comes from here.
  function createController(win) {
    const storage = win.localStorage;
    const listeners = [];
    let status = "local", conflicts = [], running = null, again = false, timer = 0;
    const scope = () => win.MeloralabAccountSync?.getState().scope || null;
    let seen = scope();
    const flag = () => { try { return storage.getItem(FLAG) !== "0"; } catch { return false; } };
    const notify = () => listeners.forEach(listener => listener());
    function set(next, list = []) {
      status = next;
      conflicts = list;
      notify();
    }
    async function engine(id) {
      const ready = await win.MeloralabAccountReady?.promise;
      // The account may have replaced its client since start-up (offline sign-out).
      const client = win.MeloralabAccountSync?.getClient?.() || ready;
      if (!client) throw fail("FIT_CLIENT", "No account client");
      return createSync({ client, storage, userId: id, isCurrent: () => scope() === id });
    }
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(syncNow, 700);
    }
    function syncNow() {
      const id = scope();
      if (!id || !flag()) {
        if (status !== "local") set("local");
        return Promise.resolve();
      }
      if (running) {
        again = true;
        return running;
      }
      set("syncing", conflicts);
      running = engine(id).then(one => one.run())
        .then(result => { if (scope() === id) set(result.conflicts.length ? "conflict" : "synced", result.conflicts); })
        .catch(error => { if (scope() === id) set(error.code === "FIT_UNAVAILABLE" ? "unavailable" : "error"); })
        .finally(() => {
          running = null;
          if (again) { again = false; schedule(); }
        });
      return running;
    }
    function changed() {
      if (scope() && flag()) {
        status = "pending";
        schedule();
      }
      notify();
    }

    win.addEventListener("meloralab:sync-state", () => {
      if (scope() === seen) return;
      seen = scope();
      set("local");
      syncNow();
    });
    win.addEventListener("online", schedule);

    return {
      scope,
      syncNow,
      status: () => status,
      conflicts: () => conflicts,
      onChange: listener => { listeners.push(listener); },
      // The session is restored asynchronously: wait until it is known whose data to show.
      ready() {
        if (!win.MeloralabAccountSync || scope()) return Promise.resolve();
        return new Promise(done => {
          win.addEventListener("meloralab:sync-state", () => done(), { once: true });
          (win.MeloralabAccountReady?.promise || Promise.resolve()).then(() => done());
          // A hanging session request must not leave Fit on the loading screen.
          win.setTimeout(done, 4000);
        });
      },
      profile: () => store.getProfile(storage, scope()),
      saveProfile(profile) {
        const ok = store.saveProfile(storage, scope(), profile);
        if (ok) changed();
        return ok;
      },
      resetProfile() {
        const ok = store.remove(storage, scope(), "profile", store.PROFILE_ID);
        if (ok) changed();
        return ok;
      },
      records: kind => store.records(storage, scope(), kind),
      saveRecord(record) {
        const ok = store.save(storage, scope(), record);
        if (ok) changed();
        return ok;
      },
      removeRecord(kind, id) {
        const ok = store.remove(storage, scope(), kind, id);
        if (ok) changed();
        return ok;
      },
      // True when signed out records exist and the account has none yet.
      guestWaiting() {
        if (!scope() || status === "syncing") return false;
        try { return !store.read(storage, scope()).length && store.read(storage, null).length > 0; } catch { return false; }
      },
      importGuest() {
        const ok = store.importGuest(storage, scope());
        if (ok) changed();
        return ok;
      },
      async resolve(conflict, choice) {
        const id = scope();
        if (!id) return false;
        try {
          if (running) await running;
          const done = await (await engine(id)).resolve(conflict, choice);
          await syncNow();
          return done;
        } catch {
          set("error");
          return false;
        }
      },
      // Data that has been to the cloud is removed there first, or another device would bring it back.
      async wipe() {
        const id = scope();
        clearTimeout(timer);
        again = false;
        try {
          if (running) await running;
          const synced = Boolean(id) && store.hasSynced(storage, id);
          if (synced || (id && flag())) {
            try {
              await (await engine(id)).wipe();
            } catch (error) {
              // No table means there is no cloud copy, unless this device has synced with one before.
              if (synced || error.code !== "FIT_UNAVAILABLE") throw error;
              if (!store.clear(storage, id)) return false;
            }
          } else if (!store.clear(storage, id)) return false;
        } catch {
          return false;
        }
        conflicts = [];
        notify();
        return true;
      },
      exportText: () => JSON.stringify(store.exportSnapshot(storage, scope()), null, 2)
    };
  }

  const api = { FLAG, TABLE, createSync, createController };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MeloraFitSync = api;
})(globalThis);
