import { afterEach, describe, expect, it, vi } from "vitest";

// lib/db reads PORTFOLIO_DATABASE_URL at import time, so each case loads it fresh.
async function loadDb(url: string | undefined) {
  vi.resetModules();
  if (url === undefined) delete process.env.PORTFOLIO_DATABASE_URL;
  else process.env.PORTFOLIO_DATABASE_URL = url;
  return import("@/lib/db");
}

describe("lib/db", () => {
  afterEach(() => {
    delete process.env.PORTFOLIO_DATABASE_URL;
    vi.restoreAllMocks();
  });

  it("is null without PORTFOLIO_DATABASE_URL, and withDb returns the fallback without running the query", async () => {
    const { sql, withDb } = await loadDb(undefined);
    expect(sql).toBeNull();
    const query = vi.fn();
    expect(await withDb("test", "fallback", query)).toBe("fallback");
    expect(query).not.toHaveBeenCalled();
  });

  it("withDb logs and returns the fallback when a query fails", async () => {
    // postgres() connects lazily, so this never touches the network.
    const { sql, withDb } = await loadDb("postgres://portfolio_server:pw@127.0.0.1:6543/postgres");
    expect(sql).not.toBeNull();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await withDb("test", null, async () => Promise.reject(new Error("pooler down")))).toBeNull();
    expect(log.mock.calls[0][0]).toContain("pooler down");
    expect(await withDb("test", null, async () => 7)).toBe(7);
    await sql!.end();
  });

  describe("callers degrade gracefully when the database is not configured", () => {
    it("Now falls back to data/now.ts with no date", async () => {
      await loadDb(undefined);
      const { getNow } = await import("@/lib/data");
      const now = await getNow();
      expect(now.updated).toBeNull();
      expect(now.items.length).toBeGreaterThan(0);
    });

    it("Ask is hidden", async () => {
      await loadDb(undefined);
      process.env.GEMINI_API_KEY = "test";
      const { isAskAvailable } = await import("@/lib/data");
      expect(await isAskAvailable()).toBe(false);
      delete process.env.GEMINI_API_KEY;
    });

    it("view counts answer 503 instead of throwing", async () => {
      await loadDb(undefined);
      const { getLocalProjects } = await import("@/lib/data/static");
      const slug = getLocalProjects()[0].project.slug;
      const { GET, POST } = await import("@/app/api/views/[slug]/route");
      const ctx = { params: Promise.resolve({ slug }) };
      expect((await GET(new Request(`http://localhost/api/views/${slug}`), ctx)).status).toBe(503);
      expect((await POST(new Request(`http://localhost/api/views/${slug}`, { method: "POST" }), ctx)).status).toBe(503);
    });

    it("the reindex cron answers 503", async () => {
      await loadDb(undefined);
      process.env.CRON_SECRET = "cron";
      const { GET } = await import("@/app/api/cron/reindex/route");
      const res = await GET(new Request("http://localhost/api/cron/reindex", { headers: { authorization: "Bearer cron" } }));
      expect(res.status).toBe(503);
      delete process.env.CRON_SECRET;
    });
  });
});
