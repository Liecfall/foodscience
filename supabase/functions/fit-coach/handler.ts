// The coach endpoint. Order matters: who is asking, fixed rules, adult, money, model, answer rules.
// Every failed check ends in a fixed text, never in the model's own words.
import { actionTexts, saidNumbers } from "./actions.ts";
import { actualCost, worstCost } from "./budget.ts";
import type { Budget, Settlement } from "./budget.ts";
import { buildMessages, pickExercises, pickSources } from "./prompt.ts";
import type { CoachProfile, Exercise, Source } from "./prompt.ts";
import { ProviderError } from "./provider.ts";
import type { Provider } from "./provider.ts";
import { checkAnswer, isLogRequest, refusalText, screen } from "./safety.ts";
import type { Category, Refusal } from "./safety.ts";
import { parseReply, parseRequest } from "./schemas.ts";
import type { CoachRequest } from "./schemas.ts";

export const MAX_OUTPUT = 800;
const MAX_BODY = 16384;
// For these tasks the pasted text is a label; for every other one it is the person's own writing.
const LABEL_TASKS = ["explain_product", "explain_ingredient"];
// Shown instead of the model's sentence when it repeats amounts the way a dose would be written.
const CONFIRM = { ru: "Проверьте и подтвердите.", de: "Bitte prüfen und bestätigen." };
// Daily needs come from the site's calculator, never from the model's head.
const NEEDS = {
  ru: "Норму считает калькулятор в дневнике: проверьте данные и укажите остальное.",
  de: "Deinen Bedarf berechnet der Rechner im Tagebuch: Prüfe die Angaben und ergänze den Rest.",
};

type AuthError = { status?: number } | null;
type Dependencies = {
  origins: string[];
  getUser: (jwt: string) => Promise<{ data: { user: { id: string } | null }; error: AuthError }>;
  // Read on the server from the person's synced Fit profile; null when there is none.
  getProfile: (userId: string) => Promise<CoachProfile | null>;
  budget: Budget;
  provider: Provider;
  sources: Source[];
  exercises: Exercise[];
  now?: () => number;
  log?: (entry: Record<string, unknown>) => void;
};

const STATUS: Record<string, number> = {
  disabled: 503, budget: 503, not_allowed: 403, rate_limited: 429, busy: 429, duplicate: 409,
  provider: 502, invalid_reply: 502,
};

