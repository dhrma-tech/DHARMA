"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

// Separate chunk: only requested when the Pixel hero renders, never in Ink.
const WorkbenchScene = dynamic(() => import("./WorkbenchScene"));

/**
 * Fixed-ratio banner box (no layout shift) that runs the scene's loops only while it is
 * on screen and the tab is visible: data-anim="on" | "off" (ONE's useAnimGate pattern).
 */
export default function BannerSlot() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = false;
    // SVG transform loops cost a layout per frame, so they start on the visitor's first
    // interaction (pointer, key, scroll, touch) instead of competing with load and hydration.
    let ready = false;
    const update = () => el.setAttribute("data-anim", ready && inView && document.visibilityState === "visible" ? "on" : "off");
    const EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    const arm = () => {
      if (ready) return;
      ready = true;
      update();
      EVENTS.forEach((ev) => window.removeEventListener(ev, arm));
    };
    EVENTS.forEach((ev) => window.addEventListener(ev, arm, { passive: true }));
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      EVENTS.forEach((ev) => window.removeEventListener(ev, arm));
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div ref={ref} className="banner" data-anim="off">
      <WorkbenchScene />
    </div>
  );
}
