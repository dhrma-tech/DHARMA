import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { getPost, getPosts, getProfile } from "@/lib/data";
import { mdxComponents } from "@/components/mdx/MdxComponents";
import { OG_SIZE, ogImageUrl } from "@/lib/og";
import ViewCounter from "@/components/ViewCounter";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const entry = getPost(slug);
  if (!entry) return {};
  const { post } = entry;
  const image = { url: ogImageUrl({ title: post.title, subtitle: post.summary, eyebrow: post.date }), ...OG_SIZE, alt: post.title };
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/writing/${post.slug}` },
    openGraph: {
      type: "article",
      siteName: (await getProfile()).name,
      title: post.title,
      description: post.summary,
      url: `/writing/${post.slug}`,
      publishedTime: post.date,
      images: [image],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.summary, images: [image] },
  };
}

export default async function PostPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const entry = getPost(slug);
  if (!entry) notFound();
  const { post, body } = entry;

  return (
    <main id="main" className="page">
      <nav aria-label="Breadcrumb" className="crumbs">
        <Link href="/writing">← Writing</Link>
      </nav>
      <article>
        <header className="page-intro">
          <h1 className="page-title">{post.title}</h1>
          <p className="page-eyebrow">
            <time dateTime={post.date}>{post.date}</time>
            <ViewCounter slug={post.slug} />
          </p>
        </header>
        <div className="prose">
          <MDXRemote source={body} components={mdxComponents} />
        </div>
      </article>
    </main>
  );
}
