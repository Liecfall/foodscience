// Money is counted in millionths of a US dollar; a price per million tokens is the same number per token.
import type { Message } from "./prompt.ts";

// DeepSeek "deepseek-flash", peak prices as read on 2026-12-21. Off-peak is cheaper, so booking the
// peak price can only overstate what was spent.
export const PRICE = { version: "deepseek-flash-peak-2026-12-21", inputMiss: 0.30, inputHit: 0.006, output: 1.20 };

export type Usage = { miss: number; hit: number; output: number };
export type Reservation = "ok" | "disabled" | "not_allowed" | "duplicate" | "rate_limited" | "busy" | "budget";
export type Settlement = {
  status: "ok" | "failed" | "released" | "unknown";
  cost: number | null;
  usage: Usage | null;
  latency: number;
  error: string | null;
};
export type Budget = {
  reserve: (user: string, requestId: string, task: string, worst: number) => Promise<Reservation>;
  settle: (requestId: string, result: Settlement) => Promise<void>;
};

// A token is at least one byte of text, so the byte length is a safe upper bound for the input.
export function worstCost(messages: Message[], maxOutput: number): number {
  const bytes = messages.reduce((sum, message) => sum + new TextEncoder().encode(message.content).length, 100);
  return Math.ceil(bytes * PRICE.inputMiss + maxOutput * PRICE.output);
}

export function actualCost(usage: Usage): number {
  return Math.ceil(usage.miss * PRICE.inputMiss + usage.hit * PRICE.inputHit + usage.output * PRICE.output);
}

// `sql` is a tagged template of the "postgres" package: every value goes as a parameter.
// deno-lint-ignore no-explicit-any
type Sql = (strings: TemplateStringsArray, ...values: any[]) => PromiseLike<Record<string, unknown>[]>;

export function createBudget(sql: Sql): Budget {
  return {
    async reserve(user, requestId, task, worst) {
      const rows = await sql`select fit_private.ai_reserve(${user}::uuid, ${requestId}::uuid, ${task}, ${worst}::bigint, ${PRICE.version}) as result`;
      return rows[0].result as Reservation;
    },
    async settle(requestId, { status, cost, usage, latency, error }) {
      const input = usage ? usage.miss + usage.hit : null;
      await sql`select fit_private.ai_reconcile(${requestId}::uuid, ${status}, ${cost}::bigint, ${input}::int, ${usage?.output ?? null}::int, ${latency}::int, ${error})`;
    },
  };
}
