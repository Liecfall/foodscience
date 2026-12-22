// The model behind the coach: DeepSeek, or a free stand-in that answers the same way every time.
import type { Usage } from "./budget.ts";
import type { Message } from "./prompt.ts";

export type Completion = { content: string; usage: Usage | null };
export type Provider = (messages: Message[], maxOutput: number) => Promise<Completion>;

// `billed` is false only when the provider refused before doing any work.
export class ProviderError extends Error {
  code: string;
  billed: boolean;
  constructor(code: string, billed: boolean) {
    super(code);
    this.code = code;
    this.billed = billed;
  }
}

const REFUSED_UNBILLED = [400, 401, 402, 422, 429];
const count = (value: unknown) => Number.isInteger(value) && (value as number) >= 0 ? value as number : null;

function readUsage(usage: Record<string, unknown> | undefined): Usage | null {
  const output = count(usage?.completion_tokens);
  const hit = count(usage?.prompt_cache_hit_tokens) ?? 0;
  const miss = count(usage?.prompt_cache_miss_tokens) ?? count(usage?.prompt_tokens);
  return output === null || miss === null ? null : { miss, hit, output };
}

// The key goes into one header and nowhere else: no logs, no errors, no answers.
export function createDeepSeekProvider(
  { apiKey, fetcher = fetch, timeoutMs = 20000 }: { apiKey: string; fetcher?: typeof fetch; timeoutMs?: number },
): Provider {
  return async (messages, maxOutput) => {
    let response: Response;
    try {
      response = await fetcher("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "deepseek-flash",
          messages,
          max_tokens: maxOutput,
          temperature: 0.2,
          thinking: { type: "disabled" }, // On by default, and reasoning tokens are billed.
          response_format: { type: "json_object" },
          stream: false,
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new ProviderError((error as Error)?.name === "TimeoutError" ? "timeout" : "network", true);
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new ProviderError("http_" + response.status, !REFUSED_UNBILLED.includes(response.status));
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw new ProviderError("bad_response", true);
    }
    const content = data?.choices?.[0]?.message?.content;
    return { content: typeof content === "string" ? content : "", usage: readUsage(data?.usage) };
  };
}

// Says plainly that it is not the model, so a test deployment cannot pass for the real coach.
export function createMockProvider(): Provider {
  return (messages) => {
    const prompt = messages.at(-1)!.content;
    const block = (name: string) => prompt.match(new RegExp(`<${name}>\\n([\\s\\S]*?)\\n</${name}>`))?.[1] ?? "";
    const ids = (name: string) => block(name).split("\n").map((line) => line.split(" | ")[0]).filter(Boolean);
    const german = block("language") === "de";
    const draft = block("task") === "workout_draft";
    const content = JSON.stringify({
      answer: german
        ? "Testantwort ohne KI: Die Verbindung funktioniert, ein Modell ist noch nicht angeschlossen."
        : "Тестовый ответ без ИИ: связь работает, модель ещё не подключена.",
      source_ids: ids("sources").slice(0, 2),
      limitations: [german ? "Kein echtes Modell." : "Настоящая модель не используется."],
      suggested_actions: [draft ? "save_draft" : "none"],
      draft: draft
        ? {
          title: german ? "Testplan" : "Пробный план",
          exercises: block("exercises").split("\n").slice(0, 2).map((line) => {
            const [exercise_id, , , unit] = line.split(" | ");
            return { exercise_id, sets: 2, target: unit === "reps" ? 8 : unit === "seconds" ? 30 : 10, rest_s: 90 };
          }),
        }
        : null,
    });
    return Promise.resolve({ content, usage: { miss: 0, hit: 0, output: 0 } });
  };
}
