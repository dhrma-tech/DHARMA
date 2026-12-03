import Link from "next/link";
import type { Project } from "@/lib/data";
import ProjectCover from "./ProjectCover";
import ProjectLinks from "./ProjectLinks";

/** Sakura: bento cards with dashed frames; the first card is the big one. */
export default function ProjectBento({
  projects,
  headingLevel = 3,
  home = false,
}: {
  projects: Project[];
  headingLevel?: 2 | 3;
  /** Home layout: with six cards, lead + two wide cards, then a row of three. */
  home?: boolean;
}) {
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`bento${home ? " bento-home" : ""}`}>
      {projects.map((p, i) => (
        <li key={p.slug} className={`pcard ${i === 0 ? "pcard-lead" : ""}`} data-category={p.category}>
          <ProjectCover project={p} sizes={i === 0 ? "(min-width: 1280px) 700px, 100vw" : "(min-width: 1280px) 340px, 100vw"} priority={i === 0} />
          <div className="pcard-body">
            <p className="pcard-chips">
              <span className={`chip status status-${p.status.replace(/\s+/g, "-").toLowerCase()}`}>{p.status}</span>
              <span className="chip">
                <time dateTime={String(p.year)}>{p.year}</time>
              </span>
              <span className="chip">{p.category === "AI" ? "AI & Workflows" : "Web"}</span>
            </p>
            <H className="pcard-title">
              <Link href={`/projects/${p.slug}`} className="stretched">
                {p.title}
              </Link>
            </H>
            <p className="pcard-summary">{i === 0 ? p.description : p.summary}</p>
            <ul className="pcard-stack" aria-label="Stack">
              {p.stack.slice(0, i === 0 ? 6 : 3).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <ProjectLinks project={p} className="pcard-links" />
          </div>
        </li>
      ))}
    </ul>
  );
}
