"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useMode, useThemeClass } from "@/components/mode/ModeProvider";
import { showToast } from "@/components/ui/Toaster";
import { SEASON_KEY, resolveSeason } from "@/lib/season";
import { scoreItem, type PaletteItem } from "./types";

const GROUP_ORDER: PaletteItem["group"][] = ["Pages", "Projects", "Actions", "Sakura", "Elsewhere"];

/** ⌘K / Ctrl+K palette. Loaded on first open; focus is trapped and restored on close. */
export default function CommandPalette({ items, onClose }: { items: PaletteItem[]; onClose: () => void }) {
  const router = useRouter();
  const { mode, toggleMode, toggleTheme } = useMode();
  const theme = useThemeClass();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  // Dynamic labels for the two toggles.
  const withLabels = useMemo(
    () =>
      items.filter((it) => !it.onlyMode || it.onlyMode === mode).map((it) =>
        it.action.type === "mode"
          ? { ...it, label: `Switch to ${mode === "ink" ? "Sakura" : "Ink"} mode` }
          : it.action.type === "theme"
            ? { ...it, label: `Switch to ${theme === "dark" ? "light" : "dark"} theme` }
            : it
      ),
    [items, mode, theme]
  );

  const results = useMemo(() => {
    const scored = withLabels
      .map((it) => ({ it, s: scoreItem(it, query) }))
      .filter((x): x is { it: PaletteItem; s: number } => x.s !== null);
    if (query.trim()) scored.sort((a, b) => a.s - b.s);
    else scored.sort((a, b) => GROUP_ORDER.indexOf(a.it.group) - GROUP_ORDER.indexOf(b.it.group));
    return scored.map((x) => x.it);
  }, [withLabels, query]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const rootEl = document.documentElement;
    rootEl.setAttribute("data-palette-open", "");
    inputRef.current?.focus();
    return () => {
      rootEl.removeAttribute("data-palette-open");
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  function run(item: PaletteItem) {
    const a = item.action;
    onClose();
    if (a.type === "nav") router.push(a.href);
    else if (a.type === "external") window.open(a.href, "_blank", "noopener,noreferrer");
    else if (a.type === "copy") {
      navigator.clipboard?.writeText(a.text).then(
        () => showToast(a.toast),
        () => showToast(`Copy failed. Email: ${a.text}`)
      );
    } else if (a.type === "theme") toggleTheme();
    else if (a.type === "mode") toggleMode();
    else if (a.type === "season") {
      try {
        localStorage.setItem(SEASON_KEY, a.value);
      } catch {
        /* storage blocked: applies to this page only */
      }
      document.documentElement.setAttribute("data-season", resolveSeason(a.value));
      showToast(a.value === "auto" ? `Season follows the month (${resolveSeason("auto")})` : `Season: ${a.value}`);
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = results[active];
      if (item) run(item);
    } else if (e.key === "Tab") {
      // Single focusable element: keep focus in the dialog.
      e.preventDefault();
    }
  }

  return (
    <div className="palette-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Command palette" className="palette" onKeyDown={onKeyDown}>
        <div className="palette-input">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder="Search pages, projects, actions"
            aria-label="Search commands"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results.length ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
          />
          <kbd className="kbd">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label="Commands" className="palette-list">
          {results.length === 0 && <li className="palette-empty">No matches.</li>}
          {results.map((item, i) => {
            const header = !query.trim() && (i === 0 || results[i - 1].group !== item.group) ? item.group : null;
            return (
              <li key={item.id} role="presentation">
                {header && (
                  <div className="palette-group" aria-hidden="true">
                    {header}
                  </div>
                )}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className="palette-item"
                  onMouseMove={() => setActive(i)}
                  onClick={() => run(item)}
                >
                  <span className="palette-label">{item.label}</span>
                  {item.hint && <span className="palette-hint">{item.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="palette-foot" aria-hidden="true">
          <span>
            <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> move
          </span>
          <span>
            <kbd className="kbd">Enter</kbd> open
          </span>
          <span>
            <kbd className="kbd">m</kbd> mode · <kbd className="kbd">d</kbd> theme
          </span>
        </div>
      </div>
    </div>
  );
}
