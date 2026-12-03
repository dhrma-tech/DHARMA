export type PaletteAction =
  | { type: "nav"; href: string }
  | { type: "external"; href: string }
  | { type: "copy"; text: string; toast: string }
  | { type: "theme" }
  | { type: "mode" }
  | { type: "season"; value: "auto" | "spring" | "summer" | "autumn" | "winter" };

export interface PaletteItem {
  id: string;
  group: "Pages" | "Projects" | "Actions" | "Sakura" | "Elsewhere";
  /** Only offered in this mode (e.g. seasons in Sakura). */
  onlyMode?: "ink" | "sakura";
  label: string;
  /** Right-aligned hint, e.g. a key or a summary. */
  hint?: string;
  keywords?: string;
  action: PaletteAction;
}

/** Case-insensitive subsequence match over label + keywords; lower score = better. */
export function scoreItem(item: PaletteItem, query: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const hay = `${item.label} ${item.keywords ?? ""} ${item.group}`.toLowerCase();
  const direct = hay.indexOf(q);
  if (direct !== -1) return direct;
  let pos = 0;
  let gaps = 0;
  for (const ch of q) {
    const at = hay.indexOf(ch, pos);
    if (at === -1) return null;
    gaps += at - pos;
    pos = at + 1;
  }
  return 100 + gaps;
}
