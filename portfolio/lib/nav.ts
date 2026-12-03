export interface NavItem {
  label: string;
  href: string;
}

/** One name per page, used in the nav, palette, footer, titles and sitemap. */
export const PAGES = {
  home: { label: "Home", href: "/" },
  projects: { label: "Projects", href: "/projects" },
  work: { label: "Work", href: "/work" },
  writing: { label: "Writing", href: "/writing" },
  about: { label: "About", href: "/about" },
  now: { label: "Now", href: "/now" },
} as const satisfies Record<string, NavItem>;

/** Writing stays hidden until the first post exists (the page itself always resolves). */
export function getNavItems({ hasWriting }: { hasWriting: boolean }): NavItem[] {
  const { home, projects, work, writing, about, now } = PAGES;
  return [home, projects, work, ...(hasWriting ? [writing] : []), about, now];
}

/** Active when the path is the item or below it ("/" only matches itself). */
export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
