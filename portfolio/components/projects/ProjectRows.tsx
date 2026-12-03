import Link from "next/link";
import type { Project } from "@/lib/data";
import ProjectCover from "./ProjectCover";
import ProjectLinks from "./ProjectLinks";

/** Ink: calm list. Title, a real separator and the year (never glued), summary, meta, links. */
export default function ProjectRows({
  projects,
  headingLevel = 3,
  thumbnails = true,
  compact = false,
}: {
  projects: Project[];
  headingLevel?: 2 | 3;
  /** false = text-only rows (the landing page). */
  thumbnails?: boolean;
  /** Landing page: title, one-line summary and links only (no year, status or stack). */
  compact?: boolean;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`prows${thumbnails ? "" : " prows-plain"}`}>
      {projects.map((p, i) => (
        <li key={p.slug} className="prow" data-category={p.category}>
          {thumbnails && (
            <Link href={`/projects/${p.slug}`} className="prow-thumb" tabIndex={-1} aria-hidden="true">
              <ProjectCover project={p} sizes="160px" priority={i < 2} />
            </Link>
          )}
          <div className="prow-body">
            <H className="prow-title">
              <Link href={`/projects/${p.slug}`}>{p.title}</Link>
              {!compact && (
                <>
                  <span aria-hidden="true" className="prow-sep">
                    {" · "}
                  </span>
                  <time dateTime={String(p.year)} className="prow-year">
                    {p.year}
                  </time>
                </>
              )}
            </H>
            <p className="prow-summary">{compact ? p.summary : p.description}</p>
            {!compact && (
              <p className="prow-meta">
                <span className={`status status-${p.status.replace(/\s+/g, "-").toLowerCase()}`}>{p.status}</span>
                <span aria-hidden="true"> · </span>
                {p.stack.join(" · ")}
              </p>
            )}
            <ProjectLinks project={p} />
          </div>
        </li>
      ))}
    </ul>
  );
}
