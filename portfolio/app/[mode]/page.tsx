import type { Metadata } from "next";
import { Suspense } from "react";
import Variant from "@/components/mode/Variant";
import HeroInk from "@/components/home/HeroInk";
import HeroSakura from "@/components/home/HeroSakura";
import { resolveBuilding } from "@/components/home/NowBuilding";
import Section, { PillLink } from "@/components/ui/Section";
import ProjectRows from "@/components/projects/ProjectRows";
import ProjectBento from "@/components/projects/ProjectBento";
import ExperienceIndex from "@/components/sections/ExperienceIndex";
import ContributionGrid, { ContributionSkeleton } from "@/components/sections/ContributionGrid";
import RecentlyShipped from "@/components/sections/RecentlyShipped";
import LiveFromOne from "@/components/LiveFromOne";
import Ask from "@/components/Ask";
import QuoteBlock from "@/components/sections/QuoteBlock";
import Contact from "@/components/Contact";
import Certifications from "@/components/sections/Certifications";
import { getCertifications, getExperience, getNow, getProfile, getProjects, getStats, isAskAvailable } from "@/lib/data";

// Now, availability, GitHub and ONE stats are live; refresh every 5 minutes.
export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Landing shows only shipped, deployed work: projects with a live link, first 4 by order.
const PROJECTS_ON_HOME = 4;
// The landing page is a short preview of each section; the full lists live on their pages.
const EXPERIENCE_ON_HOME = 3;
const CERTIFICATIONS_ON_HOME = 3;
const COMMITS_ON_HOME = 3;

export default async function Home() {
  const profile = getProfile();
  const [now, stats, askOn] = await Promise.all([getNow(), getStats(), isAskAvailable()]);
  const projects = getProjects();
  const deployed = projects.filter((p) => p.live).slice(0, PROJECTS_ON_HOME);
  const building = resolveBuilding(profile.nowBuilding, projects);
  const experience = getExperience().slice(0, EXPERIENCE_ON_HOME);
  const certifications = getCertifications();

  // Section numbers follow what is actually shown.
  let n = 0;
  const next = () => ++n;

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.legalName,
    alternateName: profile.name,
    url: profile.siteUrl,
    image: `${profile.siteUrl}/profile.jpeg`,
    jobTitle: profile.role,
    description: profile.tagline,
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressLocality: "Ratnagiri", addressRegion: "Maharashtra", addressCountry: "IN" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Government College of Engineering, Ratnagiri" },
    sameAs: [profile.socials.github, profile.socials.linkedin, profile.socials.x],
  };

  return (
    <main id="main" className="home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }} />

      <Variant
        ink={<HeroInk profile={profile} now={now} building={building} />}
        sakura={<HeroSakura profile={profile} now={now} building={building} />}
      />

      <Section id="projects" label="projects" index={next()} action={<PillLink href="/projects">All {projects.length} projects</PillLink>}>
        <Variant
          ink={<ProjectRows projects={deployed} thumbnails={false} compact />}
          sakura={<ProjectBento projects={deployed} thumbnails={false} compact />}
        />
      </Section>

      <Section id="work" label="work" index={next()} action={<PillLink href="/work">All work</PillLink>}>
        <ExperienceIndex entries={experience} />
      </Section>

      {(stats.contributions || stats.shipped.length > 0) && (
        <Section id="github" label="github" index={next()}>
          <Suspense fallback={<ContributionSkeleton />}>
            <ContributionGrid />
          </Suspense>
          <RecentlyShipped limit={COMMITS_ON_HOME} />
        </Section>
      )}

      {certifications.length > 0 && (
        <Section id="certifications" label="certifications" index={next()} action={<PillLink href="/work#certifications">All certifications</PillLink>}>
          <Certifications items={certifications.slice(0, CERTIFICATIONS_ON_HOME)} />
        </Section>
      )}

      {stats.one && (
        <Section id="one" label="live from ONE" index={next()}>
          <LiveFromOne stats={stats.one} />
        </Section>
      )}

      {askOn && <Ask index={next()} />}

      <QuoteBlock text={profile.quote.text} attribution={profile.quote.attribution} />

      <Contact index={next()} />
    </main>
  );
}
