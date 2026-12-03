import InView from "@/components/ui/InView";

/** Big centred quote; in Sakura the words fade in one by one when it scrolls into view. */
export default function QuoteBlock({ text, attribution }: { text: string; attribution: string }) {
  const words = text.split(/\s+/);
  return (
    <section aria-label="Quote" className="quote-sec" data-area="quote">
      <InView as="figure" className="quote">
        <blockquote>
          <p>
            {words.map((w, i) => (
              <span key={i} className="word" style={{ "--w": i } as React.CSSProperties}>
                {w}
                {i < words.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
        </blockquote>
        <figcaption>{attribution}</figcaption>
      </InView>
    </section>
  );
}
