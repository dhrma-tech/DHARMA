import Link from "next/link";
import type { Project } from "@/lib/data";
import { categoryLabel } from "@/lib/data/schemas";
import ProjectCover from "./ProjectCover";
import ProjectLinks from "./ProjectLinks";

/**
 * Sakura: a grid of identical cards (same width, same height, same layout): thumbnail,
 * status/year/category, title, a two-line summary, three stack items and named links.
 */
export default function ProjectBento({
  projects,
  headingLevel = 3,
  thumbnails = true,
  compact = false,
}: {
  projects: Project[];
  headingLevel?: 2 | 3;
  /** false = text-only cards (the landing page). */
  thumbnails?: boolean;
  /** Landing page: title, one-line summary and links only (no tags, no stack). */
  compact?: boolean;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`bento${thumbnails ? "" : " bento-plain"}`}>
      {projects.map((p, i) => (
        <li key={p.slug} className="pcard" data-category={p.category}>
          {thumbnails && <ProjectCover project={p} sizes="(min-width: 1024px) 460px, (min-width: 640px) 50vw, 100vw" priority={i === 0} />}
          <div className="pcard-body">
            {!compact && (
              <p className="pcard-chips">
                <span className={`chip status status-${p.status.replace(/\s+/g, "-").toLowerCase()}`}>{p.status}</span>
                <span className="chip">
                  <time dateTime={String(p.year)}>{p.year}</time>
                </span>
                <span className="chip">{categoryLabel(p.category)}</span>
              </p>
            )}
            <H className="pcard-title">
              <Link href={`/projects/${p.slug}`} className="stretched">
                {p.title}
              </Link>
            </H>
            <p className="pcard-summary">{p.summary}</p>
            {!compact && (
              <ul className="pcard-stack" aria-label="Stack">
                {p.stack.slice(0, 3).map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
            <ProjectLinks project={p} className="pcard-links" />
          </div>
        </li>
      ))}
    </ul>
  );
}
