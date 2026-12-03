import { NextResponse, type NextRequest } from "next/server";
import { MODE_COOKIE, MODE_COOKIE_MAX_AGE, MODE_QUERY, parseMode, resolveMode } from "@/lib/mode";

/**
 * Serves every page in the visitor's display mode without changing the URL:
 * /x → /{ink|pixel}/x (both prerendered). `?mode=` wins and is stored in the cookie,
 * so a shared link sticks for the next clicks. Direct hits on /ink/* or /pixel/* are
 * redirected to the clean URL so there are no duplicate pages.
 */
export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const [, first, ...rest] = url.pathname.split("/");

  const prefixed = parseMode(first);
  if (prefixed) {
    const clean = url.clone();
    clean.pathname = `/${rest.join("/")}`;
    clean.searchParams.set(MODE_QUERY, prefixed);
    return NextResponse.redirect(clean, 308);
  }

  const query = parseMode(url.searchParams.get(MODE_QUERY));
  const mode = resolveMode(query, req.cookies.get(MODE_COOKIE)?.value);

  const target = url.clone();
  target.pathname = `/${mode}${url.pathname === "/" ? "" : url.pathname}`;
  const res = NextResponse.rewrite(target);
  if (query && req.cookies.get(MODE_COOKIE)?.value !== query) {
    res.cookies.set(MODE_COOKIE, query, { path: "/", maxAge: MODE_COOKIE_MAX_AGE, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Pages only: skip API, Next internals, OG/metadata routes and any file with an extension.
  matcher: ["/((?!api|_next|_vercel|og|opengraph-image|twitter-image|icon|apple-icon|.*\\..*).*)"],
};
