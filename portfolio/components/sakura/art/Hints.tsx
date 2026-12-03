"use client";

import { useEffect, useState } from "react";

const KEY = "sakura-hints-seen";

interface Spot {
  x: number;
  y: number;
}

/** A brush-stroke arrow (two tapered strokes and a hooked head), drawn for this site. */
function BrushArrow({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 90 60" className="sk-hint-arrow" style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden="true">
      <path d="M6 54 C18 40 30 26 54 16 C62 13 70 11 78 9" className="sk-brush" />
      <path d="M8 52 C20 39 33 27 55 18" className="sk-brush dry" />
      <path d="M66 4 C72 7 77 9 80 9 C76 13 72 17 70 22" className="sk-brush head" />
    </svg>
  );
}

/**
 * First-visit hints: brush annotations pointing at the mode switch and ⌘K. Shown once
 * (localStorage, guarded), only on wide screens; dismissed on click, key, scroll or after 9 s.
 */
export default function Hints() {
  const [spots, setSpots] = useState<{ mode: Spot; palette: Spot } | null>(null);

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(KEY) === "1";
    } catch {
      seen = true; // storage blocked: don't nag on every view
    }
    if (seen || window.innerWidth < 1024) return;
    const place = () => {
      const m = document.querySelector(".site-controls .seg")?.getBoundingClientRect();
      const p = document.querySelector(".site-controls .palette-btn")?.getBoundingClientRect();
      if (!m || !p) return;
      setSpots({ mode: { x: m.left + m.width / 2, y: m.bottom }, palette: { x: p.left + p.width / 2, y: p.bottom } });
    };
    const show = setTimeout(place, 1200);
    const hide = () => {
      setSpots(null);
      try {
        localStorage.setItem(KEY, "1");
      } catch {
        /* ignore */
      }
      cleanup();
    };
    const auto = setTimeout(hide, 10200);
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, hide, { once: true, passive: true }));
    window.addEventListener("resize", place);
    function cleanup() {
      clearTimeout(show);
      clearTimeout(auto);
      events.forEach((e) => window.removeEventListener(e, hide));
      window.removeEventListener("resize", place);
    }
    return cleanup;
  }, []);

  if (!spots) return null;
  return (
    <div className="sk-hints" aria-hidden="true" data-sakura-art="hints">
      <div className="sk-hint" style={{ left: spots.palette.x - 214, top: spots.palette.y + 4 }}>
        <span className="sk-hint-text">⌘K finds anything</span>
        <BrushArrow />
      </div>
      <div className="sk-hint" style={{ left: spots.mode.x - 300, top: spots.mode.y + 46 }}>
        <span className="sk-hint-text">or press m for Ink</span>
        <BrushArrow />
      </div>
    </div>
  );
}
