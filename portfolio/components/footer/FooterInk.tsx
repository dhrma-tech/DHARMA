import Link from "next/link";
import { getProfile } from "@/lib/data";
import type { NavItem } from "@/lib/nav";

const YEAR = new Date().getFullYear();

/**
 * Ink: one calm line. The date is the Now page's live date; `updated` is null when Now
 * is the static fallback, and then no date is shown at all.
 */
export default async function FooterInk({ updated }: { updated: string | null; items: NavItem[] }) {
  const p = await getProfile();
  const links = [
    { label: "GitHub", href: p.socials.github },
    { label: "LinkedIn", href: p.socials.linkedin },
    { label: "X", href: p.socials.x },
    { label: "Resume", href: p.resumeUrl },
  ];
  return (
    <footer className="footer-ink">
      <div className="footer-ink-inner">
        <p>
          © {YEAR} {p.name}
          {updated && (
            <>
              {" "}
              <span aria-hidden="true">·</span>{" "}
              <Link href="/now" className="footer-link">
                Now updated <time dateTime={updated}>{updated}</time>
              </Link>
            </>
          )}
        </p>
        <ul aria-label="Elsewhere">
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} className="footer-link" {...(/^https?:/.test(l.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {l.label}
                {/^https?:/.test(l.href) && <span className="sr-only"> (opens in new tab)</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
