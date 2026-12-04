import { getProfile, getProjects } from "@/lib/data";
import { PAGES, getNavItems } from "@/lib/nav";
import type { PaletteItem } from "@/components/palette/types";

/** Everything the ⌘K palette can do, built on the server from the data layer. */
export async function buildPaletteItems({ hasWriting }: { hasWriting: boolean }): Promise<PaletteItem[]> {
  const [profile, allProjects] = await Promise.all([getProfile(), getProjects()]);
  const pages: PaletteItem[] = getNavItems({ hasWriting }).map((p) => ({
    id: `page:${p.href}`,
    group: "Pages",
    label: p.label,
    keywords: p.href === PAGES.work.href ? "experience career education certifications" : undefined,
    action: { type: "nav", href: p.href },
  }));
  const projects: PaletteItem[] = allProjects.map((p) => ({
    id: `project:${p.slug}`,
    group: "Projects",
    label: p.title,
    hint: p.summary,
    keywords: `${p.summary} ${p.stack.join(" ")} ${p.category}`,
    action: { type: "nav", href: `/projects/${p.slug}` },
  }));
  const actions: PaletteItem[] = [
    { id: "action:copy-email", group: "Actions", label: "Copy email", hint: profile.email, keywords: "contact mail", action: { type: "copy", text: profile.email, toast: "Email copied" } },
    { id: "action:resume", group: "Actions", label: "Open resume", hint: "PDF", keywords: "cv", action: { type: "external", href: profile.resumeUrl } },
    { id: "action:theme", group: "Actions", label: "Switch theme", hint: "d", keywords: "dark light", action: { type: "theme" } },
    { id: "action:mode", group: "Actions", label: "Switch mode", hint: "m", keywords: "ink sakura display", action: { type: "mode" } },
  ];
  // Sakura seasons (the scene follows the month by default).
  const seasons: PaletteItem[] = (["auto", "spring", "summer", "autumn", "winter"] as const).map((v) => ({
    id: `season:${v}`,
    group: "Sakura",
    label: `Season: ${v}`,
    hint: v === "auto" ? "follows the month" : { spring: "sakura", summer: "fireflies", autumn: "momiji", winter: "snow + plum" }[v],
    keywords: "season sakura theme scene",
    onlyMode: "sakura",
    action: { type: "season", value: v },
  }));
  const elsewhere: PaletteItem[] = [
    { id: "ext:github", group: "Elsewhere", label: "GitHub", hint: "dhrma-tech", action: { type: "external", href: profile.socials.github } },
    { id: "ext:linkedin", group: "Elsewhere", label: "LinkedIn", action: { type: "external", href: profile.socials.linkedin } },
    { id: "ext:x", group: "Elsewhere", label: "X", hint: "dhrma_x", keywords: "twitter", action: { type: "external", href: profile.socials.x } },
  ];
  return [...pages, ...projects, ...actions, ...seasons, ...elsewhere];
}
