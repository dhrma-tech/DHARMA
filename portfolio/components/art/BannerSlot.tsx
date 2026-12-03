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
    const update = () => el.setAttribute("data-anim", inView && document.visibilityState === "visible" ? "on" : "off");
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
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
