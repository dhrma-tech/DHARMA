import Link from "next/link";

/**
 * Mode-aware 404. Ink: the calm text page. Sakura: the same text plus a garden scene
 * (falling particles and a corner branch portal into the art slots; the kanji is decor).
 */
export default function NotFound() {
  return (
    <main id="main" className="page not-found">
      <div className="sk-sky" data-art-slot="sky" aria-hidden="true" />
      <div className="sk-404-branch" data-art-slot="corner" aria-hidden="true" />
      <p className="page-eyebrow">404</p>
      <p className="sk-404-num" aria-hidden="true">
        404
        <span className="sk-404-kanji">迷</span>
      </p>
      <h1 className="page-title">Page not found</h1>
      <p className="page-lede">
        <span className="not-found-ink">The page you&apos;re looking for doesn&apos;t exist or has moved.</span>
        <span className="not-found-sakura">This path isn&apos;t in the garden. It may have moved, or never bloomed.</span>
      </p>
      <p className="not-found-links">
        <Link href="/" className="text-link">
          ← Home
        </Link>{" "}
        <span aria-hidden="true">·</span>{" "}
        <Link href="/projects" className="text-link">
          Projects
        </Link>
      </p>
    </main>
  );
}
