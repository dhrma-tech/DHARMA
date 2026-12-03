"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useActive, useReducedMotion } from "./useArt";

// Original banner scene: night (dark theme) or dawn (light theme) over a layered Fuji,
// a torii and stone lanterns. All colours are CSS variables (theme + season), so one
// drawing serves every combination. Each layer is an HTML wrapper so the parallax is a
// compositor-only transform.
const VB = "0 0 1200 300";

function Layer({ depth, children, className }: { depth: number; children: ReactNode; className?: string }) {
  return (
    <div className={`sk-bn-layer ${className ?? ""}`} data-depth={depth}>
      <svg viewBox={VB} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        {children}
      </svg>
    </div>
  );
}

function Lantern({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-13} y={-6} width={26} height={6} className="sk-lantern" />
      <rect x={-4} y={-26} width={8} height={20} className="sk-lantern" />
      <rect x={-11} y={-30} width={22} height={4} className="sk-lantern" />
      <rect x={-9} y={-46} width={18} height={16} className="sk-lantern" />
      <rect x={-5} y={-42} width={10} height={8} className="sk-glow-core" />
      <path d="M-17 -46 L0 -58 L17 -46 Z" className="sk-lantern" />
      <circle cx={0} cy={-61} r={3} className="sk-lantern" />
      <circle cx={0} cy={-38} r={22} className="sk-glow" />
    </g>
  );
}

const STARS = [
  [96, 40], [168, 92], [236, 28], [318, 70], [402, 34], [470, 102], [662, 26], [720, 84], [788, 44], [842, 112],
  [1086, 30], [1140, 96], [1170, 52], [40, 120], [604, 118], [1010, 150], [150, 150],
];

export default function Banner() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const active = useActive(ref);

  // Subtle parallax while the banner is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || !active) return;
    const layers = Array.from(el.querySelectorAll<HTMLElement>(".sk-bn-layer"));
    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = Math.min(window.scrollY, 600);
      for (const l of layers) l.style.transform = `translate3d(0, ${(y * Number(l.dataset.depth)).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduced, active]);

  return (
    <div ref={ref} className="sk-bn" data-sakura-art="banner">
      <Layer depth={0.06} className="sk-bn-sky">
        {STARS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 4 === 0 ? 1.8 : 1.1} className={`sk-star ${i % 3 === 0 ? "tw" : ""}`} style={{ animationDelay: `${-i * 0.7}s` }} />
        ))}
        <defs>
          <radialGradient id="sk-halo">
            <stop offset="0" className="sk-halo-in" />
            <stop offset="1" className="sk-halo-out" />
          </radialGradient>
        </defs>
        <circle cx={980} cy={122} r={110} fill="url(#sk-halo)" className="sk-halo" />
        <circle cx={980} cy={122} r={26} className="sk-orb" />
      </Layer>
      <Layer depth={0.1}>
        {/* far ranges */}
        <path d="M0 300 L0 214 C70 196 130 226 208 206 C290 186 336 236 430 246 L430 300 Z" className="sk-far2" />
        <path d="M760 300 L760 240 C860 214 930 236 1010 214 C1090 194 1150 220 1200 210 L1200 300 Z" className="sk-far2" />
        {/* Fuji */}
        <path d="M210 300 C340 246 476 160 538 118 L556 111 L574 115 L594 110 C636 146 790 240 930 300 Z" className="sk-fuji" />
        <path d="M538 118 L556 111 L574 115 L594 110 C606 122 620 134 632 144 L618 139 L606 151 L594 141 L582 155 L570 143 L558 153 L547 141 L533 148 C534 138 536 127 538 118 Z" className="sk-snowcap" />
      </Layer>
      <div className="sk-bn-layer sk-mist" data-depth={0.16} aria-hidden="true">
        <span />
        <span />
      </div>
      <Layer depth={0.22}>
        <path d="M0 300 L0 262 C160 240 300 268 470 252 C640 236 820 270 1000 250 C1100 240 1160 252 1200 246 L1200 300 Z" className="sk-mid" />
      </Layer>
      <Layer depth={0.3}>
        <path d="M740 300 C810 260 960 254 1060 300 Z" className="sk-near" />
        <path d="M0 300 L0 282 C120 276 260 286 420 280 C520 277 600 286 660 300 Z" className="sk-near" />
        {/* torii */}
        <g className="sk-torii">
          <rect x={858} y={214} width={9} height={72} />
          <rect x={923} y={214} width={9} height={72} />
          <rect x={848} y={232} width={94} height={6} />
          <rect x={890} y={220} width={10} height={14} />
          <path d="M834 214 Q895 202 956 214 L960 205 Q895 190 830 205 Z" />
          <rect x={842} y={207} width={106} height={5} className="sk-torii-dark" />
        </g>
        <Lantern x={250} y={284} />
        <Lantern x={318} y={286} />
      </Layer>
    </div>
  );
}
