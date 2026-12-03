import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile, Project } from "@/lib/data";

export interface BuildingItem {
  name: string;
  note: string;
  /** Case study link, or null when no project page exists for the slug. */
  href: string | null;
}

/** profile.nowBuilding, each entry linked to its case study when one exists. */
export function resolveBuilding(nowBuilding: Profile["nowBuilding"], projects: Project[]): BuildingItem[] {
  const slugs = new Set(projects.map((p) => p.slug));
  return nowBuilding.map((b) => ({ name: b.name, note: b.note, href: slugs.has(b.slug) ? `/projects/${b.slug}` : null }));
}

/** "Now building: ONE · Crabwalk · Rocky". `detailed` adds each project's one-line note (Sakura tile). */
export default function NowBuilding({ items, icon, detailed = false }: { items: BuildingItem[]; icon?: ReactNode; detailed?: boolean }) {
  return (
    <div className={`now-building ${detailed ? "now-building-detailed" : ""}`}>
      {icon}
      <div className="now-building-text">
        <p className="now-building-label" id="now-building-label">
          Now building
        </p>
        <ul className="now-building-list" aria-labelledby="now-building-label">
          {items.map((b) => (
            <li key={b.name}>
              {b.href ? (
                <Link href={b.href} className="now-building-name">
                  {b.name}
                  <span aria-hidden="true"> →</span>
                </Link>
              ) : (
                <span className="now-building-name">{b.name}</span>
              )}
              {detailed && <span className="now-building-note">{b.note}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
