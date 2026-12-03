// Builds /public/avatar-pixel.png from /public/profile.jpeg: a 48×48 downsample with a
// 16-colour-ish posterise, shown at 96px with image-rendering: pixelated in Pixel mode.
// Run: node scripts/make-pixel-avatar.mjs
import sharp from "sharp";

const SIZE = 48;
const src = sharp("public/profile.jpeg");
const meta = await src.metadata();
const side = Math.min(meta.width, meta.height);
await src
  .extract({ left: Math.round((meta.width - side) / 2), top: 0, width: side, height: side })
  .resize(SIZE, SIZE, { kernel: "cubic" })
  .png({ palette: true, colours: 24, dither: 0 })
  .toFile("public/avatar-pixel.png");
console.log("wrote public/avatar-pixel.png");
