import Image from "next/image";
import type { Certification } from "@/lib/data";

/**
 * Compact certifications list for the landing page: logo, name, issuer, date and a named
 * verify link. Ink: calm rows. Sakura: equal tiles side by side.
 */
export default function Certifications({ items }: { items: Certification[] }) {
  return (
    <ul className="certs">
      {items.map((c) => (
        <li key={c.name} className="cert">
          <div className="cert-main">
            <p className="cert-name">
              {c.logo && <Image src={c.logo} alt={`${c.issuer} logo`} width={18} height={18} className="cert-logo" />}
              {c.name}
            </p>
            <p className="cert-meta">
              {c.issuer}
              {c.date && (
                <>
                  {" "}
                  <span aria-hidden="true">·</span> {c.date}
                </>
              )}
            </p>
          </div>
          {c.url && (
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="cert-verify">
              Verify<span className="sr-only"> {c.name} certificate (opens in new tab)</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}
