// "Workbench at night": original pixel scene for the Pixel-mode banner (drawn for this
// portfolio, not derived from any other site's art). 800×240 space on an 8px grid; the
// frame shows y 28–228. Colours are theme tokens, so it recolours with light/dark.
// Loops use .anim-* classes and only run while the banner has data-anim="on".
import { Frame, R, Stars, V, type S } from "./primitives";

const INK = V("scene-ink");
const DIM = V("scene-dim");
const WOOD = V("scene-wood");
const GLOW = V("scene-glow");
const SKY = V("scene-sky");
const ACCENT = "var(--c-accent)";

function Pegboard() {
  const holes = [];
  for (let y = 64; y < 132; y += 12) for (let x = 48; x < 132; x += 12) holes.push(<R key={`${x}-${y}`} x={x} y={y} w={2} h={2} f={INK} o={0.18} />);
  return (
    <g>
      <R x={40} y={56} w={96} h={80} f={DIM} o={0.55} />
      {holes}
      {/* wrench */}
      <R x={60} y={68} w={4} h={40} f={INK} o={0.55} />
      <R x={56} y={64} w={12} h={6} f={INK} o={0.55} />
      <R x={60} y={64} w={4} h={3} f={SKY} />
      {/* screwdriver with accent handle */}
      <R x={88} y={68} w={6} h={16} f={ACCENT} />
      <R x={90} y={84} w={2} h={24} f={INK} o={0.6} />
      {/* pliers */}
      <R x={108} y={68} w={4} h={28} f={INK} o={0.5} />
      <R x={116} y={68} w={4} h={28} f={INK} o={0.5} />
      <R x={110} y={92} w={8} h={8} f={INK} o={0.5} />
    </g>
  );
}

function Gear({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="anim-tick" style={{ "--dur": "16s", "--origin": `${cx}px ${cy}px` } as S}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={cx - 3} y={cy - 22} width={6} height={8} fill={DIM} transform={`rotate(${i * 45} ${cx} ${cy})`} />
      ))}
      <circle cx={cx} cy={cy} r={16} fill={DIM} />
      <circle cx={cx} cy={cy} r={5} fill={SKY} />
      <R x={cx - 1} y={cy - 12} w={2} h={4} f={INK} o={0.3} />
    </g>
  );
}

function Laptop() {
  const rows = [
    { x: 154, w: 44, c: ACCENT },
    { x: 162, w: 60, c: INK },
    { x: 162, w: 36, c: INK },
    { x: 170, w: 52, c: INK },
    { x: 162, w: 28, c: ACCENT },
    { x: 154, w: 20, c: INK },
  ];
  return (
    <g>
      <R x={144} y={88} w={112} h={68} f={INK} o={0.22} />
      <R x={148} y={92} w={104} h={60} f={SKY} />
      {rows.map((r, i) => (
        <R
          key={i}
          x={r.x}
          y={100 + i * 8}
          w={r.w}
          h={3}
          f={r.c}
          o={r.c === INK ? 0.55 : 0.9}
          cls="anim-type"
          s={{ "--dur": "4.8s", animationDelay: `${i * 0.35}s` }}
        />
      ))}
      <R x={180} y={140} w={4} h={6} f={ACCENT} cls="anim-blink" />
      <R x={132} y={156} w={136} h={6} f={INK} o={0.35} />
      <R x={188} y={156} w={24} h={2} f={INK} o={0.2} />
    </g>
  );
}

function RobotArm() {
  return (
    <g>
      {/* base */}
      <R x={316} y={152} w={56} h={12} f={DIM} />
      <R x={336} y={128} w={16} h={24} f={INK} o={0.5} />
      <circle cx={344} cy={124} r={7} fill={ACCENT} />
      {/* upper arm, stepped up and to the right */}
      {Array.from({ length: 6 }, (_, i) => (
        <R key={`u${i}`} x={344 + i * 8} y={116 - i * 6} w={10} h={10} f={INK} o={0.5} />
      ))}
      <circle cx={396} cy={84} r={6} fill={DIM} />
      {/* forearm, stepped down */}
      {Array.from({ length: 4 }, (_, i) => (
        <R key={`f${i}`} x={398 + i * 6} y={88 + i * 7} w={8} h={10} f={INK} o={0.5} />
      ))}
      {/* gripper + chip: dips toward the board and back */}
      <g className="anim-float" style={{ "--dur": "2.6s", "--float": "8px" } as S}>
        <R x={416} y={116} w={4} h={14} f={INK} o={0.6} />
        <R x={428} y={116} w={4} h={14} f={INK} o={0.6} />
        <R x={416} y={114} w={16} h={4} f={INK} o={0.6} />
        <R x={418} y={128} w={12} h={6} f={INK} o={0.85} />
        <R x={422} y={130} w={2} h={2} f={ACCENT} cls="anim-blink" s={{ "--dur": "1.6s" }} />
      </g>
      {/* circuit board on the bench */}
      <R x={396} y={156} w={60} h={8} f={DIM} />
      <R x={400} y={158} w={20} h={2} f={ACCENT} o={0.8} />
      <R x={428} y={158} w={4} h={4} f={INK} o={0.5} />
      <R x={440} y={158} w={12} h={2} f={ACCENT} o={0.8} />
    </g>
  );
}

