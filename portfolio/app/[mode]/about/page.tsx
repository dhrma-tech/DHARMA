import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import { mdxComponents } from "@/components/mdx/MdxComponents";
import PageIntro from "@/components/ui/PageIntro";
import Section from "@/components/ui/Section";
import { getBio, getProfile, getStack } from "@/lib/data";
import { OG_SIZE, ogImageUrl } from "@/lib/og";

const TITLE = "About";
const HEADLINE = "Dharma, so far.";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getProfile();
  const description = `The long version: how ${p.name} went from a village in Kolhapur to building AI products.`;
  return {
    title: TITLE,
    description,
    alternates: { canonical: "/about" },
    openGraph: {
      type: "profile",
      siteName: p.name,
      title: HEADLINE,
      description,
      url: "/about",
      images: [{ url: ogImageUrl({ title: HEADLINE, subtitle: description }), ...OG_SIZE, alt: HEADLINE }],
    },
  };
}

export default async function AboutPage() {
  const [p, stack] = await Promise.all([getProfile(), getStack()]);
  return (
    <main id="main" className="page">
      <PageIntro eyebrow={TITLE.toLowerCase()} title={HEADLINE}>
        <p>{p.about}</p>
        <p className="page-meta">
          {p.location} · {p.college} · {p.discipline}
        </p>
      </PageIntro>
      <div className="prose">
        <MDXRemote source={getBio()} components={mdxComponents} />
      </div>
      <Section id="stack" label="stack" index={1}>
        <dl className="stack">
          {stack.map((g) => (
            <div key={g.label} className="stack-row">
              <dt>{g.label}</dt>
              <dd>{g.items.join(" · ")}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </main>
  );
}
