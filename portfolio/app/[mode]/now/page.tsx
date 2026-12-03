import type { Metadata } from "next";
import PageIntro from "@/components/ui/PageIntro";
import Section from "@/components/ui/Section";
import LiveFromOne from "@/components/LiveFromOne";
import RecentlyShipped from "@/components/sections/RecentlyShipped";
import { getNow, getStats } from "@/lib/data";

export const revalidate = 300;

const TITLE = "Now";

export const metadata: Metadata = {
  title: TITLE,
  description: "What I'm building and focused on right now.",
  alternates: { canonical: "/now" },
};

export default async function NowPage() {
  const [now, stats] = await Promise.all([getNow(), getStats()]);
  return (
    <main id="main" className="page">
      <PageIntro eyebrow="status" title={TITLE}>
        {/* No date when Now is the static fallback: an old date would read as stale. */}
        {(now.updated || now.availability) && (
          <p>
            {now.updated && (
              <>
                Updated <time dateTime={now.updated}>{now.updated}</time>
              </>
            )}
            {now.updated && now.availability && " · "}
            {now.availability}
          </p>
        )}
      </PageIntro>

      <Section id="focus" label="focus" index={1}>
        <ul className="now-list">
          {now.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      {stats.one && (
        <Section id="one" label="live from ONE" index={2}>
          <LiveFromOne stats={stats.one} />
        </Section>
      )}

      {stats.shipped.length > 0 && (
        <Section id="shipped" label="shipped" index={stats.one ? 3 : 2}>
          <RecentlyShipped />
        </Section>
      )}
    </main>
  );
}
