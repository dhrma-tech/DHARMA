import Link from "next/link";
import type { Experience } from "@/lib/data";

/**
 * Numbered index rows: Ink shows a calm list, Sakura adds the index number, the
 * marching underline and the arrow circle. Each row links to its entry on /work.
 */
export default function ExperienceIndex({ entries }: { entries: Experience[] }) {
  return (
    <ol className="index-table">
      {entries.map((e, i) => {
        const role = e.roles[0];
        return (
          <li key={e.org}>
            <Link href={`/work#${slugify(e.org)}`} className={`index-row ${role.dates.includes("Present") ? "is-current" : ""}`}>
              <span className="idx" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="ttl">
                <span className="ttl-role">{role.title}</span>
                <span className="ttl-org">{e.org}</span>
              </span>
              <span className="when">{role.dates}</span>
              <span className="go" aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
