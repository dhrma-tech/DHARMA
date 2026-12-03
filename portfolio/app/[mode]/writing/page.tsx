import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/ui/PageIntro";
import { getPosts } from "@/lib/data";

const TITLE = "Writing";

export const metadata: Metadata = {
  title: TITLE,
  description: "Notes on building AI products end to end.",
  alternates: { canonical: "/writing" },
};

/** Hidden from the nav until the first post exists; the URL still resolves. */
export default function WritingPage() {
  const posts = getPosts();
  return (
    <main id="main" className="page">
      <PageIntro eyebrow="notes" title={TITLE}>
        <p>Notes on building AI products end to end.</p>
      </PageIntro>
      {posts.length === 0 ? (
        <p className="empty">
          First post soon. Meanwhile, the <Link href="/projects">projects</Link> have the long version of each build.
        </p>
      ) : (
        <>
          <ul className="post-list">
            {posts.map((post) => (
              <li key={post.slug}>
                <Link href={`/writing/${post.slug}`} className="post-row">
                  <span className="post-title">{post.title}</span>
                  <span aria-hidden="true"> · </span>
                  <time dateTime={post.date} className="post-date">
                    {post.date}
                  </time>
                </Link>
                <p className="post-summary">{post.summary}</p>
              </li>
            ))}
          </ul>
          <p className="list-end">
            {posts.length} {posts.length === 1 ? "post" : "posts"} · that&apos;s all
          </p>
        </>
      )}
    </main>
  );
}
