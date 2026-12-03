"use client";

import { useRef, type KeyboardEvent } from "react";
import { MODES, type Mode } from "@/lib/mode";
import { useMode } from "./ModeProvider";

const LABEL: Record<Mode, string> = { ink: "Ink", sakura: "Sakura" };

/** Segmented control (radiogroup): click, ←/→, or press `m` anywhere. */
export default function ModeSwitch({ className }: { className?: string }) {
  const { mode, setMode } = useMode();
  const refs = useRef<Record<Mode, HTMLButtonElement | null>>({ ink: null, sakura: null });

  function onKeyDown(e: KeyboardEvent) {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const next: Mode = mode === "ink" ? "sakura" : "ink";
    setMode(next);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label="Display mode (press m)" className={`seg ${className ?? ""}`} onKeyDown={onKeyDown}>
      {MODES.map((m) => (
        <button
          key={m}
          ref={(el) => {
            refs.current[m] = el;
          }}
          type="button"
          role="radio"
          aria-checked={mode === m}
          tabIndex={mode === m ? 0 : -1}
          onClick={() => setMode(m)}
          className="seg-item"
        >
          {LABEL[m]}
        </button>
      ))}
    </div>
  );
}