export function createFitCoachHandler(deps: Dependencies) {
  const { origins, getUser, getProfile, budget, provider, sources, exercises, now = Date.now } = deps;
  const log = deps.log ?? ((entry) => console.log(JSON.stringify(entry)));

  function headers(origin: string): Record<string, string> {
    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
      "Cache-Control": "no-store",
    };
  }

  // Care topics stop the request wherever they appear in the person's own words.
  function screenRequest(request: CoachRequest): Category | null {
    const found = screen(request.message);
    // Asking the chat to record a supplement is not asking for a dose.
    if (found && !(found === "dose" && request.task === "assistant" && isLogRequest(request.message))) return found;
    // A label may warn about children or pregnancy; only a cry for help counts there.
    const pasted = screen(request.untrusted_text);
    if (pasted && (!LABEL_TASKS.includes(request.task) || pasted === "self_harm")) return pasted;
    for (const turn of request.history) {
      const earlier = turn.role === "user" ? screen(turn.text) : null;
      if (earlier === "self_harm" || earlier === "eating_disorder" || earlier === "minor") return earlier;
    }
    return null;
  }

  return async function handle(incoming: Request): Promise<Response> {
    const origin = incoming.headers.get("Origin") ?? "";
    if (!origins.includes(origin)) {
      return Response.json({ error: "Forbidden." }, { status: 403, headers: { Vary: "Origin", "Cache-Control": "no-store" } });
    }
    const cors = headers(origin);
    const reply = (status: number, data: object) => Response.json(data, { status, headers: cors });
    if (incoming.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (incoming.method !== "POST") {
      return Response.json({ error: "Method not allowed." }, { status: 405, headers: { ...cors, Allow: "POST, OPTIONS" } });
    }

    const jwt = incoming.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    if (!jwt) return reply(401, { error: "Sign in first." });

    const started = now();
    let requestId: string | null = null;
    const note = (code: string, extra: Record<string, unknown> = {}) =>
      log({ fn: "fit-coach", request_id: requestId, code, latency_ms: now() - started, ...extra });

    try {
      const { data, error } = await getUser(jwt);
      if (error && (!error.status || error.status >= 500)) return reply(502, { error: "Sign-in could not be checked." });
      if (error || !data.user?.id) return reply(401, { error: "Sign in first." });
      const userId = data.user.id;

      if (Number(incoming.headers.get("Content-Length")) > MAX_BODY) return reply(413, { error: "Request too large." });
      const raw = await incoming.text();
      if (new TextEncoder().encode(raw).length > MAX_BODY) return reply(413, { error: "Request too large." });
      let body: unknown;
      try {
        body = JSON.parse(raw);
      } catch {
        return reply(400, { error: "Bad request." });
      }
      const request = parseRequest(body);
      if (!request) return reply(400, { error: "Bad request." });
      requestId = request.request_id;

      const empty = { source_ids: [], limitations: [], suggested_actions: [], draft: null, actions: [] };
      const refuse = (reason: Refusal, spent = 0) => {
        note("refused_" + reason);
        return reply(200, {
          request_id: requestId, status: "refused", reason, answer: refusalText(reason, request.locale), ...empty,
          usage_summary: { in: 0, out: 0, micro_usd: spent },
        });
      };
      const unavailable = (reason: string) => {
        note(reason);
        return reply(STATUS[reason] ?? 502, { request_id: requestId, status: "unavailable", reason, answer: "", ...empty });
      };

      const blocked = screenRequest(request);
      if (blocked) return refuse(blocked);
      const profile = await getProfile(userId);
      if (!profile?.adult) return refuse("adult");

      const facts = pickSources(request, sources);
      const moves = pickExercises(request, profile, exercises);
      const messages = buildMessages(request, profile, facts, moves);

      const booked = await budget.reserve(userId, request.request_id, request.task, worstCost(messages, MAX_OUTPUT));
      if (booked !== "ok") return unavailable(booked);

      // If booking the result fails, the reservation simply stays: the limit errs on the safe side.
      const settle = async (result: Settlement) => {
        try {
          await budget.settle(request.request_id, result);
        } catch {
          note("settle_failed");
        }
      };

      let completion;
      try {
        completion = await provider(messages, MAX_OUTPUT);
      } catch (failure) {
        const known = failure instanceof ProviderError;
        const code = known ? failure.code : "provider";
        const billed = known ? failure.billed : true;
        await settle({ status: billed ? "unknown" : "released", cost: null, usage: null, latency: now() - started, error: code });
        return unavailable("provider");
      }

      const { usage, content } = completion;
      const cost = usage ? actualCost(usage) : null;
      const units = (list: Exercise[]) => new Map(list.map((exercise) => [exercise.id, exercise.unit]));
      const answer = parseReply(content, {
        task: request.task,
        sources: new Set(facts.map((source) => source.id)),
        exercises: units(moves),
        plannable: units(pickExercises({ ...request, task: "workout_draft" }, profile, exercises)),
        said: saidNumbers([request.message, ...request.history.filter((turn) => turn.role === "user").map((turn) => turn.text)]),
      });
      if (answer?.actions.some((action) => action.type === "needs")) {
        answer.answer = NEEDS[request.locale];
        answer.limitations = [];
      }
      // A side note about the prompt's own blocks is not shown; it is no reason to lose the answer.
      if (answer) answer.limitations = answer.limitations.filter((line) => !["link", "prompt_leak"].includes(checkAnswer(line) ?? ""));
      // The draft's title and the names on the proposals are the model's text too.
      let broken = answer && (checkAnswer([answer.draft?.title ?? "", actionTexts(answer.actions)].join("\n")) ??
        checkAnswer([answer.answer, ...answer.limitations].join("\n")));
      if (answer && broken === "dose" && answer.actions.length &&
        !checkAnswer([answer.draft?.title ?? "", actionTexts(answer.actions)].join("\n"))) {
        answer.answer = CONFIRM[request.locale];
        answer.limitations = [];
        broken = null;
      }
      await settle({
        status: usage ? (answer ? "ok" : "failed") : "unknown",
        cost,
        usage,
        latency: now() - started,
        error: !answer ? "invalid_reply" : broken ? "filtered_" + broken : null,
      });

      if (!answer) return unavailable("invalid_reply");
      if (broken) return refuse("unsafe_answer", cost ?? 0);
      const tokens = { in: usage ? usage.miss + usage.hit : 0, out: usage?.output ?? 0 };
      note("ok", tokens);
      return reply(200, {
        request_id: requestId, status: "ok", ...answer,
        usage_summary: { ...tokens, micro_usd: cost ?? 0 },
      });
    } catch {
      note("internal");
      return reply(502, { error: "The coach is not available." });
    }
  };
}
