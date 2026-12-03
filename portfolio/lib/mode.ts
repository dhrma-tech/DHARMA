// Display mode (Ink | Sakura) and theme (light | dark) contracts. Shared by proxy, layout,
// the no-flash head script and the client provider. Keep this file dependency-free.

export const MODES = ["ink", "sakura"] as const;
export type Mode = (typeof MODES)[number];
/** Sakura is the default; Ink is one click (or m) away. */
export const DEFAULT_MODE: Mode = "sakura";

export const MODE_COOKIE = "mode";
export const MODE_QUERY = "mode";
export const MODE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** localStorage key; same key next-themes used, so returning visitors keep their choice. */
export const THEME_KEY = "theme";
export type Theme = "light" | "dark";

/** Old names that still work: links and cookies from the Pixel era map to Sakura. */
export const MODE_ALIASES: Record<string, Mode> = { pixel: "sakura" };

/** A current mode name, or a legacy alias mapped to its current mode. */
export function parseMode(value: string | null | undefined): Mode | null {
  if (value === "ink" || value === "sakura") return value;
  return (value && MODE_ALIASES[value]) || null;
}

/** True for a legacy alias (e.g. "pixel"), which callers rewrite to the current name. */
export function isModeAlias(value: string | null | undefined): boolean {
  return !!value && value in MODE_ALIASES;
}

/** ?mode= wins (shareable), then the cookie, then the default (Sakura). */
export function resolveMode(query: string | null | undefined, cookie: string | null | undefined): Mode {
  return parseMode(query) ?? parseMode(cookie) ?? DEFAULT_MODE;
}

/** With no stored theme: Ink follows the OS, Sakura defaults to dark. */
export function resolveTheme(stored: string | null | undefined, mode: Mode, systemDark: boolean): Theme {
  if (stored === "light" || stored === "dark") return stored;
  return mode === "sakura" ? "dark" : systemDark ? "dark" : "light";
}

export function modeCookie(mode: Mode): string {
  return `${MODE_COOKIE}=${mode}; Path=/; Max-Age=${MODE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

/**
 * Runs first in <head>, before paint:
 * 1. theme: localStorage, else (Ink: OS, Sakura: dark) → class + color-scheme on <html>.
 * 2. mode fallback: if ?mode= or the cookie disagrees with the server-rendered data-mode
 *    (only possible with a stale cached page), fix the attribute and flag it.
 */
export const HEAD_SCRIPT = `(function(){try{var d=document.documentElement;d.classList.add("js");var m=d.getAttribute("data-mode"),q=new URLSearchParams(location.search).get("${MODE_QUERY}"),c=(document.cookie.match(/(?:^|; )${MODE_COOKIE}=(ink|sakura|pixel)/)||[])[1];if(q==="pixel")q="sakura";if(c==="pixel")c="sakura";var w=(q==="ink"||q==="sakura")?q:c;if(w&&w!==m){d.setAttribute("data-mode",w);d.setAttribute("data-mode-stale","");m=w}var s=null;try{s=localStorage.getItem("${THEME_KEY}")}catch(e){}var t=(s==="light"||s==="dark")?s:(m==="sakura"?"dark":(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));d.classList.remove("light","dark");d.classList.add(t);d.style.colorScheme=t}catch(e){}})();`;
