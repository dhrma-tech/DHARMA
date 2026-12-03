"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import type { Season } from "@/lib/season";

const root = () => document.documentElement;

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(root(), { attributes: true, attributeFilter: ["data-season", "class"] });
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => {
    mo.disconnect();
    mq.removeEventListener("change", cb);
  };
}

/** Current season from <html data-season> (set before paint by the head script). */
export function useSeason(): Season {
  return useSyncExternalStore(
    subscribe,
    () => (root().getAttribute("data-season") as Season) || "spring",
    () => "spring"
  );
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true
  );
}

export function useDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => root().classList.contains("dark"),
    () => true
  );
}

/** True while the element is on screen and the tab is visible (drives rAF loops). */
export function useActive(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(false);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    const on = () => setVisible(document.visibilityState === "visible");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return inView && visible;
}

/** Finds a server-rendered slot ([data-art-slot=name]) to portal art into. */
export function useSlot(name: string): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const find = () => setSlot(document.querySelector<HTMLElement>(`[data-art-slot="${name}"]`));
    find();
    // Variant slots can re-mount on mode switch / navigation.
    const mo = new MutationObserver(find);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [name]);
  return slot;
}
