import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { categoryLabel, getProfile, getProject, getProjects } from "@/lib/data";
import { mdxComponents } from "@/components/mdx/MdxComponents";
import ProjectCover from "@/components/projects/ProjectCover";
import ProjectLinks from "@/components/projects/ProjectLinks";
import ViewCounter from "@/components/ViewCounter";
import { OG_SIZE, ogImageUrl } from "@/lib/og";

// A project ONE makes public after the build renders on first request (unknown slugs 404).
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const entry = await getProject(slug);
  if (!entry) return {};
  const { project } = entry;
  const image = {
    url: ogImageUrl({ title: project.title, subtitle: project.summary, eyebrow: `${project.year} · ${project.stack.slice(0, 3).join(" · ")}` }),
    ...OG_SIZE,
    alt: `${project.title}: ${project.summary}`,
  };
  return {
    title: project.title,
    description: project.description,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      type: "article",
      siteName: (await getProfile()).name,
      title: project.title,
      description: project.description,
      url: `/projects/${project.slug}`,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: project.title, description: project.description, images: [image] },
  };
}

export default async function ProjectPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const entry = await getProject(slug);
  if (!entry) notFound();
  const { project, body } = entry;

  const all = await getProjects();
  const index = all.findIndex((p) => p.slug === project.slug);
  const prev = index > 0 ? all[index - 1] : null;
  const next = index < all.length - 1 ? all[index + 1] : null;

  return (
    <main id="main" className="page case">
      <nav aria-label="Breadcrumb" className="crumbs">
        <Link href="/projects">← Projects</Link>
      </nav>

      <article>
        <header className="case-head">
          <p className="page-eyebrow">
            {categoryLabel(project.category)} <span aria-hidden="true">·</span> case study
          </p>
          <h1 className="page-title case-title">{project.title}</h1>
          <p className="case-lede">{project.description}</p>
          <dl className="case-meta">
            <div>
              <dt>Status</dt>
              <dd>
                <span className={`status status-${project.status.replace(/\s+/g, "-").toLowerCase()}`}>{project.status}</span>
              </dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>
                <time dateTime={String(project.year)}>{project.year}</time>
              </dd>
            </div>
            <div>
              <dt>Dates</dt>
              <dd>{project.dates}</dd>
            </div>
            {project.stack.length > 0 && (
              <div className="case-meta-stack">
                <dt>Stack</dt>
                <dd>{project.stack.join(" · ")}</dd>
              </div>
            )}
            {project.licence && (
              <div>
                <dt>Licence</dt>
                <dd>{project.licence}</dd>
              </div>
            )}
          </dl>
          <div className="case-links">
            <ProjectLinks project={project} />
            <p className="case-views">
              <ViewCounter slug={project.slug} />
            </p>
          </div>
        </header>

        <figure className="case-cover">
          <ProjectCover project={project} sizes="(min-width: 1024px) 960px, 100vw" priority />
        </figure>

        {project.facts && project.facts.length > 0 && (
          <section aria-labelledby="facts-heading" className="case-facts">
            <h2 id="facts-heading" className="sub-label">
              Key facts
            </h2>
            <ul>
              {project.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </section>
        )}

        {body.trim() && (
          <div className="prose">
            <MDXRemote source={body} components={mdxComponents} />
          </div>
        )}
      </article>

      <nav aria-label="More projects" className="case-pager">
        <div>
          {prev && (
            <Link href={`/projects/${prev.slug}`} className="pager-link">
              <span className="pager-dir">← Previous</span>
              <span className="pager-title">{prev.title}</span>
            </Link>
          )}
        </div>
        <div className="pager-next">
          {next && (
            <Link href={`/projects/${next.slug}`} className="pager-link">
              <span className="pager-dir">Next →</span>
              <span className="pager-title">{next.title}</span>
            </Link>
          )}
        </div>
      </nav>
    </main>
  );
}
