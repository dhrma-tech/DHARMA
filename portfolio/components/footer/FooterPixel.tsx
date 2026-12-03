import Link from "next/link";
import { getProfile } from "@/lib/data";
import type { NavItem } from "@/lib/nav";

const YEAR = new Date().getFullYear();

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in new tab)</span>
    </a>
  );
}

/** Pixel: footer with a curved notch on its top edge, link columns and a key legend. */
export default function FooterPixel({ updated, items }: { updated: string | null; items: NavItem[] }) {
  const p = getProfile();
  return (
    <footer className="footer-px">
      <div className="footer-px-inner">
        <div className="footer-px-brand">
          <p className="px-display footer-px-name">{p.name}</p>
          <p className="footer-px-role">{p.role}</p>
          <p className="px-label footer-px-keys" aria-hidden="true">
            <kbd className="kbd">⌘K</kbd> search <kbd className="kbd">m</kbd> mode <kbd className="kbd">d</kbd> theme
          </p>
        </div>
        <nav aria-label="Footer" className="footer-px-cols">
          <div>
            <h2 className="px-label">Pages</h2>
            <ul>
              {items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href}>{i.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="px-label">Elsewhere</h2>
            <ul>
              <li>
                <Ext href={p.socials.github}>GitHub</Ext>
              </li>
              <li>
                <Ext href={p.socials.linkedin}>LinkedIn</Ext>
              </li>
              <li>
                <Ext href={p.socials.x}>X</Ext>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="px-label">Contact</h2>
            <ul>
              <li>
                <a href={`mailto:${p.email}`}>Email</a>
              </li>
              <li>
                <a href={p.resumeUrl}>Resume</a>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <p className="footer-px-legal">
        © {YEAR} {p.name}
        {updated && (
          <>
            {" "}
            <span aria-hidden="true">·</span>{" "}
            <Link href="/now">
              Now updated <time dateTime={updated}>{updated}</time>
            </Link>
          </>
        )}
      </p>
    </footer>
  );
}
