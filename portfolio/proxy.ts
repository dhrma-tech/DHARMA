import { NextResponse, type NextRequest } from "next/server";
import { MODE_COOKIE, MODE_COOKIE_MAX_AGE, MODE_QUERY, isModeAlias, parseMode, resolveMode } from "@/lib/mode";

/**
 * Serves every page in the visitor's display mode without changing the URL:
 * /x → /{ink|sakura}/x (both prerendered). `?mode=` wins and is stored in the cookie,
 * so a shared link sticks for the next clicks. Direct hits on /ink/* or /sakura/* are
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

  // Legacy ?mode=pixel: redirect to the current name so shared links show ?mode=sakura.
  const rawQuery = url.searchParams.get(MODE_QUERY);
  if (isModeAlias(rawQuery)) {
    const renamed = url.clone();
    renamed.searchParams.set(MODE_QUERY, parseMode(rawQuery)!);
    return NextResponse.redirect(renamed, 308);
  }

  const query = parseMode(rawQuery);
  const rawCookie = req.cookies.get(MODE_COOKIE)?.value;
  const mode = resolveMode(query, rawCookie);

  const target = url.clone();
  target.pathname = `/${mode}${url.pathname === "/" ? "" : url.pathname}`;
  const res = NextResponse.rewrite(target);
  // Store an explicit ?mode=, and upgrade a legacy cookie value (pixel → sakura).
  const store = query ?? (isModeAlias(rawCookie) ? mode : null);
  if (store && rawCookie !== store) {
    res.cookies.set(MODE_COOKIE, store, { path: "/", maxAge: MODE_COOKIE_MAX_AGE, sameSite: "lax" });
  }
  return res;
}

export const config = {
  // Pages only: skip API, Next internals, OG/metadata routes and any file with an extension.
  matcher: ["/((?!api|_next|_vercel|og|opengraph-image|twitter-image|icon|apple-icon|.*\\..*).*)"],
};
