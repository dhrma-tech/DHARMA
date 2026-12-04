import { getSnapshotProfile } from "@/lib/data/profile";
import { OG_SIZE, renderOgImage } from "@/lib/og";

const site = getSnapshotProfile();

export const runtime = "edge";
export const alt = `${site.name} — ${site.role}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({ title: site.name, subtitle: site.positioning });
}
