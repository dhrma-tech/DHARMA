"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { MODE_QUERY, THEME_KEY, modeCookie, parseMode, resolveTheme, type Mode, type Theme } from "@/lib/mode";
import { SEASON_KEY, parseSeasonChoice, resolveSeason } from "@/lib/season";

interface ModeContextValue {
  mode: Mode;
  setMode: (mode: Mode) => void;
  toggleMode: () => void;
  toggleTheme: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean | ((v: boolean) => boolean)) => void;
}

const ModeContext = createContext<ModeContextValue | null>(null);

/** Current theme from the <html> class. Only for client-mounted UI (e.g. the palette). */
export function useThemeClass(): Theme {
  return useSyncExternalStore<Theme>(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light"
  );
}

export function useMode() {
  const ctx = useContext(ModeContext);
  if (!ctx) throw new Error("useMode must be used inside <ModeProvider>");
  return ctx;
}

const root = () => document.documentElement;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
// React flushes the store update in a microtask; one macrotask later the DOM is committed.
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Crossfades a DOM change with the View Transitions API; instant under reduced motion. */
function withTransition(update: () => Promise<void> | void) {
  const doc = document as Document & { startViewTransition?: (cb: () => Promise<void> | void) => unknown };
  if (!doc.startViewTransition || reducedMotion()) {
    void update();
    return;
  }
  doc.startViewTransition(update);
}

/**
 * <html> is the source of truth: data-mode (server-rendered) and the theme class (head
 * script). The theme is deliberately not React state during hydration: the server can't
 * know it, and a mismatch would force a re-render. Use useThemeClass() after mount.
 */
export function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(root(), { attributes: true, attributeFilter: ["class", "data-mode"] });
  return () => observer.disconnect();
}

function applyTheme(theme: Theme) {
  root().classList.remove("light", "dark");
  root().classList.add(theme);
  root().style.colorScheme = theme;
}

function storedTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el?.tagName) return false;
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
}

/**
 * Owns display mode + theme. Switching updates <html>, the cookie and the variant
 * slots inside one view transition: no reload, no refetch.
 */
export default function ModeProvider({ initialMode, children }: { initialMode: Mode; children: ReactNode }) {
  const mode = useSyncExternalStore(
    subscribe,
    () => parseMode(root().getAttribute("data-mode")) ?? initialMode,
    () => initialMode
  );
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    root().removeAttribute("data-mode-stale");
    // Some routes (e.g. the 404) re-render <html> on the client and drop what the head
    // script set before paint. Restore the theme class, the js flag and the season.
    const r = root();
    r.classList.add("js");
    if (!r.classList.contains("light") && !r.classList.contains("dark")) {
      applyTheme(resolveTheme(storedTheme(), parseMode(r.getAttribute("data-mode")) ?? "ink", systemDark()));
    }
    if (!r.getAttribute("data-season")) {
      let choice: string | null = null;
      try {
        choice = localStorage.getItem(SEASON_KEY);
      } catch {
        /* storage blocked */
      }
      r.setAttribute("data-season", resolveSeason(parseSeasonChoice(choice)));
    }
    // With no stored theme, Ink follows the OS live.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (storedTheme()) return;
      applyTheme(resolveTheme(null, parseMode(root().getAttribute("data-mode")) ?? "ink", mq.matches));
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const setMode = useCallback((next: Mode) => {
    if (root().getAttribute("data-mode") === next) return;
    withTransition(async () => {
      root().setAttribute("data-mode", next);
      document.cookie = modeCookie(next);
      // Sakura defaults to dark only when the visitor never picked a theme.
      if (!storedTheme()) applyTheme(resolveTheme(null, next, systemDark()));
      await nextTask();
    });
    // Drop ?mode= so the address bar reflects the stored choice.
    const url = new URL(window.location.href);
    if (url.searchParams.has(MODE_QUERY)) {
      url.searchParams.delete(MODE_QUERY);
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(root().getAttribute("data-mode") === "sakura" ? "ink" : "sakura");
  }, [setMode]);

  const toggleTheme = useCallback(() => {
    const next: Theme = root().classList.contains("dark") ? "light" : "dark";
    withTransition(async () => {
      applyTheme(next);
      await nextTask();
    });
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked: the choice lasts for this page */
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || isTyping(e.target)) return;
      if (root().hasAttribute("data-palette-open")) return;
      const key = e.key.toLowerCase();
      if (key === "m") toggleMode();
      else if (key === "d") toggleTheme();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleMode, toggleTheme]);

  const value = useMemo(
    () => ({ mode, setMode, toggleMode, toggleTheme, paletteOpen, setPaletteOpen }),
    [mode, setMode, toggleMode, toggleTheme, paletteOpen]
  );
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}
