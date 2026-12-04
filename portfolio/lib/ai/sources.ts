// Builds the Ask Dharma knowledge base from ONE's profile and projects (snapshot / data/
// fallback) plus content/. No `server-only` here: scripts/index-content.ts imports this
// from plain Node.
import { getCertifications, getEducation, getExperience, getProfile, getStack, getStaticNow } from "@/lib/data/profile";
import { getProjects, getProject } from "@/lib/data/projects";
import { getPost, getPosts } from "@/lib/data/static";

export interface SourceDoc {
  /** Stable id, e.g. 'project:dstack'. Re-indexing replaces all chunks for a source. */
  source: string;
  /** Label shown on the source chip. */
  title: string;
  text: string;
}

/** Strips authoring-only MDX: <Todo> notes (they're instructions to me, not facts) and JSX tags. */
export function cleanMdx(body: string): string {
  return body
    .replace(/<Todo>[\s\S]*?<\/Todo>/g, "")
    .replace(/<[A-Z][A-Za-z]*\b[^>]*\/>/g, "")
    .replace(/<\/?[A-Z][A-Za-z]*\b[^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Content is read via lib/data (ONE's API, else the snapshot, else data/*.ts) relative to cwd. */
export async function buildSourceDocs(): Promise<SourceDoc[]> {
  const [site, experience, education, stack, certifications, projects] = await Promise.all([
    getProfile(),
    getExperience(),
    getEducation(),
    getStack(),
    getCertifications(),
    getProjects(),
  ]);
  const now = getStaticNow();
  const docs: SourceDoc[] = [
    {
      source: "about",
      title: "About",
      text: [
        `${site.legalName} (${site.name}) — ${site.role}.`,
        site.bio,
        `Based in ${site.location}. Studies ${site.discipline} engineering at ${site.college} (Government College of Engineering, Ratnagiri). Focus: ${site.focus}.`,
        `Availability: ${site.availability}.`,
        `Contact: ${site.email}. GitHub: ${site.socials.github}. LinkedIn: ${site.socials.linkedin}. X: ${site.socials.x}. Resume: ${site.siteUrl}${site.resumeUrl}.`,
      ].join("\n\n"),
    },
    {
      source: "now",
      title: "Now",
      text: `What Dharma is doing now. Currently building: ${site.nowBuilding.map((b) => `${b.name} (${b.note})`).join(", ")}.\n\n${now.items.map((i) => `- ${i}`).join("\n")}`,
    },
    {
      source: "experience",
      title: "Experience",
      text: experience
        .map((e) => `${e.org}\n${e.roles.map((r) => `- ${r.title} (${r.dates}): ${[r.description, ...(r.highlights ?? [])].filter(Boolean).join(" ")}`).join("\n")}`)
        .join("\n\n"),
    },
    {
      source: "education",
      title: "Education",
      text: `Education:\n${education.map((e) => `- ${e.degree}, ${e.school} (${e.dates})${e.detail ? `. ${e.detail}` : ""}`).join("\n")}`,
    },
    {
      source: "stack",
      title: "Tech stack",
      text: `Dharma's tech stack:\n${stack.map((g) => `- ${g.label}: ${g.items.join(", ")}`).join("\n")}`,
    },
    {
      source: "certifications",
      title: "Certifications",
      text: `Certifications:\n${certifications.map((c) => `- ${c.name} — ${c.issuer}, ${c.date}`).join("\n")}`,
    },
  ];

  for (const { slug } of projects) {
    const { project: data, body: content } = (await getProject(slug))!;
    const meta = [
      `Project: ${data.title} — ${data.summary}.`,
      data.description,
      `Dates: ${data.dates}. Status: ${data.status}.${data.stack.length ? ` Stack: ${data.stack.join(", ")}.` : ""}`,
      ...(data.facts ?? []).map((f) => `- ${f}`),
      data.repo ? `Source: ${data.repo}` : data.private ? "The repository is private." : "",
      data.live ? `Live: ${data.live}` : "",
      `Case study: ${site.siteUrl}/projects/${slug}`,
    ].filter(Boolean);
    docs.push({ source: `project:${slug}`, title: String(data.title), text: `${meta.join("\n")}\n\n${cleanMdx(content)}` });
  }

  for (const { slug } of getPosts()) {
    const { post: data, body: content } = getPost(slug)!;
    docs.push({
      source: `post:${slug}`,
      title: String(data.title),
      text: `Post: ${data.title} (${data.date}) — ${data.summary}\n\n${cleanMdx(content)}`,
    });
  }

  return docs;
}
