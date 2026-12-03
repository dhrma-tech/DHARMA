// Pixel-art primitives, ported from dhrma-tech/ONE apps/web/src/art/scenes.tsx (R, Stars, Frame).
// Everything is drawn on a 4/8px grid with crispEdges; colours come from theme tokens.
import type { CSSProperties, ReactNode } from "react";

export const V = (name: string) => `var(--${name})`;
export type S = CSSProperties & Record<`--${string}`, string | number>;

/** Deterministic PRNG (same seed → same art on server and client). */
export function makeRng(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

export function R({
  x,
  y,
  w,
  h,
  f,
  o,
  cls,
  s,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  f: string;
  o?: number;
  cls?: string;
  s?: S;
}) {
  return <rect x={x} y={y} width={w} height={h} fill={f} opacity={o} className={cls} style={s} shapeRendering="crispEdges" />;
}

/** Deterministic star field (same seed → same sky on server and client). */
/** Only the big stars twinkle (few animated nodes = cheap); `still` turns twinkling off. */
export function Stars({
  n = 28,
  seed = 7,
  maxY = 120,
  x0 = 0,
  x1 = 800,
  still = false,
}: {
  n?: number;
  seed?: number;
  maxY?: number;
  x0?: number;
  x1?: number;
  still?: boolean;
}) {
  const rnd = makeRng(seed);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const x = Math.round((x0 + rnd() * (x1 - x0)) / 4) * 4;
        const y = Math.round((8 + rnd() * maxY) / 4) * 4;
        const big = rnd() > 0.8;
        return (
          <R
            key={i}
            x={x}
            y={y}
            w={big ? 4 : 2}
            h={big ? 4 : 2}
            f={V("particle")}
            cls={big && !still ? "anim-twinkle" : undefined}
            s={big && !still ? { "--dur": `${(2 + rnd() * 3).toFixed(2)}s`, animationDelay: `-${(rnd() * 4).toFixed(2)}s` } : undefined}
          />
        );
      })}
    </g>
  );
}

/** Shows the content band (y 28–228) scaled to fit; sky and stars run past both sides. */
export function Frame({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg className="scene" viewBox="0 28 800 200" preserveAspectRatio="xMidYMid meet" role="img" aria-label={label}>
      <rect x={-2400} y={-200} width={5600} height={700} fill={V("scene-sky")} />
      <Stars n={26} x0={-1600} x1={-8} maxY={150} seed={11} still />
      <Stars n={26} x0={808} x1={2400} maxY={150} seed={23} still />
      {children}
    </svg>
  );
}
