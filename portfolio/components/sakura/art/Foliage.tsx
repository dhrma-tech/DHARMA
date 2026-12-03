// Header framing: original maple and bamboo leaves with two blossoms, tucked into the
// header corners. Idle sway + a rustle when the header is hovered (CSS, compositor-only).

/** A seven-lobed maple leaf, generated (not traced). */
function maplePath(cx: number, cy: number, r: number) {
  // Tips on a 220° fan over the top (even points), notches between them (odd points).
  const n = 15;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((200 - (i * 220) / (n - 1)) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r * (i === (n - 1) / 2 || i === (n - 1) / 2 - 1 ? 1 : 0.84) : r * 0.46;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy - Math.sin(a) * rr).toFixed(1)}`);
  }
  return `M${cx} ${cy + r * 0.15}L${pts.join("L")}Z`;
}

function Bamboo({ x, y, rot, len = 46 }: { x: number; y: number; rot: number; len?: number }) {
  return <path d={`M0 0 Q${len * 0.45} ${-len * 0.13} ${len} 0 Q${len * 0.45} ${len * 0.13} 0 0Z`} transform={`translate(${x} ${y}) rotate(${rot})`} className="sk-leaf-bamboo" />;
}

function Blossom({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="sk-fl">
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx={0} cy={-r * 0.62} rx={r * 0.48} ry={r * 0.62} transform={`rotate(${a})`} className="sk-fl-petal" />
      ))}
      <circle r={r * 0.26} className="sk-fl-heart" />
    </g>
  );
}

export default function Foliage({ side }: { side: "left" | "right" }) {
  return (
    <div className={`sk-foliage sk-foliage-${side}`} data-sakura-art="foliage">
      <svg viewBox="0 0 150 80" aria-hidden="true">
        <Bamboo x={-4} y={8} rot={18} len={64} />
        <Bamboo x={-2} y={14} rot={34} len={54} />
        <Bamboo x={0} y={4} rot={4} len={50} />
        <path d={maplePath(70, 30, 15)} className="sk-leaf-maple" transform="rotate(-18 70 30)" />
        <path d={maplePath(44, 46, 10)} className="sk-leaf-maple alt" transform="rotate(22 44 46)" />
        <Blossom x={98} y={20} r={8} />
        <Blossom x={24} y={50} r={6} />
      </svg>
    </div>
  );
}
