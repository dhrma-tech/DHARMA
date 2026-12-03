"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useActive, useReducedMotion } from "./useArt";

/**
 * Original tanuki mascot sitting under the tree. Idle blink, an ear twitch every ~8 s,
 * eyes that follow the cursor (desktop, throttled to animation frames) and a small wave
 * when clicked. It's a real button, so the wave works from the keyboard too.
 */
export default function Tanuki() {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const active = useActive(ref);
  const [waving, setWaving] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !active || !window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    let mx = 0;
    let my = 0;
    const apply = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const dx = mx - (r.left + r.width / 2);
      const dy = my - (r.top + r.height * 0.4);
      const d = Math.max(1, Math.hypot(dx, dy));
      el.style.setProperty("--eye-x", `${((dx / d) * 1.6).toFixed(2)}px`);
      el.style.setProperty("--eye-y", `${((dy / d) * 1.2).toFixed(2)}px`);
    };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, [reduced, active]);

  useEffect(() => {
    if (!waving) return;
    const t = setTimeout(() => setWaving(false), 1400);
    return () => clearTimeout(t);
  }, [waving]);

  return (
    <button
      ref={ref}
      type="button"
      className={`sk-tanuki ${waving ? "is-waving" : ""}`}
      aria-label="Tanuki mascot: click to say hi"
      onClick={() => setWaving(true)}
      data-sakura-art="tanuki"
      style={{ "--eye-x": "0px", "--eye-y": "0px" } as CSSProperties}
    >
      <svg viewBox="0 0 120 112" aria-hidden="true">
        {/* tail */}
        <g className="tk-tail">
          <path d="M84 92 C108 92 116 70 104 58 C98 52 90 62 92 72 C93 80 88 86 80 86 Z" className="tk-fur" />
          <path d="M100 60 C104 63 106 67 106 70 L98 68 Z M94 74 C99 76 103 78 104 82 L95 80 Z" className="tk-mask" />
        </g>
        {/* body + belly */}
        <ellipse cx={58} cy={80} rx={30} ry={27} className="tk-fur" />
        <ellipse cx={58} cy={86} rx={18} ry={17} className="tk-belly" />
        {/* feet */}
        <ellipse cx={42} cy={105} rx={10} ry={5} className="tk-mask" />
        <ellipse cx={74} cy={105} rx={10} ry={5} className="tk-mask" />
        {/* paws: the right one waves */}
        <ellipse cx={46} cy={88} rx={6} ry={8} className="tk-mask" />
        <g className="tk-paw">
          <ellipse cx={70} cy={88} rx={6} ry={8} className="tk-mask" />
        </g>
        {/* ears */}
        <path d="M38 30 C33 15 41 10 49 22 Z" className="tk-mask tk-ear-l" />
        <path d="M78 30 C83 15 75 10 67 22 Z" className="tk-mask tk-ear-r" />
        {/* head */}
        <circle cx={58} cy={44} r={24} className="tk-fur" />
        {/* leaf on the head (folklore nod), season-coloured */}
        <path d="M56 21 C50 12 58 6 64 10 C66 16 62 20 56 21 Z" className="tk-leaf" />
        {/* face mask, muzzle, nose */}
        <ellipse cx={47} cy={46} rx={10} ry={7.5} className="tk-mask" transform="rotate(-12 47 46)" />
        <ellipse cx={69} cy={46} rx={10} ry={7.5} className="tk-mask" transform="rotate(12 69 46)" />
        <ellipse cx={58} cy={55} rx={11} ry={8} className="tk-belly" />
        <ellipse cx={58} cy={51} rx={3.4} ry={2.4} className="tk-nose" />
        <path d="M54 57 Q58 60 62 57" className="tk-mouth" />
        {/* eyes */}
        <circle cx={48} cy={45} r={3.6} className="tk-eye" />
        <circle cx={68} cy={45} r={3.6} className="tk-eye" />
        <g className="tk-pupils">
          <circle cx={48} cy={45} r={2.1} className="tk-nose" />
          <circle cx={68} cy={45} r={2.1} className="tk-nose" />
        </g>
        <g className="tk-lids">
          <rect x={43} y={40} width={10} height={10} className="tk-mask" />
          <rect x={63} y={40} width={10} height={10} className="tk-mask" />
        </g>
      </svg>
    </button>
  );
}
