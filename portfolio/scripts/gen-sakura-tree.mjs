// Generates the Sakura tree at build time (seeded, deterministic) into
// components/sakura/art/tree-data.ts. Run: node scripts/gen-sakura-tree.mjs
// The tree is drawn as tapered sumi-ink segments; each main bough is its own layer so the
// client can sway it with a compositor-only transform. Blossom clusters sit at the tips;
// snow caps (winter) follow the upper edge of thick segments; ~1 in 5 blossoms is a plum.
import fs from "node:fs";

function rng(seed) {
  let s = seed % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}
const r1 = (n) => Math.round(n * 10) / 10;

function grow({ seed, base, boughs, W, H, maxDepth, trunk }) {
  const rand = rng(seed);
  const layers = [];

  function joint(out, p, w) {
    const r = r1(w / 2);
    if (r < 0.6) return;
    out.ink.push(`M${r1(p[0] - r)} ${r1(p[1])}a${r} ${r} 0 1 0 ${r1(2 * r)} 0a${r} ${r} 0 1 0 ${r1(-2 * r)} 0Z`);
  }

  function seg(out, a, b, w1, w2) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    out.ink.push(
      `M${r1(a[0] + (nx * w1) / 2)} ${r1(a[1] + (ny * w1) / 2)}L${r1(b[0] + (nx * w2) / 2)} ${r1(b[1] + (ny * w2) / 2)}L${r1(b[0] - (nx * w2) / 2)} ${r1(b[1] - (ny * w2) / 2)}L${r1(a[0] - (nx * w1) / 2)} ${r1(a[1] - (ny * w1) / 2)}Z`
    );
    // Snow caps: on the upper edge of thick, not-too-steep segments.
    const steep = Math.abs(dx) < Math.abs(dy) * 0.6;
    if (w1 > 3.2 && !steep) {
      const up = ny < 0 ? 1 : -1; // pick the normal that points up (negative y)
      const ox = nx * up * w1 * 0.42;
      const oy = ny * up * w1 * 0.42;
      out.snow.push(`M${r1(a[0] + ox)} ${r1(a[1] + oy)}L${r1(b[0] + ox)} ${r1(b[1] + oy)}`);
    }
  }

  function cluster(out, p, spread) {
    // Soft wash behind the flowers gives the canopy volume (sumi-e style), shade 3.
    out.blossoms.push([Math.round(p[0] + (rand() - 0.5) * 6), Math.round(p[1] + (rand() - 0.5) * 6), Math.round(spread * (0.9 + rand() * 0.4)), 3, 0]);
    const n = 6 + Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const ang = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * spread;
      const x = p[0] + Math.cos(ang) * d;
      const y = p[1] + Math.sin(ang) * d * 0.8;
      const r = 3.4 + rand() * 5;
      const shade = rand() < 0.45 ? 0 : rand() < 0.65 ? 1 : 2;
      const plum = rand() < 0.2 ? 1 : 0;
      out.blossoms.push([Math.round(x), Math.round(y), Math.round(r), shade, plum]);
    }
  }

  function branch(out, p, angDeg, len, w, depth) {
    // Two sub-segments with a small bend reads more like a brush stroke.
    // Three sub-strokes with small cumulative bends read like a brush, not a ruler.
    const bend = (rand() - 0.5) * 16;
    let ang = angDeg;
    let cur = p;
    let cw = w;
    let mid = p;
    for (let k = 0; k < 3; k++) {
      ang += (rand() - 0.5) * 14 + bend / 3;
      const a = ((ang - 90) * Math.PI) / 180;
      const nxt = [cur[0] + Math.cos(a) * len * 0.34, cur[1] + Math.sin(a) * len * 0.34];
      const nw = cw * 0.86;
      seg(out, cur, nxt, cw, nw);
      joint(out, nxt, nw);
      if (k === 1) mid = nxt;
      cur = nxt;
      cw = nw;
    }
    const end = cur;
    const we = cw;
    if (depth >= maxDepth || we < 1.4) {
      cluster(out, end, 16 + rand() * 12);
      if (rand() < 0.25) cluster(out, mid, 10 + rand() * 8);
      return;
    }
    const kids = rand() < 0.15 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const spread = 14 + rand() * 18;
      const dir = kids === 2 ? (k === 0 ? -1 : 1) : k - 1;
      branch(out, end, ang + dir * spread + (rand() - 0.5) * 10, len * (0.7 + rand() * 0.12), we, depth + 1);
    }
    if (rand() < 0.15) cluster(out, mid, 12);
  }

  // Trunk (static layer).
  const t = { id: "trunk", origin: [base[0], base[1]], ink: [], snow: [], blossoms: [] };
  let prev = base;
  let pw = trunk.w0;
  const steps = 6;
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    const x = base[0] + Math.sin(f * 2.2) * trunk.lean + (rand() - 0.5) * 6;
    const y = base[1] - f * trunk.h;
    const w = trunk.w0 + (trunk.w1 - trunk.w0) * f;
    seg(t, prev, [x, y], pw, w);
    joint(t, [x, y], w);
    pts.push([x, y, w]);
    prev = [x, y];
    pw = w;
  }
  layers.push(t);

  // Main boughs, each a swaying layer rooted on the trunk.
  for (const b of boughs) {
    const at = pts[Math.min(pts.length - 1, b.at)];
    const out = { id: b.id, origin: [r1(at[0]), r1(at[1])], ink: [], snow: [], blossoms: [] };
    branch(out, [at[0], at[1]], b.angle, b.len, at[2] * b.w, 1);
    layers.push(out);
  }
  return { W, H, layers };
}

