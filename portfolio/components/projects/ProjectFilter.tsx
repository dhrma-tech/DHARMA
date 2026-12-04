"use client";

import { useState, type ReactNode } from "react";
import type { ProjectCategory } from "@/lib/data";

/** Hardware, Tool and Other projects only show under All. */
type Filter = "All" | Extract<ProjectCategory, "AI" | "Web">;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "All", label: "All" },
  { value: "AI", label: "AI & Workflows" },
  { value: "Web", label: "Web" },
];

/**
 * Filter buttons over server-rendered cards. Filtering is a data attribute + CSS, so
 * the cards stay server components. The list always ends with a count line.
 */
export default function ProjectFilter({ counts, children }: { counts: Record<Filter, number>; children: ReactNode }) {
  const [filter, setFilter] = useState<Filter>("All");
  const shown = counts[filter];
  return (
    <div className="pfilter" data-filter={filter}>
      <div role="group" aria-label="Filter projects by category" className="pfilter-bar">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)} className="pfilter-btn">
            {f.label}
            <span className="pfilter-count">{counts[f.value]}</span>
          </button>
        ))}
      </div>
      {children}
      <p className="list-end" aria-live="polite">
        {shown} {shown === 1 ? "project" : "projects"}
        {filter !== "All" && ` in ${FILTERS.find((f) => f.value === filter)!.label}`} · that&apos;s all
      </p>
    </div>
  );
}
