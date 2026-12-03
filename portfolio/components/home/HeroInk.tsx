import Image from "next/image";
import type { NowData, Profile, Project } from "@/lib/data";
import CodeTyping from "@/components/hero/CodeTyping";
import HeroScrollFade from "@/components/hero/HeroScrollFade";
import NowBuilding from "./NowBuilding";

const LETTER_STAGGER_MS = 20;

function Word({ text, offset }: { text: string; offset: number }) {
  return (
    <>
      {Array.from(text).map((char, i) => (
        <span key={i} className="hero-letter" style={{ animationDelay: `${(offset + i) * LETTER_STAGGER_MS}ms` }}>
          {char}
        </span>
      ))}
    </>
  );
}

/**
 * Ink hero: the name full-bleed with the portrait set between the words.
 * The name exists once, as real text; the portrait inside the heading is decorative
 * (alt=""), so text extraction reads "Dharmaraj Aparadh" exactly once. Sizes are pure
 * CSS (container-query units measured for Inter Tight 800), so nothing shifts on load.
 */
export default function HeroInk({ profile, now, building }: { profile: Profile; now: NowData; building: Project | null }) {
  const [first, last] = profile.name.split(" ");
  return (
    <section id="hero" aria-labelledby="hero-name" className="hero-ink" data-area="hero">
      <HeroScrollFade className="hero-ink-name-wrap">
        <h1 id="hero-name" className="hero-ink-name">
          <span className="hero-word hero-first">
            <Word text={first} offset={0} />
          </span>
          <span className="hero-gap"> </span>
          <span className="hero-photo" aria-hidden="true">
            <Image src="/profile.jpeg" alt="" fill priority sizes="(min-width: 640px) 16vw, 45vw" className="hero-photo-img" />
          </span>
          <span className="hero-word hero-last">
            <Word text={last} offset={first.length} />
          </span>
        </h1>
      </HeroScrollFade>

      <div className="hero-ink-meta">
        <NowBuilding name={now.building} project={building} icon={<CodeTyping />} />
        <p className="hero-ink-positioning">{profile.positioning}</p>
        <div className="hero-ink-status">
          <p className="hero-role">{profile.role}</p>
          {now.availability && (
            <p className="availability">
              <span aria-hidden="true" className="availability-dot" />
              {now.availability}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
