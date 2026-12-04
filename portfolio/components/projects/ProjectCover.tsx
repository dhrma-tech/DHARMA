import Image from "next/image";
import type { Project } from "@/lib/data";
import { categoryLabel } from "@/lib/data/schemas";
import { makeRng } from "@/lib/rng";

/**
 * Real screenshot when the project has one (live sites, captured with Playwright),
 * otherwise an original SVG title card. Both are 16:10, so the grid never shifts.
 */
export default function ProjectCover({ project, sizes, priority }: { project: Project; sizes: string; priority?: boolean }) {
  if (project.cover) {
    return (
      <span className="cover">
        <Image
          src={project.cover}
          alt={project.coverAlt ?? `Screenshot of ${project.title}`}
          fill
          sizes={sizes}
          priority={priority}
          className="cover-img"
        />
      </span>
    );
  }
  return <TitleCard project={project} />;
}

/** Decorative card: title, year and a sakura strip seeded by the slug. */
function TitleCard({ project }: { project: Project }) {
  const rnd = makeRng(Array.from(project.slug).reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 233280, 7));
  const cells = Array.from({ length: 24 }, (_, i) => ({ x: 24 + i * 12, h: 4 + Math.round(rnd() * 5) * 4, on: rnd() > 0.55 }));
  return (
    <span className="cover cover-card" aria-hidden="true">
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMinYMid slice" className="cover-svg">
        <rect width="320" height="200" className="cc-bg" />
        <rect x="16" y="16" width="288" height="168" className="cc-frame" />
        {cells.map((c, i) => (
          <rect key={i} x={c.x} y={152 - c.h} width={8} height={c.h} className={c.on ? "cc-on" : "cc-off"} shapeRendering="crispEdges" />
        ))}
        <text x="28" y="64" className="cc-title" fontSize={project.title.length > 16 ? 20 : project.title.length > 10 ? 26 : 32}>
          {project.title}
        </text>
        <text x="28" y="88" className="cc-meta">
          {project.year} · {categoryLabel(project.category)}
        </text>
      </svg>
    </span>
  );
}