function Oscilloscope() {
  // A sine trace across the screen, drawn as a dashed line that keeps moving.
  const pts = Array.from({ length: 31 }, (_, i) => {
    const x = 490 + i * 2;
    const y = 130 + Math.round(Math.sin((i / 30) * Math.PI * 3) * 12);
    return `${x},${y}`;
  }).join(" ");
  return (
    <g>
      <R x={480} y={104} w={96} h={60} f={DIM} />
      <R x={488} y={112} w={64} h={40} f={SKY} />
      <R x={488} y={131} w={64} h={1} f={INK} o={0.15} />
      <R x={519} y={112} w={1} h={40} f={INK} o={0.15} />
      <polyline points={pts} fill="none" stroke={V("particle")} strokeWidth={2} strokeDasharray="6 2" className="anim-dash" style={{ "--dur": "0.9s" } as S} />
      <R x={560} y={116} w={8} h={8} f={INK} o={0.4} />
      <R x={560} y={132} w={8} h={8} f={ACCENT} />
      <R x={556} y={148} w={12} h={4} f={INK} o={0.3} />
    </g>
  );
}

function SolderingIron() {
  return (
    <g>
      <R x={600} y={148} w={44} h={16} f={DIM} />
      <R x={606} y={152} w={10} h={6} f={ACCENT} />
      <R x={624} y={152} w={14} h={6} f={INK} o={0.35} />
      {/* stand + iron */}
      <R x={640} y={124} w={4} h={24} f={INK} o={0.5} />
      <R x={644} y={124} w={20} h={6} f={INK} o={0.6} />
      <R x={664} y={126} w={8} h={2} f={GLOW} />
      {[0, 1, 2].map((i) => (
        <R key={i} x={668 + i * 3} y={116 - i * 4} w={2} h={6} f={GLOW} cls="anim-steam" s={{ "--dur": "2.8s", animationDelay: `${i * 0.7}s` }} />
      ))}
    </g>
  );
}

function ShelfAtv() {
  return (
    <g>
      <R x={640} y={92} w={136} h={4} f={WOOD} />
      <R x={648} y={96} w={4} h={10} f={WOOD} o={0.8} />
      <R x={764} y={96} w={4} h={10} f={WOOD} o={0.8} />
      {/* model ATV (Team Gladiator nod) */}
      <R x={668} y={68} w={64} h={12} f={ACCENT} />
      <R x={688} y={60} w={20} h={8} f={INK} o={0.55} />
      <R x={724} y={56} w={4} h={14} f={INK} o={0.7} />
      <R x={720} y={56} w={12} h={3} f={INK} o={0.7} />
      {[664, 716].map((x) => (
        <g key={x}>
          <R x={x} y={76} w={16} h={16} f={INK} o={0.75} />
          <R x={x + 6} y={82} w={4} h={4} f={SKY} />
        </g>
      ))}
    </g>
  );
}

export default function WorkbenchScene() {
  return (
    <Frame label="Pixel illustration of a workbench at night: a laptop typing code, a robot arm placing a chip on a circuit board, an oscilloscope trace, a turning gear, a soldering iron with steam and a model ATV on a shelf.">
      <Stars n={30} maxY={96} seed={5} />
      <Pegboard />
      <Gear cx={184} cy={68} />
      <ShelfAtv />
      {/* floor */}
      <R x={-2400} y={204} w={5600} h={300} f={DIM} o={0.35} />
      <R x={-2400} y={204} w={5600} h={2} f={INK} o={0.25} />
      {/* bench */}
      <R x={96} y={164} w={616} h={8} f={WOOD} />
      <R x={96} y={164} w={616} h={2} f={INK} o={0.15} />
      <R x={112} y={172} w={8} h={32} f={WOOD} o={0.85} />
      <R x={688} y={172} w={8} h={32} f={WOOD} o={0.85} />
      <Laptop />
      <RobotArm />
      <Oscilloscope />
      <SolderingIron />
    </Frame>
  );
}
