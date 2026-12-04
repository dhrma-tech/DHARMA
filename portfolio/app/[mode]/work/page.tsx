import type { Metadata } from "next";
import Image from "next/image";
import PageIntro from "@/components/ui/PageIntro";
import Section from "@/components/ui/Section";
import TextLink from "@/components/ui/TextLink";
import { slugify } from "@/components/sections/ExperienceIndex";
import { getCertifications, getEducation, getExperience, getProfile } from "@/lib/data";
import { OG_SIZE, ogImageUrl } from "@/lib/og";

const TITLE = "Work";
const DESCRIPTION = "Roles, education and certifications.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/work" },
    openGraph: {
      siteName: (await getProfile()).name,
      title: TITLE,
      description: DESCRIPTION,
      url: "/work",
      images: [{ url: ogImageUrl({ title: TITLE, subtitle: DESCRIPTION }), ...OG_SIZE, alt: TITLE }],
    },
  };
}

export default async function WorkPage() {
  const [experience, education, certifications] = await Promise.all([getExperience(), getEducation(), getCertifications()]);
  return (
    <main id="main" className="page">
      <PageIntro eyebrow="career" title={TITLE}>
        <p>{DESCRIPTION}</p>
      </PageIntro>

      <Section id="experience" label="experience" index={1}>
        <ol className="work-list">
          {experience.map((e) => (
            <li key={e.org} id={slugify(e.org)} className="work-org">
              <h3 className="work-org-name">{e.org}</h3>
              <ul>
                {e.roles.map((r) => (
                  <li key={r.title + r.dates} className="work-role">
                    <p className="work-role-head">
                      <span className="work-role-title">{r.title}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="work-role-dates">{r.dates}</span>
                    </p>
                    {r.description && <p className="work-role-desc">{r.description}</p>}
                    {r.highlights && r.highlights.length > 0 && (
                      <ul className="work-highlights">
                        {r.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="education" label="education" index={2}>
        <ul className="rows">
          {education.map((ed) => (
            <li key={ed.school} className="row">
              <div>
                <h3 className="row-title">{ed.degree}</h3>
                <p className="row-sub">{ed.school}</p>
                {ed.detail && <p className="row-sub">{ed.detail}</p>}
              </div>
              <span className="row-when">{ed.dates}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="certifications" label="certifications" index={3}>
        <ul className="rows">
          {certifications.map((c) => (
            <li key={c.name} className="row">
              <div>
                <h3 className="row-title cert-title">
                  {c.logo && <Image src={c.logo} alt={`${c.issuer} logo`} width={16} height={16} className="cert-logo" />}
                  {c.name}
                </h3>
                <p className="row-sub">{c.issuer}</p>
              </div>
              <span className="row-when">
                {c.date}
                {c.url && (
                  <>
                    {" "}
                    <TextLink href={c.url}>
                      Verify<span className="sr-only"> {c.name} certificate</span>
                    </TextLink>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
