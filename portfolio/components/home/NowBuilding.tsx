import Link from "next/link";
import type { ReactNode } from "react";
import type { Project } from "@/lib/data";

/** "Now building: X". Links to the case study when a project title matches. */
export default function NowBuilding({ name, project, icon }: { name: string; project: Project | null; icon?: ReactNode }) {
  const content = (
    <>
      {icon}
      <span className="now-building-text">
        <span className="now-building-label">Now building</span>
        <span className="now-building-name">
          {name}
          {project && <span aria-hidden="true"> →</span>}
        </span>
      </span>
    </>
  );
  if (!project) return <div className="now-building">{content}</div>;
  return (
    <Link href={`/projects/${project.slug}`} className="now-building">
      {content}
    </Link>
  );
}
