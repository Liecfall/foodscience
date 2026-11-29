import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { createDeleteAccountHandler } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL");
const publishableKey = Deno.env.get("SUPABASE_ANON_KEY");
const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const siteOrigin = Deno.env.get("MELORA_SITE_ORIGIN") ??
  "https://liecfall.github.io";
if (!url || !publishableKey || !serviceRole) {
  throw new Error("Missing Auth configuration");
}

const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
const auth = createClient(url, publishableKey, options).auth;
const admin = createClient(url, serviceRole, options).auth.admin;

Deno.serve(createDeleteAccountHandler({
  origin: new URL(siteOrigin).origin,
  getUser: (jwt) => auth.getUser(jwt),
  deleteUser: (id) => admin.deleteUser(id, false),
}));
