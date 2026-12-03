import type { ReactNode } from "react";

/** Page title block: one h1 per page, an eyebrow label and an optional lede. */
export default function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="page-intro">
      {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
      <h1 className="page-title">{title}</h1>
      {children && <div className="page-lede">{children}</div>}
    </header>
  );
}
