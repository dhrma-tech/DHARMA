"use client";

import { useEffect, useRef, useState } from "react";
import { makeRng } from "@/lib/rng";
import { plop, startAmbient, stopAmbient } from "./pond-audio";
import { useActive, useReducedMotion } from "./useArt";

// Koi pond: koi with a flexible spine (the body undulates as they swim), tapered bodies,
// translucent fins and real koi patterns; soft shadows on the pond floor; drifting caustic
// light, lily pads with a lotus, surface sparkles; ripples you make with a click or by
// moving over the water, which the fish swim away from. Drawn on one canvas; animates only
// while visible; a single still frame under reduced motion.

type Pattern = "kohaku" | "showa" | "ogon" | "asagi";
interface Pt {
  x: number;
  y: number;
}
interface Fish {
  spine: Pt[];
  angle: number;
  speed: number;
  base: number;
  len: number;
  w: number;
  ph: number;
  pattern: Pattern;
}
interface Ripple {
  x: number;
  y: number;
  t0: number;
  big: boolean;
}

const N = 12;
const SKIN: Record<Pattern, { body: string; spots: string[]; fin: string }> = {
  kohaku: { body: "#f6efe4", spots: ["#e2472a", "#d23b22"], fin: "rgba(250,244,234,.55)" },
  showa: { body: "#1c191b", spots: ["#e2472a", "#f6efe4"], fin: "rgba(40,36,38,.5)" },
  ogon: { body: "#efb94a", spots: ["#f8d77c"], fin: "rgba(246,214,128,.55)" },
  asagi: { body: "#9fb4cc", spots: ["#e8743b", "#c7d6e6"], fin: "rgba(200,214,230,.5)" },
};

/** Body half-width along the spine: blunt head, widest just behind it, slender tail. */
const profile = (u: number) => (u < 0.25 ? 0.62 + u * 1.5 : 1 - (u - 0.25) * 1.18);

function makeFish(rand: () => number, W: number, H: number, pattern: Pattern, scale: number): Fish {
  const len = (40 + rand() * 14) * scale;
  const x = 40 + rand() * (W - 80);
  const y = 20 + rand() * (H - 40);
  const angle = rand() * Math.PI * 2;
  const spine = Array.from({ length: N }, (_, i) => ({ x: x - Math.cos(angle) * (len / N) * i, y: y - Math.sin(angle) * (len / N) * i }));
  const base = (0.32 + rand() * 0.18) * scale;
  return { spine, angle, speed: base, base, len, w: len * 0.17, ph: rand() * 6.28, pattern };
}

