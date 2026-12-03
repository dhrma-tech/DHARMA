import { getStats } from "@/lib/data";
import { relativeTime } from "@/lib/time";

/** Latest meaningful commits (chore/format/Prettier noise filtered in the data layer). */
export default async function RecentlyShipped({ limit }: { limit?: number }) {
  const { shipped: all } = await getStats();
  const shipped = limit ? all.slice(0, limit) : all;
  if (shipped.length === 0) return null;
  return (
    <div className="shipped">
      <h3 className="sub-label">Recently shipped</h3>
      <ul>
        {shipped.map((c) => (
          <li key={c.url}>
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="shipped-link">
              <span className="shipped-repo">{c.repo}</span>
              <span aria-hidden="true"> · </span>
              <span className="shipped-msg">{c.message}</span>
              <span className="sr-only"> (commit on GitHub, opens in new tab)</span>
            </a>
            <time dateTime={c.date} className="shipped-when">
              {relativeTime(c.date)}
            </time>
          </li>
        ))}
      </ul>
    </div>
  );
}
