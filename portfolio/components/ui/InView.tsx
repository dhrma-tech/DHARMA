"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Sets data-seen="1" the first time the element scrolls into view, which starts its
 * CSS entrance (settle, word fade, rise). Without JS the content is simply visible.
 */
export default function InView({
  children,
  className,
  as: Tag = "div",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "figure" | "section";
} & Partial<Record<`aria-${string}` | "role" | "id", string>>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-seen", "1");
        io.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} className={`in-view ${className ?? ""}`} {...rest}>
      {children}
    </Tag>
  );
}
