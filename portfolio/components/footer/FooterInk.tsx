import Link from "next/link";
import { getProfile } from "@/lib/data";
import type { NavItem } from "@/lib/nav";

const YEAR = new Date().getFullYear();

/** Ink: one calm line. The date is the Now page's date, the same one /now shows. */
export default function FooterInk({ updated }: { updated: string; items: NavItem[] }) {
  const p = getProfile();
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
          © {YEAR} {p.name} <span aria-hidden="true">·</span>{" "}
          <Link href="/now" className="footer-link">
            Now updated <time dateTime={updated}>{updated}</time>
          </Link>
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
