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

/** Sakura: footer with a curved notch on its top edge, link columns and a key legend. */
export default function FooterSakura({ updated, items }: { updated: string | null; items: NavItem[] }) {
  const p = getProfile();
  return (
    <footer className="footer-sk">
      <div className="footer-sk-inner">
        <div className="footer-sk-brand">
          <p className="sk-display footer-sk-name">{p.name}</p>
          <p className="footer-sk-role">{p.role}</p>
          <p className="sk-label footer-sk-keys" aria-hidden="true">
            <kbd className="kbd">⌘K</kbd> search <kbd className="kbd">m</kbd> mode <kbd className="kbd">d</kbd> theme
          </p>
        </div>
        <nav aria-label="Footer" className="footer-sk-cols">
          <div>
            <h2 className="sk-label">Pages</h2>
            <ul>
              {items.map((i) => (
                <li key={i.href}>
                  <Link href={i.href}>{i.label}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="sk-label">Elsewhere</h2>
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
            <h2 className="sk-label">Contact</h2>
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
      <p className="footer-sk-legal">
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
