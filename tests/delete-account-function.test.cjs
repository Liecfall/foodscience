const assert = require("node:assert/strict");
const { test } = require("node:test");
const handlerModule = import("../supabase/functions/delete-account/handler.ts");
const origin = "https://melora.example.test";

async function fixture(options = {}) {
  const { createDeleteAccountHandler } = await handlerModule;
  const calls = [];
  const handle = createDeleteAccountHandler({
    origin,
    async getUser(jwt) {
      calls.push(["auth", jwt]);
      if (options.authError) return { data: { user: null }, error: options.authError };
      return { data: { user: { id: "auth-user" } }, error: null };
    },
    async deleteUser(id) {
      calls.push(["delete", id]);
      return { error: options.deleteError ?? null };
    }
  });
  function request({ method = "POST", from = origin, token, body } = {}) {
    const headers = new Headers({ Origin: from });
    if (token) headers.set("Authorization", token);
    return handle(new Request("https://function.example.test", { method, headers, body }));
  }
  return { calls, request };
}

test("only the site's origin receives CORS authorization", async () => {
  const { calls, request } = await fixture();
  const valid = await request({ method: "OPTIONS" });
  assert.equal(valid.status, 204);
  assert.equal(valid.headers.get("access-control-allow-origin"), origin);
  const invalid = await request({ from: "https://elsewhere.example.test", token: "Bearer user-token" });
  assert.equal(invalid.status, 403);
  assert.equal(invalid.headers.get("access-control-allow-origin"), null);
  assert.deepEqual(calls, []);
});

test("rejects methods other than POST and requires a valid authenticated caller", async () => {
  const { calls, request } = await fixture({ authError: { status: 403 } });
  assert.equal((await request({ method: "GET" })).status, 405);
  assert.equal((await request()).status, 401);
  assert.equal((await request({ token: "Bearer user-token" })).status, 401);
  assert.deepEqual(calls, [["auth", "user-token"]]);
});

test("deletes only the user obtained from Auth, ignoring the request body", async () => {
  const { calls, request } = await fixture();
  const result = await request({ token: "Bearer user-token", body: JSON.stringify({ id: "another-user" }) });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { data: { deleted: true } });
  assert.deepEqual(calls, [["auth", "user-token"], ["delete", "auth-user"]]);
});

test("handles a concurrent deletion but hides upstream failure details", async () => {
  const alreadyRemoved = await fixture({ deleteError: { status: 404, code: "user_not_found" } });
  const failed = await fixture({ deleteError: { status: 500, code: "private-detail" } });
  const request = { token: "Bearer user-token" };
  assert.equal((await alreadyRemoved.request(request)).status, 200);
  const result = await failed.request(request);
  assert.equal(result.status, 502);
  assert.doesNotMatch(await result.text(), /private-detail/);
});
