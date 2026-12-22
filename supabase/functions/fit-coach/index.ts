// Deno entry point: only wiring. The logic lives in handler.ts and is tested without Deno.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import postgres from "npm:postgres@3.4.11";
import { createBudget } from "./budget.ts";
import { createFitCoachHandler } from "./handler.ts";
import { createDeepSeekProvider, createMockProvider } from "./provider.ts";
import exercises from "./exercises.json" with { type: "json" };
import knowledge from "./knowledge.json" with { type: "json" };
import type { Exercise } from "./prompt.ts";

const url = Deno.env.get("SUPABASE_URL");
const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
const publishableKey = (keys && JSON.parse(keys).default) || Deno.env.get("SUPABASE_ANON_KEY");
// The second name is for the transaction pooler (port 6543): with it set, a burst of requests cannot use up
// the database connections. Without it the direct address the platform provides is used.
const databaseUrl = Deno.env.get("FIT_COACH_DB_URL") || Deno.env.get("SUPABASE_DB_URL");
if (!url || !publishableKey || !databaseUrl) throw new Error("Missing project configuration");

const origins = (Deno.env.get("MELORA_SITE_ORIGINS") ?? "https://meloralab.de")
  .split(",").map((item) => new URL(item.trim()).origin);

// The stand-in unless the real model is asked for by name, so a deployment alone costs nothing.
const live = Deno.env.get("FIT_COACH_PROVIDER") === "deepseek";
const apiKey = Deno.env.get("DEEPSEEK_API_KEY");
if (live && !apiKey) throw new Error("Missing model configuration");
const provider = live ? createDeepSeekProvider({ apiKey: apiKey! }) : createMockProvider();

const auth = createClient(url, publishableKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
}).auth;
// Prepared statements do not work through the transaction pooler. One connection per instance is enough:
// each request runs single statements one after the other.
const sql = postgres(databaseUrl, { prepare: false, max: 1, idle_timeout: 20 });

Deno.serve(createFitCoachHandler({
  origins,
  getUser: (jwt) => auth.getUser(jwt),
  // The connection is the database owner, so the row is picked by the verified user id and nothing else.
  async getProfile(userId) {
    const rows = await sql`select data from public.fit_records
      where user_id = ${userId}::uuid and kind = 'profile' and record_id = 'fit:profile-main' and deleted_at is null`;
    const data = rows[0]?.data;
    if (!data) return null;
    const equipment = Array.isArray(data.equipment) ? data.equipment : [];
    return {
      adult: data.adult === true,
      experience: ["beginner", "intermediate", "advanced"].includes(data.experience) ? data.experience : "beginner",
      equipment: ["dumbbells", "barbell", "machines", "bands"].filter((item) => equipment.includes(item)),
    };
  },
  budget: createBudget(sql),
  provider,
  sources: knowledge.entries,
  exercises: exercises as Exercise[],
}));
