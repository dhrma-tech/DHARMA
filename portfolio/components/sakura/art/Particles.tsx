"use client";

import { useEffect, useRef } from "react";
import { makeRng } from "@/lib/rng";
import type { Season } from "@/lib/season";
import { useActive, useDark, useReducedMotion, useSeason } from "./useArt";

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  rot: number;
  vr: number;
  ph: number;
  c: number;
}

/** Season palettes (read from CSS so theme/season tokens stay the single source). */
function palette(el: Element): string[] {
  const cs = getComputedStyle(el);
  return [1, 2, 3].map((i) => cs.getPropertyValue(`--pt-${i}`).trim() || "#f7a8c4");
}

function draw(ctx: CanvasRenderingContext2D, p: P, season: Season, dark: boolean, col: string, t: number) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.fillStyle = col;
  if (season === "spring") {
    // Petal: a soft teardrop with a notch.
    const s = p.s;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
    ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
    ctx.fill();
  } else if (season === "autumn") {
    // Momiji: five-point leaf.
    const s = p.s * 1.1;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? s : s * 0.42;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (season === "summer" && dark) {
    // Firefly: a soft pulsing glow.
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0012 + p.ph));
    ctx.globalAlpha = a;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, p.s * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (season === "summer") {
    // Daylight summer: a drifting green leaf.
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.s * 0.45, p.s, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Snow.
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, p.s * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * One canvas over the hero: ≤ 40 particles on desktop, ≤ 15 on phones, varied size,
 * rotation and drift, with a wind gust every 15–25 s. Runs only while on screen and the
 * tab is visible; nothing at all under reduced motion.
 */
export default function Particles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const season = useSeason();
  const dark = useDark();
  const reduced = useReducedMotion();
  const active = useActive(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduced || !active) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rand = makeRng(Date.now() % 100000);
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
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const cols = palette(canvas);
    const n = W < 640 ? 15 : 40;
    const fireflies = season === "summer" && dark;
    const spawn = (anywhere: boolean): P => ({
      x: rand() * W,
      y: anywhere ? rand() * H : -10 - rand() * 40,
      vx: (rand() - 0.5) * 0.25,
      vy: fireflies ? (rand() - 0.5) * 0.18 : 0.25 + rand() * 0.45,
      s: 3.5 + rand() * 4.5,
      rot: rand() * Math.PI * 2,
      vr: (rand() - 0.5) * 0.03,
      ph: rand() * Math.PI * 2,
      c: Math.floor(rand() * cols.length),
    });
    const ps = Array.from({ length: n }, () => spawn(true));

    let wind = 0;
    let target = 0;
    let nextGust = performance.now() + 15000 + rand() * 10000;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(48, t - last) / 16.7;
      last = t;
      if (t > nextGust) {
        target = 1 + rand() * 0.8;
        nextGust = t + 15000 + rand() * 10000;
        setTimeout(() => (target = 0), 2600);
      }
      wind += (target - wind) * 0.02 * dt;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        const sway = Math.sin(t * 0.0011 + p.ph) * 0.35;
        p.x += (p.vx + sway + wind * (fireflies ? 0.3 : 1.4)) * dt;
        p.y += (p.vy + (fireflies ? Math.cos(t * 0.0009 + p.ph) * 0.15 : 0)) * dt;
        p.rot += (p.vr + wind * 0.01) * dt;
        if (p.y > H + 12 || p.x > W + 20 || p.x < -20 || (fireflies && (p.y < -12 || p.y > H + 12))) ps[i] = spawn(fireflies);
        draw(ctx, p, season, dark, cols[p.c], t);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctx.clearRect(0, 0, W, H);
    };
  }, [season, dark, reduced, active]);

  if (reduced) return null;
  return <canvas ref={canvasRef} className="sk-particles" aria-hidden="true" data-sakura-art="particles" />;
}
