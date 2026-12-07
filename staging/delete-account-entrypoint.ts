// Staging-only entrypoint. Deploy to melora-staging with the unchanged production
// handler.ts and lockfile. It must never start on the production project.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { createDeleteAccountHandler } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL");
const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
if (!url || new URL(url).hostname !== "mnexoodyzurttdglauuq.supabase.co" ||
    !publishableKey || !serviceRole) {
  throw new Error("REFUSED: missing configuration or non-staging project");
}
const options = { auth: {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
} };
const auth = createClient(url, publishableKey, options).auth;
const admin = createClient(url, serviceRole, options).auth.admin;
Deno.serve(createDeleteAccountHandler({
  origin: "http://127.0.0.1:8777",
  getUser: (jwt) => auth.getUser(jwt),
  deleteUser: (id) => admin.deleteUser(id, false),
}));
