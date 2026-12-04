import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidateTag, revalidatePath } = vi.hoisted(() => ({ revalidateTag: vi.fn(), revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag, revalidatePath }));

import { POST } from "@/app/api/revalidate/route";
import { PUBLIC_CACHE_TAG, REVALIDATE_TAGS } from "@/lib/cache";

const SECRET = "test-secret";

function req(body?: unknown, secret: string | null = SECRET) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (secret) headers["x-revalidate-secret"] = secret;
  return new Request("http://localhost/api/revalidate", {
    method: "POST",
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

const purged = () => revalidateTag.mock.calls.map((c) => c[0]);

describe("POST /api/revalidate", () => {
  beforeEach(() => {
    process.env.REVALIDATE_SECRET = SECRET;
    revalidateTag.mockReset();
    revalidatePath.mockReset();
  });

  it("rejects a missing or wrong secret without purging anything", async () => {
    expect((await POST(req({ tags: ["projects"] }, null))).status).toBe(401);
    expect((await POST(req({ tags: ["projects"] }, "nope"))).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("purges exactly the tags ONE sends after a sync, then the page tree", async () => {
    const res = await POST(req({ tags: ["projects", "profile", "stats"] }));
    expect(res.status).toBe(200);
    expect(purged()).toEqual(["projects", "profile", "stats"]);
    expect(revalidateTag.mock.calls.every((c) => c[1] === "max")).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
    expect(await res.json()).toMatchObject({ ok: true, tags: ["projects", "profile", "stats"], ignored: [] });
  });

  it("only honours whitelisted tags and reports the rest", async () => {
    const res = await POST(req({ tags: ["now", "evil", PUBLIC_CACHE_TAG, "now", 42] }));
    expect(res.status).toBe(200);
    expect(purged()).toEqual(["now", PUBLIC_CACHE_TAG]);
    expect((await res.json()).ignored).toEqual(["evil", "42"]);
  });

  it("refuses a body with no allowed tag", async () => {
    const res = await POST(req({ tags: ["evil", "_N_T_/"] }));
    expect(res.status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("no body (or no tags) purges every allowed tag", async () => {
    expect((await POST(req())).status).toBe(200);
    expect(purged()).toEqual([...REVALIDATE_TAGS]);
    revalidateTag.mockReset();
    expect((await POST(req({}))).status).toBe(200);
    expect(purged()).toEqual([...REVALIDATE_TAGS]);
  });

  it("rejects malformed bodies", async () => {
    expect((await POST(req("{not json"))).status).toBe(400);
    expect((await POST(req({ tags: "projects" }))).status).toBe(400);
    expect((await POST(req({ tags: ["x".repeat(2000)] }))).status).toBe(413);
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
