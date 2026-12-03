import { ago } from "@/lib/oneStats";
import type { OneStats } from "@/lib/data";

/**
 * Live from ONE: stat chips, current focus, "updated N min ago" and a 12-week mini grid.
 * Fed on the server by getStats().one (ISR, 5 min). ONE only exposes stats Dharma
 * switched on; if ONE is unset, down or empty the data is null and nothing renders.
 */
export default function LiveFromOne({ stats, headingLevel = 3 }: { stats: OneStats | null; headingLevel?: 2 | 3 }) {
  if (!stats) return null;
  const updated = ago(stats.updatedAt);
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className="one-live" aria-label="Live progress from ONE">
      <H className="sub-label">
        Live from ONE
        {updated ? <span> · updated {updated}</span> : null}
      </H>
      {stats.focus ? <p className="one-focus">{stats.focus}</p> : null}
      {stats.chips.length ? (
        <ul className="one-chips">
          {stats.chips.map((c) => (
            <li key={c.key} className="chip">
              <span className="one-chip-value">{c.value}</span> <span className="one-chip-label">{c.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {stats.grid.length ? (
        <div className="one-grid" role="img" aria-label={`${stats.grid.filter((l) => l > 0).length} active days in the last ${stats.grid.length} days`}>
          {stats.grid.map((l, i) => (
            <span key={i} className={`cg-cell static l${l}`} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
