/** Deterministic PRNG (same seed → same art on server, client and build scripts). */
export function makeRng(seed: number) {
  let s = seed % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}
