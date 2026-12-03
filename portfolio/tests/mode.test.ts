import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { HEAD_SCRIPT, modeCookie, parseMode, resolveMode, resolveTheme } from "@/lib/mode";
import { proxy } from "@/proxy";

describe("mode parsing", () => {
  it("accepts only ink and pixel", () => {
    expect(parseMode("ink")).toBe("ink");
    expect(parseMode("pixel")).toBe("pixel");
    expect(parseMode("Pixel")).toBeNull();
    expect(parseMode("bogus")).toBeNull();
    expect(parseMode(undefined)).toBeNull();
  });

  it("?mode= beats the cookie, the cookie beats the default", () => {
    expect(resolveMode("pixel", "ink")).toBe("pixel");
    expect(resolveMode(null, "pixel")).toBe("pixel");
    expect(resolveMode("bogus", "pixel")).toBe("pixel");
    expect(resolveMode(null, undefined)).toBe("ink");
  });

  it("theme: stored wins; otherwise Ink follows the OS and Pixel is dark", () => {
    expect(resolveTheme("light", "pixel", true)).toBe("light");
    expect(resolveTheme(null, "pixel", false)).toBe("dark");
    expect(resolveTheme(null, "ink", false)).toBe("light");
    expect(resolveTheme(null, "ink", true)).toBe("dark");
  });

  it("writes a long-lived, lax, site-wide cookie", () => {
    expect(modeCookie("pixel")).toMatch(/^mode=pixel; Path=\/; Max-Age=\d+; SameSite=Lax$/);
  });

  it("head script is small", () => {
    expect(HEAD_SCRIPT.length).toBeLessThan(800);
  });
});

const req = (path: string, cookie?: string) =>
  new NextRequest(new URL(path, "https://example.test"), { headers: cookie ? { cookie } : {} });
const rewriteOf = (res: Response) => res.headers.get("x-middleware-rewrite");

describe("proxy", () => {
  it("rewrites to Ink by default", () => {
    expect(rewriteOf(proxy(req("/projects")))).toBe("https://example.test/ink/projects");
    expect(rewriteOf(proxy(req("/")))).toBe("https://example.test/ink");
  });

  it("uses the cookie", () => {
    expect(rewriteOf(proxy(req("/work", "mode=pixel")))).toBe("https://example.test/pixel/work");
  });

  it("?mode= overrides the cookie and stores it", () => {
    const res = proxy(req("/about?mode=pixel", "mode=ink"));
    expect(rewriteOf(res)).toBe("https://example.test/pixel/about?mode=pixel");
    expect(res.headers.get("set-cookie")).toMatch(/mode=pixel/);
  });

  it("ignores an invalid ?mode=", () => {
    const res = proxy(req("/?mode=neon", "mode=pixel"));
    expect(rewriteOf(res)).toBe("https://example.test/pixel?mode=neon");
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("redirects prefixed URLs to the clean one", () => {
    const res = proxy(req("/pixel/projects/steve"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://example.test/projects/steve?mode=pixel");
  });
});