function outline(f: Fish, t: number) {
  const seg = f.len / N;
  const swim = t * 0.007 * (0.8 + f.speed * 1.6) + f.ph;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const mid: Pt[] = [];
  for (let i = 0; i < N; i++) {
    const a = f.spine[Math.max(0, i - 1)];
    const b = f.spine[Math.min(N - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    const u = i / (N - 1);
    // Lateral undulation grows toward the tail.
    const wave = Math.sin(swim - i * 0.55) * seg * 0.55 * u * u;
    const cx = f.spine[i].x + nx * wave;
    const cy = f.spine[i].y + ny * wave;
    const hw = f.w * profile(u);
    mid.push({ x: cx, y: cy });
    left.push({ x: cx + nx * hw, y: cy + ny * hw });
    right.push({ x: cx - nx * hw, y: cy - ny * hw });
  }
  return { left, right, mid, swim };
}

function bodyPath(ctx: CanvasRenderingContext2D, left: Pt[], right: Pt[]) {
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (let i = 1; i < left.length - 1; i++) ctx.quadraticCurveTo(left[i].x, left[i].y, (left[i].x + left[i + 1].x) / 2, (left[i].y + left[i + 1].y) / 2);
  ctx.lineTo(left[left.length - 1].x, left[left.length - 1].y);
  ctx.lineTo(right[right.length - 1].x, right[right.length - 1].y);
  for (let i = right.length - 2; i > 0; i--) ctx.quadraticCurveTo(right[i].x, right[i].y, (right[i].x + right[i - 1].x) / 2, (right[i].y + right[i - 1].y) / 2);
  ctx.lineTo(right[0].x, right[0].y);
  // Rounded head.
  ctx.quadraticCurveTo(left[0].x + (left[0].x - left[1].x) * 1.4 + (right[0].x - right[1].x) * 0.2, left[0].y + (left[0].y - left[1].y) * 1.4, left[0].x, left[0].y);
  ctx.closePath();
}

function drawFish(ctx: CanvasRenderingContext2D, f: Fish, t: number, shadowOnly: boolean) {
  const { left, right, mid, swim } = outline(f, t);
  const skin = SKIN[f.pattern];
  if (shadowOnly) {
    ctx.save();
    ctx.translate(6, 10);
    bodyPath(ctx, left, right);
    ctx.fillStyle = "rgba(4,10,20,.22)";
    ctx.fill();
    ctx.restore();
    return;
  }
  const tail = mid[N - 1];
  const pre = mid[N - 2];
  const ta = Math.atan2(tail.y - pre.y, tail.x - pre.x);
  const flick = Math.sin(swim - N * 0.55) * 0.45;
  // Tail fin: two flowing lobes.
  ctx.save();
  ctx.translate(tail.x, tail.y);
  ctx.rotate(ta + flick);
  ctx.fillStyle = skin.fin;
  const L = f.len * 0.38;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(L * 0.4, -L * 0.15, L * 0.9, -L * 0.55, L, -L * 0.42);
  ctx.quadraticCurveTo(L * 0.62, -L * 0.04, L * 0.95, L * 0.4);
  ctx.bezierCurveTo(L * 0.8, L * 0.52, L * 0.35, L * 0.16, 0, 0);
  ctx.fill();
  ctx.restore();
  // Pectoral fins.
  const p = mid[2];
  const q = mid[3];
  const pa = Math.atan2(q.y - p.y, q.x - p.x);
  const flap = Math.sin(t * 0.006 + f.ph) * 0.35;
  for (const side of [1, -1]) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(pa + side * (1.25 + flap));
    ctx.fillStyle = skin.fin;
    ctx.beginPath();
    ctx.ellipse(f.w * 1.1, 0, f.w * 1.05, f.w * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body with its pattern clipped inside.
  bodyPath(ctx, left, right);
  if (f.pattern === "ogon") {
    const g = ctx.createLinearGradient(mid[0].x, mid[0].y, tail.x, tail.y);
    g.addColorStop(0, "#f8d77c");
    g.addColorStop(0.5, "#efb94a");
    g.addColorStop(1, "#d98f2a");
    ctx.fillStyle = g;
  } else ctx.fillStyle = skin.body;
  ctx.fill();
  ctx.save();
  bodyPath(ctx, left, right);
  ctx.clip();
  const spotAt = (i: number, r: number, color: string, side = 0) => {
    const m = mid[i];
    const o = side ? left[i] : m;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse((m.x + o.x) / 2, (m.y + o.y) / 2, r * 1.25, r, Math.atan2(mid[i + 1].y - m.y, mid[i + 1].x - m.x), 0, Math.PI * 2);
    ctx.fill();
  };
  if (f.pattern === "kohaku") {
    spotAt(1, f.w * 0.9, skin.spots[0]);
    spotAt(4, f.w * 1.1, skin.spots[0], 1);
    spotAt(7, f.w * 0.8, skin.spots[1]);
  } else if (f.pattern === "showa") {
    spotAt(2, f.w * 1.0, skin.spots[0], 1);
    spotAt(5, f.w * 0.8, skin.spots[1]);
    spotAt(8, f.w * 0.6, skin.spots[0]);
  } else if (f.pattern === "asagi") {
    spotAt(3, f.w * 0.9, skin.spots[0], 1);
    spotAt(6, f.w * 0.7, skin.spots[0], 1);
    spotAt(1, f.w * 0.5, skin.spots[1]);
  } else {
    spotAt(2, f.w * 0.5, skin.spots[0]);
  }
  // Soft highlight along the back.
  ctx.strokeStyle = "rgba(255,255,255,.18)";
  ctx.lineWidth = f.w * 0.35;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(mid[1].x, mid[1].y);
  for (let i = 2; i < N - 3; i++) ctx.lineTo(mid[i].x, mid[i].y);
  ctx.stroke();
  ctx.restore();
  // Eyes.
  ctx.fillStyle = "#111";
  for (const s of [left, right]) {
    ctx.beginPath();
    ctx.arc(mid[0].x * 0.62 + s[1].x * 0.38, mid[0].y * 0.62 + s[1].y * 0.38, Math.max(1, f.w * 0.13), 0, Math.PI * 2);
    ctx.fill();
  }
}

function step(f: Fish, W: number, H: number, t: number, dt: number, ripples: Ripple[], now: number) {
  // Wander, keep away from the edges, flee fresh ripples.
  let turn = Math.sin(t * 0.0006 + f.ph) * 0.014 + Math.sin(t * 0.0017 + f.ph * 2) * 0.006;
  const head = f.spine[0];
  const margin = 34;
  const toCenter = Math.atan2(H / 2 - head.y, W / 2 - head.x);
  if (head.x < margin || head.x > W - margin || head.y < margin * 0.6 || head.y > H - margin * 0.6) {
    let diff = toCenter - f.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    turn += diff * 0.06;
  }
  let boost = 0;
  for (const r of ripples) {
    const age = (now - r.t0) / 1000;
    if (age > 0.9) continue;
    const d = Math.hypot(head.x - r.x, head.y - r.y);
    const reach = r.big ? 110 : 50;
    if (d < reach) {
      let diff = Math.atan2(head.y - r.y, head.x - r.x) - f.angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turn += diff * 0.09 * (1 - d / reach);
      boost = Math.max(boost, (r.big ? 2.4 : 0.8) * (1 - age));
    }
  }
  f.angle += turn * dt;
  const target = f.base * (1 + boost);
  f.speed += (target - f.speed) * 0.08 * dt;
  head.x += Math.cos(f.angle) * f.speed * dt;
  head.y += Math.sin(f.angle) * f.speed * dt;
  // Follow-the-leader spine.
  const seg = f.len / N;
  for (let i = 1; i < N; i++) {
    const a = f.spine[i - 1];
    const b = f.spine[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    b.x = a.x + (dx / d) * seg;
    b.y = a.y + (dy / d) * seg;
  }
}

function lilyPad(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, flower: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "rgba(4,10,20,.2)";
  ctx.beginPath();
  ctx.ellipse(4, 6, r, r * 0.72, 0, 0.25, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3f7d3a";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.ellipse(0, 0, r, r * 0.72, 0, 0.22, Math.PI * 2 - 0.02);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(170,220,150,.35)";
  ctx.lineWidth = 1;
  for (let k = 0; k < 6; k++) {
    const a = 0.5 + k * 0.95;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.65);
    ctx.stroke();
  }
  if (flower) {
    for (let k = 0; k < 8; k++) {
      ctx.save();
      ctx.rotate((k / 8) * Math.PI * 2);
      ctx.fillStyle = k % 2 ? "#f6b7cf" : "#ee8fb5";
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.32, r * 0.16, r * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = "#f6d36b";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const SOUND_KEY = "pond-sound";

export default function Koi() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const active = useActive(ref);
  // Remembered sound choice (client-only chunk, so reading storage here is safe). Browsers
  // still hold audio until the visitor's first click or key press.
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) === "on";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!sound || !active) {
      stopAmbient();
      return;
    }
    const onVis = () => (document.visibilityState === "visible" ? startAmbient() : stopAmbient());
    startAmbient();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      stopAmbient();
    };
  }, [sound, active]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = canvas.clientWidth;
    let H = canvas.clientHeight;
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

    const rand = makeRng(1717);
    const scale = W < 640 ? 0.8 : 1;
    const patterns: Pattern[] = W < 640 ? ["kohaku", "ogon", "showa"] : ["kohaku", "ogon", "showa", "asagi"];
    const fish = patterns.map((p) => makeFish(rand, W, H, p, scale));
    const pads = [
      { x: 0.08, y: 0.3, r: 22, flower: true, ph: 0.3 },
      { x: 0.14, y: 0.72, r: 15, flower: false, ph: 1.4 },
      { x: 0.88, y: 0.35, r: 19, flower: false, ph: 2.2 },
      { x: 0.94, y: 0.75, r: 13, flower: true, ph: 3.1 },
    ];
    const caustics = Array.from({ length: 7 }, () => ({ x: rand(), y: rand(), r: 60 + rand() * 80, ph: rand() * 6.28, sp: 0.00008 + rand() * 0.0001 }));
    const sparkles = Array.from({ length: 22 }, () => ({ x: rand(), y: rand(), ph: rand() * 6.28 }));
    const ripples: Ripple[] = [];
    const rippleColor = getComputedStyle(canvas).getPropertyValue("--ripple").trim() || "rgba(226,238,255,.45)";

    const frame = (t: number, dt: number) => {
      ctx.clearRect(0, 0, W, H);
      // Caustic light on the pond floor.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const c of caustics) {
        const cx = (c.x + Math.sin(t * c.sp * 6 + c.ph) * 0.06) * W;
        const cy = (c.y + Math.cos(t * c.sp * 5 + c.ph) * 0.12) * H;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, c.r);
        g.addColorStop(0, "rgba(160,210,255,.07)");
        g.addColorStop(1, "rgba(160,210,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(cx - c.r, cy - c.r, c.r * 2, c.r * 2);
      }
      ctx.restore();
      if (dt > 0) for (const f of fish) step(f, W, H, t, dt, ripples, performance.now());
      for (const f of fish) drawFish(ctx, f, t, true);
      for (const f of fish) drawFish(ctx, f, t, false);
      for (const p of pads) lilyPad(ctx, p.x * W, p.y * H, p.r * scale, Math.sin(t * 0.0006 + p.ph) * 0.08, p.flower);
      // Surface sparkles.
      for (const s of sparkles) {
        const a = Math.max(0, Math.sin(t * 0.002 + s.ph));
        if (a < 0.6) continue;
        ctx.fillStyle = `rgba(255,255,255,${((a - 0.6) * 1.2).toFixed(2)})`;
        ctx.fillRect(s.x * W, s.y * H, 2, 1);
      }
      // Ripples: concentric, perspective-flattened rings.
      const now = performance.now();
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        const age = (now - r.t0) / (r.big ? 1800 : 1100);
        if (age > 1) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = rippleColor;
        for (const k of r.big ? [0, 0.22, 0.44] : [0, 0.3]) {
          const a = Math.max(0, age - k);
          if (a <= 0) continue;
          ctx.globalAlpha = (1 - age) * (1 - k);
          ctx.lineWidth = r.big ? 1.6 : 1;
          ctx.beginPath();
          ctx.ellipse(r.x, r.y, 4 + a * (r.big ? 70 : 26), 2 + a * (r.big ? 26 : 10), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    };

    const local = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e);
      ripples.push({ ...p, t0: performance.now(), big: true });
      plop();
      if (reduced || !active) frame(performance.now(), 0);
    };
    let lastTrail = 0;
    const onMove = (e: PointerEvent) => {
      if (reduced || e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - lastTrail < 220) return;
      lastTrail = now;
      ripples.push({ ...local(e), t0: now, big: false });
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);

    let raf = 0;
    let ambientDrop: ReturnType<typeof setTimeout> | undefined;
    if (reduced || !active) frame(20000, 0);
    else {
      let last = performance.now();
      const loop = (t: number) => {
        const dt = Math.min(48, t - last) / 16.7;
        last = t;
        frame(t, dt);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      // The odd drop from above keeps the surface alive.
      const drip = () => {
        ripples.push({ x: (0.2 + Math.random() * 0.6) * W, y: (0.2 + Math.random() * 0.6) * H, t0: performance.now(), big: false });
        ambientDrop = setTimeout(drip, 3500 + Math.random() * 4000);
      };
      ambientDrop = setTimeout(drip, 2500);
    }
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(ambientDrop);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [reduced, active]);

  const toggle = () => {
    const next = !sound;
    setSound(next);
    if (next) plop(0.6);
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      /* storage blocked */
    }
  };

  return (
    <>
      <canvas ref={ref} className="sk-koi" aria-hidden="true" data-sakura-art="koi" />
      <button type="button" className="sk-pond-sound" aria-pressed={sound} title={sound ? "Turn pond sound off" : "Turn pond sound on"} onClick={toggle} data-sakura-art="pond-sound">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4z" />
          {sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m22 9-6 6M16 9l6 6" />}
        </svg>
        <span>Pond sound</span>
      </button>
    </>
  );
}
