"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useMode } from "@/components/mode/ModeProvider";

// All Sakura art lives in this lazy chunk. It is only requested in Sakura, after first
// paint (idle callback, 1.5 s timeout), so it never competes with LCP or hydration and
// never loads in Ink.
const SakuraArt = dynamic(() => import("./art/SakuraArt"), { ssr: false });

/** Marks below-the-fold blocks for a staggered fade-and-rise when they first scroll in. */
function useReveal(active: boolean) {
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const vh = window.innerHeight;
    const els = Array.from(document.querySelectorAll<HTMLElement>("main .sec, main .tile, main .pcard, main .index-table > li, main .quote, main .page-intro ~ *"));
    const pending: HTMLElement[] = [];
    for (const el of els) {
      // Only below the fold: content already on screen is never hidden (no LCP cost).
      if (el.getBoundingClientRect().top < vh || el.dataset.reveal) continue;
      const siblings = el.parentElement ? Array.from(el.parentElement.children) : [];
      el.style.setProperty("--stagger", String(Math.min(8, Math.max(0, siblings.indexOf(el)))));
      el.dataset.reveal = "pending";
      pending.push(el);
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          (e.target as HTMLElement).dataset.reveal = "seen";
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    pending.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      pending.forEach((el) => {
        delete el.dataset.reveal;
      });
    };
  }, [active]);
}

export default function SakuraLayer() {
  const { mode } = useMode();
  const active = mode === "sakura";
  const [ready, setReady] = useState(false);
  useReveal(active);

  useEffect(() => {
    if (!active || ready) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let idle: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => setReady(true);
    // After first paint: wait for the browser to go idle (max 1.5 s).
    const raf = requestAnimationFrame(() => {
      if (w.requestIdleCallback) idle = w.requestIdleCallback(start, { timeout: 1500 });
      else timer = setTimeout(start, 200);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (idle !== undefined) w.cancelIdleCallback?.(idle);
      clearTimeout(timer);
    };
  }, [active, ready]);

  if (!active || !ready) return null;
  return <SakuraArt />;
}
