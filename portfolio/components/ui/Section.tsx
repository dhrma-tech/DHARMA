import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Decorative kanji numerals for Sakura section marks (aria-hidden, never carry meaning). */
const KANJI = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

/**
 * One section markup for both modes.
 * Ink: lowercase mono label as the h2, calm column.
 * Sakura: dashed blueprint frame with + corners and a "01 · PROJECTS" index eyebrow.
 */
export default function Section({
  id,
  label,
  index,
  action,
  children,
  className,
  as: Tag = "section",
}: {
  id: string;
  label: string;
  /** Sakura index number, e.g. 1 → "01". */
  index?: number;
  /** Right side of the head, e.g. a "Show all projects →" pill. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  as?: "section" | "div";
}) {
  const headingId = `${id}-heading`;
  return (
    <Tag id={id} aria-labelledby={headingId} className={cn("sec", className)} data-area={id}>
      <span aria-hidden="true" className="corner c-tl" />
      <span aria-hidden="true" className="corner c-tr" />
      <span aria-hidden="true" className="corner c-bl" />
      <span aria-hidden="true" className="corner c-br" />
      <div className="sec-head">
        <h2 id={headingId} className="sec-title">
          {index !== undefined && (
            <span className="sec-idx" aria-hidden="true">
              {String(index).padStart(2, "0")}
              {KANJI[index] && <span className="sec-kanji">{KANJI[index]}</span>}
            </span>
          )}
          <span className="sec-label">{label}</span>
        </h2>
        {action}
      </div>
      {children}
    </Tag>
  );
}

/** "Show all projects →" link: plain text link in Ink, pill with nudging arrow in Sakura. */
export function PillLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="pill">
      {children}
      <span aria-hidden="true" className="arrow">
        →
      </span>
    </Link>
  );
}
