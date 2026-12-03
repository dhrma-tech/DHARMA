"use client";

import type { ReactNode } from "react";
import { useMode } from "./ModeProvider";

/**
 * Renders the variant for the current mode. Both variants are server-rendered into the
 * payload; only the active one reaches the DOM, so switching needs no refetch.
 * Pixel-only heavy parts (the banner scene) load lazily inside their own client slot.
 */
export default function Variant({ ink, sakura }: { ink: ReactNode; sakura: ReactNode }) {
  const { mode } = useMode();
  return <>{mode === "sakura" ? sakura : ink}</>;
}
