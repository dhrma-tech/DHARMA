import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { HEAD_SCRIPT, isModeAlias, modeCookie, parseMode, resolveMode, resolveTheme } from "@/lib/mode";
import { proxy } from "@/proxy";

describe("mode parsing", () => {
  it("accepts ink and sakura, maps the legacy pixel alias to sakura", () => {
    expect(parseMode("ink")).toBe("ink");
    expect(parseMode("sakura")).toBe("sakura");
    expect(parseMode("pixel")).toBe("sakura");
    expect(isModeAlias("pixel")).toBe(true);
    expect(isModeAlias("sakura")).toBe(false);
    expect(parseMode("Sakura")).toBeNull();
    expect(parseMode("bogus")).toBeNull();
    expect(parseMode(undefined)).toBeNull();
  });

  it("?mode= beats the cookie, the cookie beats the default", () => {
    expect(resolveMode("sakura", "ink")).toBe("sakura");
    expect(resolveMode(null, "sakura")).toBe("sakura");
    expect(resolveMode("bogus", "sakura")).toBe("sakura");
    expect(resolveMode(null, undefined)).toBe("sakura");
  });

  it("theme: stored wins; otherwise Ink follows the OS and Sakura is dark", () => {
    expect(resolveTheme("light", "sakura", true)).toBe("light");
    expect(resolveTheme(null, "sakura", false)).toBe("dark");
    expect(resolveTheme(null, "ink", false)).toBe("light");
    expect(resolveTheme(null, "ink", true)).toBe("dark");
  });

  it("writes a long-lived, lax, site-wide cookie", () => {
    expect(modeCookie("sakura")).toMatch(/^mode=sakura; Path=\/; Max-Age=\d+; SameSite=Lax$/);
  });

  it("head script is small", () => {
    expect(HEAD_SCRIPT.length).toBeLessThan(800);
  });
});

const req = (path: string, cookie?: string) =>
  new NextRequest(new URL(path, "https://example.test"), { headers: cookie ? { cookie } : {} });
const rewriteOf = (res: Response) => res.headers.get("x-middleware-rewrite");

describe("proxy", () => {
  it("rewrites to Sakura by default", () => {
    expect(rewriteOf(proxy(req("/projects")))).toBe("https://example.test/sakura/projects");
    expect(rewriteOf(proxy(req("/")))).toBe("https://example.test/sakura");
  });

  it("a stored Ink choice still wins over the default", () => {
    expect(rewriteOf(proxy(req("/work", "mode=ink")))).toBe("https://example.test/ink/work");
  });

  it("uses the cookie", () => {
    expect(rewriteOf(proxy(req("/work", "mode=sakura")))).toBe("https://example.test/sakura/work");
  });

  it("?mode= overrides the cookie and stores it", () => {
    const res = proxy(req("/about?mode=sakura", "mode=ink"));
    expect(rewriteOf(res)).toBe("https://example.test/sakura/about?mode=sakura");
    expect(res.headers.get("set-cookie")).toMatch(/mode=sakura/);
  });

  it("ignores an invalid ?mode=", () => {
    const res = proxy(req("/?mode=neon", "mode=sakura"));
    expect(rewriteOf(res)).toBe("https://example.test/sakura?mode=neon");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("legacy ?mode=pixel redirects to ?mode=sakura", () => {
    const res = proxy(req("/projects?mode=pixel"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://example.test/projects?mode=sakura");
  });

  it("a legacy pixel cookie is served as sakura and upgraded", () => {
    const res = proxy(req("/work", "mode=pixel"));
    expect(rewriteOf(res)).toBe("https://example.test/sakura/work");
    expect(res.headers.get("set-cookie")).toMatch(/mode=sakura/);
  });

  it("legacy /pixel/* URLs redirect to the clean URL in sakura", () => {
    const res = proxy(req("/pixel/now"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://example.test/now?mode=sakura");
  });

  it("redirects prefixed URLs to the clean one", () => {
    const res = proxy(req("/sakura/projects/steve"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://example.test/projects/steve?mode=sakura");
  });
});
