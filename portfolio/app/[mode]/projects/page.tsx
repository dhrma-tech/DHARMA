import type { Metadata } from "next";
import Variant from "@/components/mode/Variant";
import PageIntro from "@/components/ui/PageIntro";
import ProjectFilter from "@/components/projects/ProjectFilter";
import ProjectRows from "@/components/projects/ProjectRows";
import ProjectBento from "@/components/projects/ProjectBento";
import { getProfile, getProjects } from "@/lib/data";
import { OG_SIZE, ogImageUrl } from "@/lib/og";

const TITLE = "Projects";
const DESCRIPTION = "AI products, agents and full-stack apps, each with the problem, what I built and the result.";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/projects" },
    openGraph: {
      siteName: (await getProfile()).name,
      title: TITLE,
      description: DESCRIPTION,
      url: "/projects",
      images: [{ url: ogImageUrl({ title: TITLE, subtitle: DESCRIPTION }), ...OG_SIZE, alt: TITLE }],
    },
  };
}

export default async function ProjectsPage() {
  const projects = await getProjects();
  const counts = {
    All: projects.length,
    AI: projects.filter((p) => p.category === "AI").length,
    Web: projects.filter((p) => p.category === "Web").length,
  };
  return (
    <main id="main" className="page page-wide">
      <PageIntro eyebrow="index" title={TITLE}>
        <p>{DESCRIPTION}</p>
      </PageIntro>
      <ProjectFilter counts={counts}>
        <Variant ink={<ProjectRows projects={projects} headingLevel={2} />} sakura={<ProjectBento projects={projects} headingLevel={2} />} />
      </ProjectFilter>
    </main>
  );
}
