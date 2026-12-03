import Image from "next/image";
import type { NowData, Profile } from "@/lib/data";
import NowBuilding, { type BuildingItem } from "./NowBuilding";

function Social({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className="chip-link">
        {label}
        <span className="sr-only"> (opens in new tab)</span>
      </a>
    </li>
  );
}

/**
 * Sakura hero: banner scene, portrait over its corner, intro + status tiles and (≥1280px)
 * the sakura tree with the tanuki in its own grid area. The art itself is lazy (SakuraArt)
 * and portals into the [data-art-slot] boxes, which reserve the space (no layout shift).
 */
export default function HeroSakura({ profile, now, building }: { profile: Profile; now: NowData; building: BuildingItem[] }) {
  return (
    <section id="hero" aria-labelledby="hero-name" className="hero-sk" data-area="hero">
      <div className="sk-sky" data-art-slot="sky" aria-hidden="true" />
      <div className="hero-sk-banner">
        <div className="sk-bn-slot" data-art-slot="banner" aria-hidden="true" />
        <div className="sk-corner-slot" data-art-slot="corner" aria-hidden="true" />
        <Image src="/profile.jpeg" alt={`Portrait of ${profile.name}`} width={112} height={112} priority sizes="112px" className="hero-sk-avatar" />
      </div>
      <div className="hero-sk-grid">
        <div className="tile hero-sk-intro">
          <p className="sk-label">{profile.role}</p>
          <h1 id="hero-name" className="sk-display hero-sk-name">
            {profile.name}
          </h1>
          <p className="hero-sk-positioning">{profile.positioning}</p>
          <ul className="hero-sk-socials" aria-label="Elsewhere">
            <Social href={profile.socials.github} label="GitHub" />
            <Social href={profile.socials.linkedin} label="LinkedIn" />
            <Social href={profile.socials.x} label="X" />
            <li>
              <a href={profile.resumeUrl} className="chip-link">
                Resume
              </a>
            </li>
          </ul>
        </div>
        <div className="tile hero-sk-status">
          {now.availability && (
            <p className="availability">
              <span aria-hidden="true" className="availability-dot" />
              {now.availability}
            </p>
          )}
          <NowBuilding items={building} detailed />
          <p className="sk-label hero-sk-loc">{profile.location}</p>
        </div>
        <div className="sk-tree-slot" data-art-slot="tree" />
      </div>
    </section>
  );
}
