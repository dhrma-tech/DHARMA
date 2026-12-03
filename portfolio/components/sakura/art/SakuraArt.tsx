"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Banner from "./Banner";
import Particles from "./Particles";
import Tree from "./Tree";
import Tanuki from "./Tanuki";
import Foliage from "./Foliage";
import Koi from "./Koi";
import Hints from "./Hints";
import { CORNER_BRANCH, TREE } from "./tree-data";
import { useSlot } from "./useArt";

/**
 * Root of the lazy Sakura art chunk. Server-rendered slots ([data-art-slot]) reserve the
 * space, so art arriving after first paint never shifts layout; this portals into them.
 */
export default function SakuraArt() {
  const banner = useSlot("banner");
  const sky = useSlot("sky");
  const tree = useSlot("tree");
  const corner = useSlot("corner");
  const headerL = useSlot("header-left");
  const headerR = useSlot("header-right");
  const pond = useSlot("pond");

  // Mount the pieces one per idle slot (banner first) so no single task is long.
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (stage >= 6) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let id: number | undefined;
    let t: ReturnType<typeof setTimeout> | undefined;
    const next = () => setStage((v) => v + 1);
    if (w.requestIdleCallback) id = w.requestIdleCallback(next, { timeout: 400 });
    else t = setTimeout(next, 60);
    return () => {
      if (id !== undefined) w.cancelIdleCallback?.(id);
      clearTimeout(t);
    };
  }, [stage]);

  useEffect(() => {
    (window as unknown as { __sakuraArt?: boolean }).__sakuraArt = true;
    document.documentElement.setAttribute("data-art", "on");
    return () => document.documentElement.removeAttribute("data-art");
  }, []);

  return (
    <>
      {banner && createPortal(<Banner />, banner)}
      {stage >= 5 && sky && createPortal(<Particles />, sky)}
      {stage >= 1 && tree &&
        createPortal(
          <>
            <Tree data={TREE} />
            <Tanuki />
          </>,
          tree
        )}
      {stage >= 2 && corner && createPortal(<Tree data={CORNER_BRANCH} className="sk-tree-corner" />, corner)}
      {stage >= 3 && headerL && createPortal(<Foliage side="left" />, headerL)}
      {stage >= 3 && headerR && createPortal(<Foliage side="right" />, headerR)}
      {stage >= 4 && pond && createPortal(<Koi />, pond)}
      {stage >= 6 && typeof document !== "undefined" && createPortal(<Hints />, document.body)}
    </>
  );
}
