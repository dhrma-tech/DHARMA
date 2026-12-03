import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Plain inline link: underline in accent on hover. External URLs open in a new tab and say so. */
export default function TextLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn("text-link", className)}
    >
      {children}
      {external && <span className="sr-only"> (opens in new tab)</span>}
    </a>
  );
}
