"use client";

import { useEffect } from "react";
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

  useEffect(() => {
    (window as unknown as { __sakuraArt?: boolean }).__sakuraArt = true;
    document.documentElement.setAttribute("data-art", "on");
    return () => document.documentElement.removeAttribute("data-art");
  }, []);

  return (
    <>
      {banner && createPortal(<Banner />, banner)}
      {sky && createPortal(<Particles />, sky)}
      {tree &&
        createPortal(
          <>
            <Tree data={TREE} />
            <Tanuki />
          </>,
          tree
        )}
      {corner && createPortal(<Tree data={CORNER_BRANCH} className="sk-tree-corner" />, corner)}
      {headerL && createPortal(<Foliage side="left" />, headerL)}
      {headerR && createPortal(<Foliage side="right" />, headerR)}
      {pond && createPortal(<Koi />, pond)}
      {typeof document !== "undefined" && createPortal(<Hints />, document.body)}
    </>
  );
}
