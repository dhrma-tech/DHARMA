// Original illustrated thumbnails for projects without a real screenshot.
// Each cover is drawn here as SVG (shapes only, no text, no traced art) and rendered to
// public/projects/<slug>/cover.webp at 1280×800 with sharp.
//   node scripts/draw-covers.mjs [slug …]
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const W = 1280;
const H = 800;

function rng(seed) {
  let s = seed % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

const wrap = (defs, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
  `<defs>${defs}<filter id="sh" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity=".35"/></filter>` +
  `<filter id="soft"><feGaussianBlur stdDeviation="40"/></filter></defs>${body}</svg>`;

const bg = (id, a, b) => [
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`,
  `<rect width="${W}" height="${H}" fill="url(#${id})"/>`,
];

/** Faint dot grid for texture. */
function dots(color, op = 0.12, step = 32) {
  let s = "";
  for (let y = step; y < H; y += step) for (let x = step; x < W; x += step) s += `<circle cx="${x}" cy="${y}" r="1.4"/>`;
  return `<g fill="${color}" opacity="${op}">${s}</g>`;
}

const glow = (cx, cy, r, color, op = 0.5) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" opacity="${op}" filter="url(#soft)"/>`;
const bars = (x, y, widths, h, gap, color, op = 1, rx = h / 2) =>
  widths.map((w, i) => `<rect x="${x}" y="${y + i * (h + gap)}" width="${w}" height="${h}" rx="${rx}" fill="${color}" opacity="${op}"/>`).join("");
const check = (cx, cy, r, fill, stroke = "#fff") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><path d="M${cx - r * 0.42} ${cy + r * 0.02} L${cx - r * 0.1} ${cy + r * 0.34} L${cx + r * 0.46} ${cy - r * 0.3}" fill="none" stroke="${stroke}" stroke-width="${r * 0.22}" stroke-linecap="round" stroke-linejoin="round"/>`;
const cross = (cx, cy, r, fill) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/><path d="M${cx - r * 0.3} ${cy - r * 0.3} L${cx + r * 0.3} ${cy + r * 0.3} M${cx + r * 0.3} ${cy - r * 0.3} L${cx - r * 0.3} ${cy + r * 0.3}" stroke="#fff" stroke-width="${r * 0.2}" stroke-linecap="round"/>`;
const windowFrame = (x, y, w, h, fill, bar) =>
  `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${fill}"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="44" rx="18" fill="${bar}"/><rect x="${x}" y="${y + 26}" width="${w}" height="18" fill="${bar}"/>` +
  `<circle cx="${x + 26}" cy="${y + 22}" r="7" fill="#ff6b5f"/><circle cx="${x + 50}" cy="${y + 22}" r="7" fill="#ffbd2e"/><circle cx="${x + 74}" cy="${y + 22}" r="7" fill="#29c940"/></g>`;
const lock = (x, y, s, body, shackle) =>
  `<path d="M${x + s * 0.22} ${y + s * 0.45} V${y + s * 0.3} a${s * 0.28} ${s * 0.28} 0 0 1 ${s * 0.56} 0 V${y + s * 0.45}" fill="none" stroke="${shackle}" stroke-width="${s * 0.1}"/>` +
  `<rect x="${x}" y="${y + s * 0.42} " width="${s}" height="${s * 0.62}" rx="${s * 0.12}" fill="${body}"/><circle cx="${x + s / 2}" cy="${y + s * 0.7}" r="${s * 0.08}" fill="${shackle}"/>`;

// ---------------------------------------------------------------------------
const COVERS = {
  /** Local-first AI work memory: a laptop answering with cited sources, memories orbiting, a lock (local) and an approval check. */
  rocky: () => {
    const [d, b] = bg("g", "#17153a", "#2b1f4f");
    const memory = (x, y, color, icon) =>
      `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="170" height="110" rx="18" fill="#2a2a55"/><rect x="${x}" y="${y}" width="170" height="110" rx="18" fill="none" stroke="${color}" stroke-opacity=".5" stroke-width="2"/>${icon}</g>`;
    const cal = (x, y) => `<rect x="${x + 22}" y="${y + 24}" width="46" height="46" rx="8" fill="#ffb224"/><rect x="${x + 22}" y="${y + 24}" width="46" height="13" rx="6" fill="#d98a00"/>${bars(x + 84, y + 30, [62, 48, 56], 9, 10, "#c9c6ff", 0.7)}`;
    const mic = (x, y) => `<rect x="${x + 36}" y="${y + 22}" width="20" height="38" rx="10" fill="#7ee0c3"/><path d="M${x + 28} ${y + 48} a18 18 0 0 0 36 0" fill="none" stroke="#7ee0c3" stroke-width="5"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${x + 84 + i * 12}" y="${y + 55 - [14, 26, 18, 34, 20, 10][i] / 2}" width="6" height="${[14, 26, 18, 34, 20, 10][i]}" rx="3" fill="#7ee0c3" opacity=".8"/>`).join("")}`;
    const msg = (x, y) => `<path d="M${x + 22} ${y + 26} h70 a10 10 0 0 1 10 10 v26 a10 10 0 0 1 -10 10 h-46 l-16 14 v-14 h-8 a10 10 0 0 1 -10 -10 v-26 a10 10 0 0 1 10 -10z" fill="#8ab4ff"/>${bars(x + 112, y + 34, [36, 26], 8, 10, "#c9c6ff", 0.7)}`;
    const doc = (x, y) => `<path d="M${x + 26} ${y + 18} h42 l18 18 v58 h-60z" fill="#f2f0ff"/><path d="M${x + 68} ${y + 18} v18 h18" fill="#c9c6ff"/>${bars(x + 34, y + 48, [40, 34, 44], 6, 8, "#6a63c9")}${bars(x + 102, y + 32, [44, 30, 38], 8, 10, "#c9c6ff", 0.7)}`;
    const body =
      b + dots("#ffffff", 0.08) + glow(640, 400, 260, "#6b5cff", 0.45) +
      // links from memories to the screen
      `<g stroke="#9b93ff" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round" opacity=".7" fill="none"><path d="M300 210 C420 230 470 260 520 290"/><path d="M300 560 C410 540 470 500 520 470"/><path d="M980 210 C860 230 810 260 760 290"/><path d="M980 560 C870 540 810 500 760 470"/></g>` +
      // laptop
      `<g filter="url(#sh)"><rect x="440" y="200" width="400" height="270" rx="20" fill="#0f0e26"/><rect x="456" y="216" width="368" height="238" rx="10" fill="#1d1b46"/>` +
      `<path d="M400 482 h480 l-30 34 h-420z" fill="#3a376e"/><rect x="590" y="482" width="100" height="8" rx="4" fill="#24224f"/></g>` +
      // answer with citation chips
      bars(486, 244, [250, 290, 210, 260], 12, 14, "#c9c6ff", 0.75) +
      `<rect x="486" y="352" width="60" height="26" rx="13" fill="#ffb224"/><rect x="556" y="352" width="60" height="26" rx="13" fill="#7ee0c3"/><rect x="626" y="352" width="60" height="26" rx="13" fill="#8ab4ff"/>` +
      bars(486, 398, [180, 140], 10, 12, "#c9c6ff", 0.45) +
      check(790, 418, 26, "#22b07d") +
      memory(130, 155, "#ffb224", cal(130, 155)) + memory(130, 505, "#7ee0c3", mic(130, 505)) +
      memory(980, 155, "#8ab4ff", msg(980, 155)) + memory(980, 505, "#f2f0ff", doc(980, 505)) +
      `<g filter="url(#sh)"><circle cx="640" cy="640" r="58" fill="#2a2a55"/>${lock(612, 600, 56, "#ffb224", "#ffe3a3")}</g>`;
    return wrap(d, body);
  },

  /** Multi-agent startup OS: eight department agents around the founder, each through an approval gate. */
  steve: () => {
    const [d, b] = bg("g", "#0c1c22", "#13343e");
    const cx = 640;
    const cy = 410;
    const colors = ["#ffb224", "#ff7a6b", "#4cc3ff", "#b69cff", "#7ee0c3", "#f2c14e", "#8ab4ff", "#ff9ecb"];
    const glyph = (i, x, y) => {
      const c = "#0c1c22";
      switch (i) {
        case 0: return `<path d="M${x - 14} ${y - 10} l-10 10 l10 10 M${x + 14} ${y - 10} l10 10 l-10 10" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; // engineering
        case 1: return `<path d="M${x - 16} ${y - 6} h8 l16 -10 v32 l-16 -10 h-8z" fill="${c}"/>`; // marketing
        case 2: return `<path d="M${x - 16} ${y + 12} l10 -12 l8 6 l14 -18" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; // sales
        case 3: return `<circle cx="${x}" cy="${y}" r="15" fill="none" stroke="${c}" stroke-width="5"/><circle cx="${x - 5}" cy="${y - 4}" r="3.5" fill="${c}"/><circle cx="${x + 5}" cy="${y - 5}" r="3.5" fill="${c}"/>`; // design
        case 4: return `<path d="M${x - 15} ${y + 4} v-4 a15 15 0 0 1 30 0 v4" fill="none" stroke="${c}" stroke-width="5"/><rect x="${x - 19}" y="${y + 2}" width="9" height="13" rx="3" fill="${c}"/><rect x="${x + 10}" y="${y + 2}" width="9" height="13" rx="3" fill="${c}"/>`; // support
        case 5: return `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${c}" stroke-width="6" stroke-dasharray="5 4"/><circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`; // ops
        case 6: return `<rect x="${x - 16}" y="${y + 2}" width="8" height="12" fill="${c}"/><rect x="${x - 4}" y="${y - 8}" width="8" height="22" fill="${c}"/><rect x="${x + 8}" y="${y - 16}" width="8" height="30" fill="${c}"/>`; // finance
        default: return `<path d="M${x} ${y - 16} v30 M${x - 16} ${y - 8} h32 M${x - 16} ${y - 8} l-6 14 h12z M${x + 16} ${y - 8} l-6 14 h12z" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>`; // legal
      }
    };
    let ring = "";
    let spokes = "";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * 300;
      const y = cy + Math.sin(a) * 270;
      const mx = cx + Math.cos(a) * 160;
      const my = cy + Math.sin(a) * 145;
      spokes += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${colors[i]}" stroke-opacity=".45" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`;
      spokes += `<rect x="${mx - 11}" y="${my - 11}" width="22" height="22" rx="4" transform="rotate(45 ${mx} ${my})" fill="#13343e" stroke="${colors[i]}" stroke-width="3"/>`;
      ring += `<g filter="url(#sh)"><circle cx="${x}" cy="${y}" r="50" fill="${colors[i]}"/></g>${glyph(i, x, y)}`;
    }
    const body =
      b + dots("#ffffff", 0.07) + glow(cx, cy, 230, "#2bb3a3", 0.4) +
      `<ellipse cx="${cx}" cy="${cy}" rx="300" ry="270" fill="none" stroke="#7ee0c3" stroke-opacity=".25" stroke-width="2" stroke-dasharray="6 12"/>` +
      spokes + ring +
      `<g filter="url(#sh)"><circle cx="${cx}" cy="${cy}" r="92" fill="#f4f1e8"/></g>` +
      `<circle cx="${cx}" cy="${cy - 22}" r="26" fill="#13343e"/><path d="M${cx - 46} ${cy + 46} a46 40 0 0 1 92 0z" fill="#13343e"/>` +
      check(cx + 66, cy + 62, 26, "#22b07d");
    return wrap(d, body);
  },

  /** CLI workflow orchestration: a terminal running slash commands feeding a gated pipeline; ship stays locked until checks pass. */
  dstack: () => {
    const [d, b] = bg("g", "#07130e", "#0f2a1e");
    const term =
      windowFrame(120, 110, 560, 360, "#0b1712", "#13261c") +
      `<path d="M156 196 l16 12 l-16 12" fill="none" stroke="#3ddc84" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M190 222 l14 -30" stroke="#3ddc84" stroke-width="5" stroke-linecap="round"/>` +
      bars(214, 196, [150], 22, 0, "#3ddc84", 0.9, 6) +
      bars(156, 246, [380, 300, 340], 12, 16, "#9ae6b4", 0.35) +
      `<path d="M156 356 l16 12 l-16 12" fill="none" stroke="#3ddc84" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M190 382 l14 -30" stroke="#3ddc84" stroke-width="5" stroke-linecap="round"/>` +
      bars(214, 356, [110], 22, 0, "#ffb224", 0.9, 6) +
      `<rect x="340" y="356" width="14" height="24" fill="#3ddc84"/>`;
    const stages = ["#3ddc84", "#3ddc84", "#3ddc84", "#ffb224", "#5b6b62"];
    let pipe = "";
    for (let i = 0; i < 5; i++) {
      const x = 130 + i * 214;
      const y = 560;
      pipe += `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="170" height="120" rx="18" fill="#123022" stroke="${stages[i]}" stroke-width="3"/></g>`;
      pipe += bars(x + 24, y + 30, [90, 120, 70], 10, 12, "#cfe9db", 0.5);
      if (i < 3) pipe += check(x + 150, y + 22, 18, "#22b07d");
      if (i === 3) pipe += `<circle cx="${x + 150}" cy="${y + 22}" r="18" fill="#ffb224"/><circle cx="${x + 150}" cy="${y + 22}" r="6" fill="#123022"/>`;
      if (i === 4) pipe += lock(x + 138, y + 4, 28, "#5b6b62", "#9fb3a8");
      if (i < 4) pipe += `<path d="M${x + 178} ${y + 60} h28 m-10 -10 l10 10 l-10 10" fill="none" stroke="#3ddc84" stroke-opacity=".7" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    const body =
      b + dots("#3ddc84", 0.08) + glow(420, 280, 220, "#3ddc84", 0.25) + glow(1000, 300, 200, "#ffb224", 0.18) + term +
      // command palette of slash skills on the right
      `<g filter="url(#sh)"><rect x="740" y="140" width="420" height="300" rx="18" fill="#10251b"/></g>` +
      [0, 1, 2, 3, 4].map((i) => `<rect x="770" y="${172 + i * 50}" width="36" height="30" rx="8" fill="${["#3ddc84", "#4cc3ff", "#b69cff", "#ffb224", "#ff7a6b"][i]}" opacity=".9"/><path d="M782 ${195 + i * 50} l10 -18" stroke="#10251b" stroke-width="4" stroke-linecap="round"/>${bars(822, 178 + i * 50, [[220, 170, 250, 190, 140][i]], 16, 0, "#cfe9db", 0.35)}`).join("") +
      pipe;
    return wrap(d, body);
  },

  /** AI test-suite generator: code on the left, generated tests (pass/fail) on the right, sparring between them. */
  "vexor-ai": () => {
    const [d, b] = bg("g", "#1a0d22", "#33123a");
    const code =
      windowFrame(110, 130, 500, 520, "#140b1c", "#22132c") +
      [
        [24, ["#ff7ab6", "#c9b8ff"], [70, 160]],
        [48, ["#7ee0c3", "#c9b8ff", "#ffb224"], [60, 120, 70]],
        [48, ["#c9b8ff", "#ff7ab6"], [180, 90]],
        [72, ["#ffb224", "#c9b8ff"], [90, 150]],
        [72, ["#7ee0c3", "#c9b8ff"], [70, 200]],
        [48, ["#c9b8ff"], [130]],
        [24, ["#ff7ab6"], [30]],
        [24, ["#ff7ab6", "#c9b8ff"], [70, 140]],
        [48, ["#7ee0c3", "#c9b8ff"], [110, 160]],
        [48, ["#c9b8ff"], [90]],
        [24, ["#ff7ab6"], [30]],
      ]
        .map(([indent, cols, widths], row) => {
          let x = 150 + indent;
          return cols
            .map((c, k) => {
              const r = `<rect x="${x}" y="${200 + row * 38}" width="${widths[k]}" height="14" rx="7" fill="${c}" opacity=".85"/>`;
              x += widths[k] + 14;
              return r;
            })
            .join("");
        })
        .join("") +
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<rect x="130" y="${203 + i * 38}" width="8" height="8" rx="2" fill="#5b4a66"/>`).join("");
    const tests =
      `<g filter="url(#sh)"><rect x="770" y="150" width="400" height="480" rx="22" fill="#24132e"/></g>` +
      [true, true, false, true, true, false, true].map((ok, i) => `${ok ? check(818, 205 + i * 64, 18, "#22b07d") : cross(818, 205 + i * 64, 18, "#e5484d")}${bars(852, 198 + i * 64, [[210, 170, 240, 150, 200, 230, 180][i]], 14, 0, "#e8dcf5", 0.55)}`).join("");
    const body =
      b + dots("#ffffff", 0.07) + glow(400, 380, 240, "#ff4fa0", 0.25) + glow(960, 380, 220, "#7c5cff", 0.3) + code + tests +
      // sparring bolt between code and tests
      `<g filter="url(#sh)"><circle cx="690" cy="390" r="62" fill="#ff4fa0"/></g><path d="M700 340 l-34 56 h26 l-12 46 l38 -62 h-26z" fill="#fff6c2"/>`;
    return wrap(d, body);
  },

  /** AI career roadmaps: a winding road from school to career with milestone pins and a guiding compass. */
  "career-copilot": () => {
    const [d, b] = bg("g", "#0d2340", "#174a5c");
    const road = "M80 740 C300 700 360 560 520 560 C700 560 700 400 880 380 C1040 362 1060 220 1200 150";
    const pin = (x, y, color, icon) => `<g filter="url(#sh)"><path d="M${x} ${y + 64} C${x - 40} ${y + 20} ${x - 40} ${y - 30} ${x} ${y - 30} C${x + 40} ${y - 30} ${x + 40} ${y + 20} ${x} ${y + 64}z" fill="${color}"/></g><circle cx="${x}" cy="${y + 2}" r="20" fill="#fff"/>${icon}`;
    const book = (x, y) => `<path d="M${x - 12} ${y - 8} h10 a4 4 0 0 1 4 4 v16 a4 4 0 0 0 -4 -4 h-10z M${x + 12} ${y - 8} h-10 a4 4 0 0 0 -4 4 v16 a4 4 0 0 1 4 -4 h10z" fill="#3a7bd5"/>`;
    const code = (x, y) => `<path d="M${x - 6} ${y - 8} l-8 8 l8 8 M${x + 6} ${y - 8} l8 8 l-8 8" fill="none" stroke="#1aa38a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    const brief = (x, y) => `<rect x="${x - 13}" y="${y - 6}" width="26" height="18" rx="4" fill="#e08a1e"/><path d="M${x - 6} ${y - 6} v-4 h12 v4" fill="none" stroke="#e08a1e" stroke-width="3"/>`;
    const cap = (x, y) => `<path d="M${x} ${y - 12} l18 8 l-18 8 l-18 -8z" fill="#7b4dd8"/><path d="M${x - 10} ${y} v6 a10 4 0 0 0 20 0 v-6" fill="#7b4dd8"/>`;
    const body =
      b + dots("#ffffff", 0.07) + glow(980, 200, 240, "#ffd36b", 0.35) +
      // hills
      `<path d="M0 640 C220 560 380 640 600 600 C820 560 980 640 1280 580 V800 H0z" fill="#0f3a4a" opacity=".8"/>` +
      `<path d="M0 720 C260 660 460 740 700 700 C940 660 1100 730 1280 690 V800 H0z" fill="#0b2e3c"/>` +
      `<path d="${road}" fill="none" stroke="#0a2230" stroke-width="58" stroke-linecap="round"/>` +
      `<path d="${road}" fill="none" stroke="#f2e6c9" stroke-width="5" stroke-dasharray="22 20" stroke-linecap="round"/>` +
      pin(300, 610, "#3a7bd5", book(300, 612)) + pin(560, 470, "#1aa38a", code(560, 472)) + pin(860, 300, "#e08a1e", brief(860, 302)) + pin(1150, 70, "#7b4dd8", cap(1150, 74)) +
      // compass (the copilot)
      `<g filter="url(#sh)"><circle cx="190" cy="200" r="96" fill="#f4efe2"/></g><circle cx="190" cy="200" r="76" fill="none" stroke="#174a5c" stroke-width="4" stroke-dasharray="4 8"/>` +
      `<path d="M190 128 l16 72 l-16 72 l-16 -72z" fill="#e5484d"/><path d="M190 200 l16 0 l-16 72 l-16 -72z" fill="#174a5c"/><circle cx="190" cy="200" r="8" fill="#f4efe2"/>`;
    return wrap(d, body);
  },

  /** Startup cell website: a browser with a launch hero, idea bulb and event cards. */
  "innovation-and-startup-cell": () => {
    const [d, b] = bg("g", "#24140c", "#4a2412");
    const x = 170;
    const y = 90;
    const w = 940;
    const h = 620;
    const body =
      b + dots("#ffffff", 0.07) + glow(640, 330, 260, "#ff8a3d", 0.35) +
      windowFrame(x, y, w, h, "#fff7ef", "#f1dccb") +
      `<rect x="${x + 360}" y="${y + 12}" width="320" height="20" rx="10" fill="#e8cbb4"/>` +
      // nav
      `<rect x="${x + 40}" y="${y + 74}" width="34" height="34" rx="9" fill="#ff6a2b"/>` + bars(x + 600, y + 84, [70], 12, 0, "#c79a7a") + bars(x + 690, y + 84, [70], 12, 0, "#c79a7a") + `<rect x="${x + 790}" y="${y + 74}" width="110" height="34" rx="17" fill="#ff6a2b"/>` +
      // hero text
      bars(x + 60, y + 170, [380, 300], 30, 18, "#2a1610", 1, 10) + bars(x + 60, y + 290, [340, 280], 12, 14, "#a07a62", 0.8) +
      `<rect x="${x + 60}" y="${y + 350}" width="170" height="48" rx="24" fill="#ff6a2b"/>` +
      // rocket + bulb illustration
      `<circle cx="${x + 700}" cy="${y + 260}" r="150" fill="#ffe2cc"/>` +
      `<g transform="rotate(35 ${x + 700} ${y + 260})"><path d="M${x + 700} ${y + 120} c40 40 46 120 30 190 h-60 c-16 -70 -10 -150 30 -190z" fill="#fff"/><path d="M${x + 700} ${y + 120} c40 40 46 120 30 190 h-60 c-16 -70 -10 -150 30 -190z" fill="none" stroke="#2a1610" stroke-width="6"/>` +
      `<circle cx="${x + 700}" cy="${y + 200}" r="20" fill="#4cc3ff" stroke="#2a1610" stroke-width="6"/><path d="M${x + 670} ${y + 270} l-30 40 h30z M${x + 730} ${y + 270} l30 40 h-30z" fill="#ff6a2b" stroke="#2a1610" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="M${x + 684} ${y + 312} q16 60 32 0" fill="#ffb224"/></g>` +
      `<circle cx="${x + 560}" cy="${y + 150}" r="30" fill="#ffd54a"/><rect x="${x + 548}" y="${y + 176}" width="24" height="18" rx="4" fill="#c79a7a"/>` +
      // cards
      [0, 1, 2].map((i) => `<rect x="${x + 60 + i * 285}" y="${y + 450}" width="250" height="140" rx="16" fill="#fde8d8"/><rect x="${x + 80 + i * 285}" y="${y + 470}" width="44" height="44" rx="10" fill="${["#ff6a2b", "#4cc3ff", "#22b07d"][i]}"/>${bars(x + 80 + i * 285, y + 530, [170, 120], 10, 10, "#a07a62", 0.7)}`).join("");
    return wrap(d, body);
  },

  /** QR attendance in under 10 seconds: a phone with a rotating QR, a scan beam, a timer ring and a checked roll. */
  scanroll: () => {
    const [d, b] = bg("g", "#0b1838", "#13306a");
    const rand = rng(4242);
    const qx = 455;
    const qy = 235;
    const cell = 13;
    const n = 21;
    let qr = "";
    const finder = (fx, fy) => `<rect x="${fx}" y="${fy}" width="${cell * 7}" height="${cell * 7}" fill="#0b1838"/><rect x="${fx + cell}" y="${fy + cell}" width="${cell * 5}" height="${cell * 5}" fill="#fff"/><rect x="${fx + cell * 2}" y="${fy + cell * 2}" width="${cell * 3}" height="${cell * 3}" fill="#0b1838"/>`;
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++) {
        const inFinder = (r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8);
        if (!inFinder && rand() > 0.52) qr += `<rect x="${qx + c * cell}" y="${qy + r * cell}" width="${cell}" height="${cell}" fill="#0b1838"/>`;
      }
    qr += finder(qx, qy) + finder(qx + cell * (n - 7), qy) + finder(qx, qy + cell * (n - 7));
    const size = cell * n;
    const body =
      b + dots("#ffffff", 0.07) + glow(530, 380, 230, "#4cc3ff", 0.35) +
      // phone
      `<g filter="url(#sh)"><rect x="380" y="90" width="425" height="640" rx="56" fill="#0a1226"/><rect x="398" y="108" width="389" height="604" rx="42" fill="#e9f1ff"/></g><rect x="545" y="122" width="96" height="22" rx="11" fill="#0a1226"/>` +
      `<rect x="${qx - 22}" y="${qy - 22}" width="${size + 44}" height="${size + 44}" rx="22" fill="#fff"/>` + qr +
      // scan beam + corners
      `<rect x="${qx - 30}" y="${qy + size * 0.55}" width="${size + 60}" height="6" rx="3" fill="#22d3ee"/><rect x="${qx - 30}" y="${qy + size * 0.55 - 40}" width="${size + 60}" height="40" fill="#22d3ee" opacity=".16"/>` +
      bars(450, 600, [280, 200], 14, 16, "#7c8fb8", 0.7) +
      // timer ring (10 s)
      `<g filter="url(#sh)"><circle cx="1000" cy="230" r="92" fill="#0f2350"/></g><circle cx="1000" cy="230" r="70" fill="none" stroke="#21407f" stroke-width="14"/>` +
      `<circle cx="1000" cy="230" r="70" fill="none" stroke="#22d3ee" stroke-width="14" stroke-linecap="round" stroke-dasharray="330 440" transform="rotate(-90 1000 230)"/>` +
      `<path d="M1000 186 v44 l26 18" fill="none" stroke="#e9f1ff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` +
      // attendance roll
      `<g filter="url(#sh)"><rect x="880" y="380" width="300" height="320" rx="24" fill="#0f2350"/></g>` +
      [0, 1, 2, 3].map((i) => `<circle cx="924" cy="${430 + i * 72}" r="20" fill="#2c4f96"/>${bars(956, 422 + i * 72, [[120, 150, 100, 130][i]], 14, 0, "#9fb4dd", 0.7)}${i < 3 ? check(1140, 430 + i * 72, 18, "#22b07d") : `<circle cx="1140" cy="${430 + i * 72}" r="18" fill="none" stroke="#9fb4dd" stroke-width="4" stroke-dasharray="6 6"/>`}`).join("") +
      // shield (anti-proxy)
      `<g filter="url(#sh)"><path d="M200 230 l90 -34 l90 34 v80 c0 70 -50 110 -90 130 c-40 -20 -90 -60 -90 -130z" fill="#1f3f7e"/></g>${check(290, 310, 34, "#22b07d")}`;
    return wrap(d, body);
  },

  /** Team Gladiator ATV: a knobby-tyred ATV on a dirt trail at dusk, dust behind, a checkered flag ahead. */
  "gladiator-racing": () => {
    const [d, b] = bg("g", "#2a0f12", "#5a1f1a");
    const wheel = (x, y) => {
      let knobs = "";
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        knobs += `<rect x="${x + Math.cos(a) * 66 - 7}" y="${y + Math.sin(a) * 66 - 7}" width="14" height="14" rx="3" fill="#141012" transform="rotate(${(a * 180) / Math.PI} ${x + Math.cos(a) * 66} ${y + Math.sin(a) * 66})"/>`;
      }
      return `${knobs}<circle cx="${x}" cy="${y}" r="64" fill="#1c1517"/><circle cx="${x}" cy="${y}" r="30" fill="#8a8f98"/><circle cx="${x}" cy="${y}" r="12" fill="#3a3d44"/>`;
    };
    const body =
      b + glow(980, 230, 220, "#ff8a3d", 0.45) +
      `<circle cx="980" cy="250" r="90" fill="#ffb35c" opacity=".9"/>` +
      `<path d="M0 520 L180 380 L320 470 L470 330 L640 470 L800 360 L980 480 L1140 380 L1280 450 V800 H0z" fill="#3b1416"/>` +
      `<path d="M0 640 C240 590 460 660 700 620 C940 580 1100 640 1280 610 V800 H0z" fill="#6b2a1d"/>` +
      // dust
      `<g fill="#c98a62" opacity=".45">${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${180 + i * 52}" cy="${560 - (i % 2) * 20}" r="${44 - i * 5}"/>`).join("")}</g>` +
      // ATV
      `<g filter="url(#sh)">` +
      wheel(470, 590) + wheel(860, 590) +
      `<path d="M430 470 h460 l40 70 h-560z" fill="#e0482f"/>` + // body
      `<path d="M520 470 l40 -60 h170 l40 60z" fill="#b8321f"/>` + // tank
      `<rect x="560" y="390" width="190" height="34" rx="17" fill="#1c1517"/>` + // seat
      `<path d="M780 420 l70 -70 M830 350 h60" stroke="#1c1517" stroke-width="14" stroke-linecap="round"/>` + // handlebar
      `<rect x="420" y="520" width="520" height="22" rx="8" fill="#8a2216"/>` +
      `<path d="M870 470 h70 l18 30 h-74z" fill="#f2c14e"/>` + // headlight cowl
      `</g>` +
      // checkered flag
      `<rect x="1110" y="300" width="8" height="300" fill="#e8e2d8"/>` +
      [0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => ((r + c) % 2 ? "" : `<rect x="${1118 + c * 24}" y="${300 + r * 24}" width="24" height="24" fill="#1c1517"/>`)).join("")).join("") +
      `<rect x="1118" y="300" width="120" height="96" fill="none" stroke="#e8e2d8" stroke-width="3"/>`;
    return wrap(d, body);
  },

  /** Konkan travel platform: a coast map with beach, fort, temple, pins on a planned route, tides and a crab. */
  crabwalk: () => {
    const [d, b] = bg("g", "#0d4f6b", "#1b7a8f");
    const pin = (x, y, color) => `<g filter="url(#sh)"><path d="M${x} ${y + 46} C${x - 28} ${y + 14} ${x - 28} ${y - 22} ${x} ${y - 22} C${x + 28} ${y - 22} ${x + 28} ${y + 14} ${x} ${y + 46}z" fill="${color}"/></g><circle cx="${x}" cy="${y}" r="10" fill="#fff"/>`;
    const waves = [0, 1, 2, 3, 4, 5].map((i) => `<path d="M${40 + (i % 2) * 60} ${150 + i * 100} q30 -16 60 0 t60 0 t60 0" fill="none" stroke="#bfe9f2" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>`).join("");
    const body =
      b + waves +
      // land and beach
      `<path d="M520 0 C470 160 560 260 500 380 C440 500 520 620 470 800 H1280 V0z" fill="#f1d9a7"/>` +
      `<path d="M600 0 C550 160 640 260 580 380 C520 500 600 620 560 800 H1280 V0z" fill="#7fae5b"/>` +
      `<path d="M760 0 C720 200 820 330 760 470 C710 600 780 700 740 800 H1280 V0z" fill="#5e8f44"/>` +
      // fort on the headland
      `<g filter="url(#sh)"><rect x="640" y="120" width="190" height="110" fill="#b98a5a"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${640 + i * 34}" y="104" width="20" height="20" fill="#b98a5a"/>`).join("")}<rect x="716" y="178" width="38" height="52" rx="19" fill="#5b3b22"/></g>` +
      // temple
      `<g filter="url(#sh)"><path d="M1000 330 l60 -90 l60 90z" fill="#e0562e"/><rect x="1010" y="330" width="100" height="70" fill="#f4e3c3"/><rect x="1046" y="356" width="28" height="44" fill="#a8321f"/><path d="M1060 240 v-26" stroke="#e0562e" stroke-width="6"/></g>` +
      // palms + umbrella on the beach
      `<path d="M580 560 l-10 -90" stroke="#6b4a2a" stroke-width="10" stroke-linecap="round"/><path d="M570 470 c-40 -10 -60 10 -70 30 M570 470 c30 -30 60 -20 80 0 M570 470 c-10 -40 10 -60 30 -60" fill="none" stroke="#3f7a2e" stroke-width="12" stroke-linecap="round"/>` +
      `<path d="M500 690 a60 40 0 0 1 120 0z" fill="#ff6a5c"/><path d="M560 690 v60" stroke="#6b4a2a" stroke-width="6"/>` +
      // planned route
      `<path d="M540 720 C700 640 640 520 760 470 C880 420 900 330 1060 300 C1150 284 1180 200 1150 140" fill="none" stroke="#1c3d4a" stroke-width="6" stroke-dasharray="4 14" stroke-linecap="round"/>` +
      pin(540, 690, "#e5484d") + pin(1060, 270, "#ffb224") + pin(735, 90, "#4c63d2") +
      // tide gauge
      `<g filter="url(#sh)"><rect x="90" y="80" width="230" height="130" rx="20" fill="#f4fbfd"/></g><path d="M112 160 q24 -34 48 0 t48 0 t48 0 t48 0" fill="none" stroke="#1b7a8f" stroke-width="6" stroke-linecap="round"/><circle cx="208" cy="160" r="9" fill="#e5484d"/>` +
      // the crab
      `<g transform="translate(330 560)"><ellipse cx="0" cy="0" rx="58" ry="40" fill="#e5484d"/>` +
      `<circle cx="-20" cy="-48" r="11" fill="#fff"/><circle cx="20" cy="-48" r="11" fill="#fff"/><circle cx="-18" cy="-48" r="5" fill="#1c1517"/><circle cx="22" cy="-48" r="5" fill="#1c1517"/><path d="M-20 -37 v-6 M20 -37 v-6" stroke="#e5484d" stroke-width="5"/>` +
      `<path d="M-50 -20 c-40 -20 -50 -60 -20 -70 c-10 20 0 34 14 40 M50 -20 c40 -20 50 -60 20 -70 c10 20 0 34 -14 40" fill="#e5484d" stroke="#c23a3f" stroke-width="4"/>` +
      `<path d="M-44 14 l-30 22 M-36 26 l-24 26 M44 14 l30 22 M36 26 l24 26" stroke="#c23a3f" stroke-width="7" stroke-linecap="round"/>` +
      `<path d="M-14 6 q14 12 28 0" fill="none" stroke="#7a1f22" stroke-width="5" stroke-linecap="round"/></g>` +
      // compass rose
      `<g filter="url(#sh)"><circle cx="1150" cy="660" r="70" fill="#f4fbfd"/></g><path d="M1150 600 l14 60 l-14 60 l-14 -60z" fill="#1b7a8f"/><path d="M1090 660 l60 -14 l60 14 l-60 14z" fill="#9cc7d2"/><circle cx="1150" cy="660" r="8" fill="#e5484d"/>`;
    return wrap(d, body);
  },
};

const wanted = process.argv.slice(2);
for (const [slug, draw] of Object.entries(COVERS)) {
  if (wanted.length && !wanted.includes(slug)) continue;
  const dir = path.join("public", "projects", slug);
  fs.mkdirSync(dir, { recursive: true });
  await sharp(Buffer.from(draw())).webp({ quality: 88 }).toFile(path.join(dir, "cover.webp"));
  console.log("drew", slug);
}
