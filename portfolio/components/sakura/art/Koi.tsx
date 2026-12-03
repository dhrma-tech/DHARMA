"use client";

import { useEffect, useRef } from "react";
import { useActive, useReducedMotion } from "./useArt";

interface Fish {
  cx: number; // path centre (0-1 of width)
  ax: number; // amplitude (0-1 of width)
  ay: number; // amplitude (px)
  wx: number;
  wy: number;
  ph: number;
  len: number;
  body: string;
  spot: string;
}

const FISH: Fish[] = [
  { cx: 0.3, ax: 0.22, ay: 16, wx: 0.00011, wy: 0.00023, ph: 0, len: 34, body: "#f4ece2", spot: "#e8642c" },
  { cx: 0.62, ax: 0.26, ay: 14, wx: 0.00009, wy: 0.00019, ph: 2.1, len: 30, body: "#e8742c", spot: "#1c1614" },
  { cx: 0.82, ax: 0.12, ay: 12, wx: 0.00014, wy: 0.00027, ph: 4.2, len: 26, body: "#f1c75b", spot: "#f4ece2" },
];

function drawFish(ctx: CanvasRenderingContext2D, f: Fish, x: number, y: number, heading: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const L = f.len;
  const wag = Math.sin(t * 0.006 + f.ph) * 0.35;
  // tail
  ctx.save();
  ctx.translate(-L * 0.5, 0);
  ctx.rotate(wag);
  ctx.fillStyle = f.body;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-L * 0.35, -L * 0.28, -L * 0.42, -L * 0.18);
  ctx.quadraticCurveTo(-L * 0.3, 0, -L * 0.42, L * 0.18);
  ctx.quadraticCurveTo(-L * 0.35, L * 0.28, 0, 0);
  ctx.fill();
  ctx.restore();
  // body
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, L * 0.5, L * 0.17, 0, 0, Math.PI * 2);
  ctx.fillStyle = f.body;
  ctx.fill();
  // patches, clipped to the body
  ctx.save();
  ctx.clip();
  ctx.fillStyle = f.spot;
  ctx.beginPath();
  ctx.ellipse(L * 0.18, -L * 0.04, L * 0.16, L * 0.12, 0.4, 0, Math.PI * 2);
  ctx.ellipse(-L * 0.12, L * 0.06, L * 0.12, L * 0.09, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // fins
  ctx.fillStyle = f.body;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.ellipse(L * 0.12, -L * 0.18, L * 0.1, L * 0.04, -0.6 + wag * 0.4, 0, Math.PI * 2);
  ctx.ellipse(L * 0.12, L * 0.18, L * 0.1, L * 0.04, 0.6 - wag * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Koi pond strip in the footer: three koi on slow looping paths, ripples where you
 * click. Animates only while visible; a single still frame under reduced motion.
 */
export default function Koi() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const active = useActive(ref);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    const resize = () => {
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ripples: { x: number; y: number; t0: number }[] = [];
    const ripple = getComputedStyle(canvas).getPropertyValue("--ripple").trim() || "rgba(255,255,255,.35)";
    const frame = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      for (const f of FISH) {
        const x = (f.cx + Math.sin(t * f.wx + f.ph) * f.ax) * W;
        const y = H / 2 + Math.sin(t * f.wy + f.ph) * f.ay;
        const dx = Math.cos(t * f.wx + f.ph) * f.ax * W * f.wx;
        const dy = Math.cos(t * f.wy + f.ph) * f.ay * f.wy;
        drawFish(ctx, f, x, y, Math.atan2(dy, dx), t);
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const age = (t - r.t0) / 1400;
        if (age > 1) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = ripple;
        ctx.globalAlpha = 1 - age;
        ctx.lineWidth = 1.2;
        for (const k of [0, 0.35]) {
          const a = Math.max(0, age - k);
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, 6 + a * 46, 3 + a * 18, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    };
    const onClick = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      ripples.push({ x: e.clientX - b.left, y: e.clientY - b.top, t0: performance.now() });
      if (reduced || !active) frame(performance.now());
    };
    canvas.addEventListener("pointerdown", onClick);
    let raf = 0;
    if (reduced || !active) frame(20000);
    else {
      const loop = (t: number) => {
        frame(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onClick);
    };
  }, [reduced, active]);

  return <canvas ref={ref} className="sk-koi" aria-hidden="true" data-sakura-art="koi" />;
}
