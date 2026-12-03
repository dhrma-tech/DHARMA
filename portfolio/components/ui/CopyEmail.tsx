"use client";

import { showToast } from "./Toaster";

export default function CopyEmail({ email, className }: { email: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        navigator.clipboard?.writeText(email).then(
          () => showToast("Email copied"),
          () => showToast(`Copy failed. Email: ${email}`)
        )
      }
    >
      Copy email
    </button>
  );
}
