import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="page not-found">
      <p className="page-eyebrow">404</p>
      <h1 className="page-title">Page not found</h1>
      <p className="page-lede">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <p>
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
