import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const source = "public/images/football-reforged-app-icon.png";
const background = "#0B1428";
await mkdir("public/icons", { recursive: true });
for (const size of [180, 192, 512]) {
  await sharp(source)
    .resize(size, size)
    .flatten({ background })
    .png()
    .toFile(`public/icons/mascot-${size}.png`);
  if (size === 180) continue;
  // Keep the circular badge inside the maskable icon's central safe circle.
  const pad = Math.ceil(size * 0.12);
  await sharp(source)
    .resize(size - 2 * pad, size - 2 * pad)
    .flatten({ background })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background })
    .png()
    .toFile(`public/icons/maskable-${size}.png`);
}
