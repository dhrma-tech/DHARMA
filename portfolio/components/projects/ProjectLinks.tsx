import type { Project } from "@/lib/data";

/** Named external links ("Live: copy-dogg.vercel.app", "Code: dhrma-tech/CopyDogg"). */
export default function ProjectLinks({ project, className }: { project: Project; className?: string }) {
  if (project.links.length === 0) {
    return project.private ? <p className={`plinks plinks-note ${className ?? ""}`}>Private repository</p> : null;
  }
  return (
    <ul className={`plinks ${className ?? ""}`} aria-label={`${project.title} links`}>
      {project.links.map((l) => (
        <li key={l.href}>
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="plink">
            {l.label}
            <span className="sr-only"> (opens in new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
