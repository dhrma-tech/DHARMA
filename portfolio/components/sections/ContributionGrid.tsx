import { getProfile, getStats, type ContributionCalendar } from "@/lib/data";
import InView from "@/components/ui/InView";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabels(cal: ContributionCalendar) {
  // A label sits on the first week of each month; a partial leading month that would
  // collide with the next label (fewer than 3 weeks of room) is left blank.
  const starts: number[] = [];
  let last = -1;
  cal.weeks.forEach((w, i) => {
    const m = Number(w[0].date.slice(5, 7)) - 1;
    if (m !== last) starts.push(i);
    last = m;
  });
  const labels = cal.weeks.map(() => "");
  starts.forEach((i, k) => {
    const next = starts[k + 1] ?? cal.weeks.length;
    if (next - i >= 3) labels[i] = MONTHS[Number(cal.weeks[i][0].date.slice(5, 7)) - 1];
  });
  return labels;
}

/** Same-size placeholder while the calendar streams in (no layout shift). */
export function ContributionSkeleton() {
  return (
    <div className="cg cg-skeleton" aria-hidden="true">
      <div className="cg-box" />
      <div className="cg-caption skeleton-line" />
    </div>
  );
}

/**
 * Last year of GitHub contributions. Real data (GraphQL or the public calendar),
 * cached for an hour. If GitHub can't be reached it renders nothing: no empty heading.
 */
export default async function ContributionGrid() {
  const { contributions: cal } = await getStats();
  if (!cal || cal.weeks.length === 0) return null;
  const today = cal.weeks.at(-1)!.at(-1)!.date;
  const labels = monthLabels(cal);
  const user = new URL((await getProfile()).socials.github).pathname.slice(1);
  const active = cal.weeks.flat().filter((d) => d.count > 0).length;
  // Cells go in as one HTML string: React doesn't hydrate 371 nodes, and the RSC
  // payload carries one string instead of an element tree.
  let i = 0;
  const cells = cal.weeks
    .flatMap((week) =>
      week.map((d) => `<span class="cg-cell l${d.level}${d.date === today ? " today" : ""}" style="--i:${i++}"></span>`)
    )
    .join("");

  return (
    <InView className="cg" role="figure" aria-label={`${cal.total} GitHub contributions in the last year, active on ${active} days`}>
      <div className="cg-scroll" tabIndex={0} role="region" aria-label="Contribution calendar (scrolls sideways)">
        <div className="cg-inner">
          <div className="cg-months" aria-hidden="true">
            {labels.map((l, w) => (
              <span key={w}>{l}</span>
            ))}
          </div>
          <div className="cg-body">
            {/* Weekday labels (Sakura; hidden in Ink so Ink stays unchanged). */}
            <div className="cg-days" aria-hidden="true">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>
            <div className="cg-grid" aria-hidden="true" dangerouslySetInnerHTML={{ __html: cells }} />
          </div>
        </div>
      </div>
      <div className="cg-caption">
        <a href={`https://github.com/${user}`} target="_blank" rel="noopener noreferrer" className="cg-total">
          {cal.total.toLocaleString("en-US")} contributions in the last year
          <span className="sr-only"> on GitHub (opens in new tab)</span>
        </a>
        <span className="cg-legend" aria-hidden="true">
          Less
          <span className="swatches">
            {[0, 1, 2, 3, 4].map((l) => (
              <i key={l} className={`cg-cell l${l} static`} />
            ))}
          </span>
          More
        </span>
      </div>
    </InView>
  );
}
