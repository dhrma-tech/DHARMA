import { beforeEach, describe, expect, it, vi } from "vitest";

const embedContent = vi.fn();
const generateContentStream = vi.fn();
let configured = true;

/** Fake postgres.js tagged template: records every query, answers match_chunks with `matches`. */
const db = vi.hoisted(() => {
  const state = {
    queries: [] as { text: string; values: unknown[] }[],
    matches: [] as unknown[],
    fail: false,
  };
  const sql = (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.join("$");
    state.queries.push({ text, values });
    if (state.fail) return Promise.reject(new Error("db down"));
    return Promise.resolve(text.includes("match_chunks") ? state.matches : []);
  };
  return { state, sql };
});
const find = (needle: string) => db.state.queries.filter((q) => q.text.includes(needle));

vi.mock("@/lib/db", () => ({
  get sql() {
    return configured ? db.sql : null;
  },
}));
vi.mock("@/lib/ai/gemini", async (orig) => ({
  ...(await orig<typeof import("@/lib/ai/gemini")>()),
  getGenAI: () => (configured ? { models: { embedContent, generateContentStream } } : null),
}));

import { POST } from "@/app/api/ask/route";
import { SOURCES_HEADER, REFUSAL } from "@/lib/ai/constants";
import { createMemoryLimiter, setLimiter } from "@/lib/ratelimit";

async function* streamOf(parts: string[]) {
  for (const text of parts) yield { text };
}

function req(body: unknown, ip = "1.2.3.4") {
  return new Request("http://localhost/api/ask", {
    method: "POST",
    headers: { "content-type": "application/json", host: "localhost", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

const QUESTION = { question: "What is DStack?" };

describe("POST /api/ask", () => {
  beforeEach(() => {
    setLimiter(createMemoryLimiter());
    configured = true;
    db.state.queries = [];
    db.state.fail = false;
    db.state.matches = [
      { source: "project:dstack", title: "DStack", content: "DStack is a CLI.", similarity: 0.8 },
      { source: "about", title: "About", content: "Mechatronics student.", similarity: 0.5 },
    ];
    embedContent.mockReset().mockResolvedValue({ embeddings: [{ values: Array(768).fill(0.1) }] });
    generateContentStream.mockReset().mockImplementation(async () => streamOf(["Dharma built ", "DStack, a CLI."]));
  });

  it("streams a grounded answer with source chips and logs the query", async () => {
    const res = await POST(req(QUESTION));
    expect(res.status).toBe(200);
    expect(JSON.parse(decodeURIComponent(res.headers.get(SOURCES_HEADER)!))).toEqual([
      { title: "DStack", href: "/projects/dstack" },
      { title: "About", href: "/#about" },
    ]);
    expect(await res.text()).toBe("Dharma built DStack, a CLI.");

    const [match] = find("portfolio.match_chunks");
    expect(match.text).toContain("::extensions.vector");
    expect(match.values[0]).toMatch(/^\[0\.1(,0\.1){767}\]$/);
    expect(match.values[1]).toBe(5);
    const call = generateContentStream.mock.calls[0][0];
    expect(call.config.systemInstruction).toContain(REFUSAL);
    expect(call.contents[0].parts[0].text).toContain("DStack is a CLI.");
    const [log] = find("insert into portfolio.ai_queries");
    expect(log.values.slice(0, 2)).toEqual(["What is DStack?", true]);
    expect(log.values[2]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("logs refusals as unanswered", async () => {
    generateContentStream.mockImplementation(async () => streamOf([`${REFUSAL} at the contact form below.`]));
    const res = await POST(req({ question: "Capital of France?" }));
    await res.text();
    expect(find("insert into portfolio.ai_queries")[0].values[1]).toBe(false);
  });

  it("validates the question", async () => {
    const res = await POST(req({ question: "x".repeat(301) }));
    expect(res.status).toBe(400);
    expect(generateContentStream).not.toHaveBeenCalled();
  });

  it("limits each IP to 10 questions per hour", async () => {
    for (let i = 0; i < 10; i++) expect((await POST(req(QUESTION))).status).toBe(200);
    const res = await POST(req(QUESTION));
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("RATE_LIMITED");
  });

  it("enforces the global daily cap", async () => {
    for (let i = 0; i < 200; i++) await POST(req(QUESTION, `10.0.${i >> 8}.${i & 255}`));
    const res = await POST(req(QUESTION, "9.9.9.9"));
    expect(res.status).toBe(429);
    expect((await res.json()).error.code).toBe("DAILY_LIMIT");
  });

  it("returns 503 when Gemini fails before streaming", async () => {
    generateContentStream.mockRejectedValue(new Error("quota"));
    expect((await POST(req(QUESTION))).status).toBe(503);
  });

  it("returns 503 when retrieval fails (database down)", async () => {
    db.state.fail = true;
    expect((await POST(req(QUESTION))).status).toBe(503);
  });

  it("returns 503 when not configured", async () => {
    configured = false;
    expect((await POST(req(QUESTION))).status).toBe(503);
  });
});