const tree = grow({
  seed: 20260303,
  W: 560,
  H: 640,
  base: [300, 640],
  trunk: { h: 300, w0: 40, w1: 15, lean: 22 },
  maxDepth: 4,
  boughs: [
    { id: "b1", at: 2, angle: -58, len: 104, w: 0.62 },
    { id: "b2", at: 3, angle: 42, len: 84, w: 0.6 },
    { id: "b3", at: 4, angle: -26, len: 104, w: 0.66 },
    { id: "b4", at: 5, angle: 20, len: 108, w: 0.7 },
    { id: "b5", at: 5, angle: -4, len: 96, w: 0.62 },
  ],
});

// Small corner branch for phones: one bough entering from the top-left corner.
const corner = grow({
  seed: 77,
  W: 220,
  H: 160,
  base: [-6, 26],
  trunk: { h: 0.01, w0: 9, w1: 8, lean: 0 },
  maxDepth: 3,
  boughs: [{ id: "c1", at: 0, angle: 112, len: 92, w: 0.9 }],
});

// Each layer ships as ready-made SVG markup: the browser parses it natively instead of
// React creating ~600 elements at mount (keeps the art mount out of long tasks).
const markup = (l) =>
  `<path d="${l.ink.join("")}" class="sk-ink"/>` +
  (l.snow.length ? `<path d="${l.snow.join("")}" class="sk-snow"/>` : "") +
  l.blossoms.map(([x, y, r, sh, plum]) => `<circle cx="${x}" cy="${y}" r="${r}" class="bl s${sh}${plum ? " plum" : ""}"/>`).join("");
const fmt = (t) =>
  JSON.stringify({
    W: t.W,
    H: t.H,
    layers: t.layers.map((l) => ({ id: l.id, origin: l.origin, svg: markup(l), blossoms: l.blossoms.length })),
  });

const banner = `// GENERATED by scripts/gen-sakura-tree.mjs — do not edit by hand.
// Seeded, deterministic sakura tree (original art). Layers: trunk + swaying boughs.
export interface TreeLayer {
  id: string;
  /** Sway pivot in viewBox units. */
  origin: [number, number];
  /** Inner SVG markup: ink path, winter snow path, blossom circles (.bl.s0-3[.plum]). */
  svg: string;
  /** Blossom count (for tests and budgets). */
  blossoms: number;
}
export interface TreeData {
  W: number;
  H: number;
  layers: TreeLayer[];
}
export const TREE: TreeData = ${fmt(tree)};
export const CORNER_BRANCH: TreeData = ${fmt(corner)};
`;
fs.mkdirSync("components/sakura/art", { recursive: true });
fs.writeFileSync("components/sakura/art/tree-data.ts", banner);
const count = (t) => t.layers.reduce((s, l) => s + l.blossoms.length, 0); // before formatting
console.log(`tree: ${tree.layers.length} layers, ${count(tree)} blossoms; corner: ${count(corner)} blossoms; ${(banner.length / 1024).toFixed(1)} KB`);
