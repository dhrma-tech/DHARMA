"use client";

import dynamic from "next/dynamic";
import { useMode } from "@/components/mode/ModeProvider";
import type { PaletteItem } from "./types";

// The palette's code only loads the first time it opens.
const CommandPalette = dynamic(() => import("./CommandPalette"), { ssr: false });

export default function PaletteRoot({ items }: { items: PaletteItem[] }) {
  const { paletteOpen, setPaletteOpen } = useMode();
  if (!paletteOpen) return null;
  return <CommandPalette items={items} onClose={() => setPaletteOpen(false)} />;
}

/** The visible ⌘K hint is a real button. */
export function PaletteButton({ className }: { className?: string }) {
  const { setPaletteOpen } = useMode();
  return (
    <button
      type="button"
      onClick={() => setPaletteOpen(true)}
      aria-haspopup="dialog"
      title="Command palette (Ctrl+K or ⌘K)"
      className={`palette-btn ${className ?? ""}`}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <span className="sr-only">Open command palette</span>
      <kbd className="kbd">⌘K</kbd>
    </button>
  );
}
