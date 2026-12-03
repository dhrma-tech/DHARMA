import type { CSSProperties } from "react";
import type { TreeData } from "./tree-data";

/**
 * The generated sakura tree (scripts/gen-sakura-tree.mjs). Every bough is its own HTML
 * layer stacked over the trunk, so its sway is a compositor-only CSS transform around the
 * point where it leaves the trunk: no SVG layout per frame. Colours are season variables.
 */
export default function Tree({ data, className, label }: { data: TreeData; className?: string; label?: string }) {
  const { W, H } = data;
  return (
    <div className={`sk-tree ${className ?? ""}`} style={{ aspectRatio: `${W} / ${H}` }} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {data.layers.map((l, i) => (
        <div
          key={l.id}
          className={`sk-tree-layer ${l.id === "trunk" ? "is-trunk" : "is-bough"}`}
          style={
            {
              transformOrigin: `${(l.origin[0] / W) * 100}% ${(l.origin[1] / H) * 100}%`,
              "--sway-dur": `${6 + ((i * 1.7) % 4)}s`,
              "--sway-delay": `${-i * 1.3}s`,
              "--sway-deg": `${i % 2 ? 1.1 : -1.3}deg`,
            } as CSSProperties
          }
        >
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet">
            <path d={l.ink} className="sk-ink" />
            {l.snow && <path d={l.snow} className="sk-snow" />}
            {l.blossoms.map(([x, y, r, s, p], k) => (
              <circle key={k} cx={x} cy={y} r={r} className={`bl s${s}${p ? " plum" : ""}`} />
            ))}
          </svg>
        </div>
      ))}
    </div>
  );
}
