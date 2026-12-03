import { notFound } from "next/navigation";

// Unknown paths (rewritten by the proxy to /{mode}/…) render the mode-aware 404.
export default function CatchAll() {
  notFound();
}
