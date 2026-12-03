import Image from "next/image";
import type { NowData, Profile } from "@/lib/data";
import BannerSlot from "@/components/art/BannerSlot";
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

/** Pixel hero: banner scene, pixel avatar over its corner, intro tile + status tile. */
export default function HeroPixel({ profile, now, building }: { profile: Profile; now: NowData; building: BuildingItem[] }) {
  return (
    <section id="hero" aria-labelledby="hero-name" className="hero-px" data-area="hero">
      <div className="hero-px-banner">
        <BannerSlot />
        <Image
          src="/avatar-pixel.png"
          alt={`Pixel portrait of ${profile.name}`}
          width={96}
          height={96}
          priority
          unoptimized
          className="hero-px-avatar"
        />
      </div>
      <div className="hero-px-grid">
        <div className="tile hero-px-intro">
          <p className="px-label">{profile.role}</p>
          <h1 id="hero-name" className="px-display hero-px-name">
            {profile.name}
          </h1>
          <p className="hero-px-positioning">{profile.positioning}</p>
          <ul className="hero-px-socials" aria-label="Elsewhere">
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
        <div className="tile hero-px-status">
          {now.availability && (
            <p className="availability">
              <span aria-hidden="true" className="availability-dot" />
              {now.availability}
            </p>
          )}
          <NowBuilding items={building} detailed />
          <p className="px-label hero-px-loc">{profile.location}</p>
        </div>
      </div>
    </section>
  );
}
