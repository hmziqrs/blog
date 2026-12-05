import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dir, "..");
const logos = path.join(root, "vendor/brand/assets/logos/exports/blog");
const publicDir = path.join(root, "apps/web/public");

const pack = [
  "favicon.svg",
  "favicon.ico",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "maskable-512.png",
  "site.webmanifest",
];

for (const file of pack) copyFileSync(path.join(logos, file), path.join(publicDir, file));

// The kit's manifest names the app after its roster entry ("Blog"); the
// blog keeps its own name on home screens.
const manifestPath = path.join(publicDir, "site.webmanifest");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
writeFileSync(
  manifestPath,
  `${JSON.stringify({ ...manifest, name: "Hmziq blog", short_name: "Hmziq" }, null, 2)}\n`,
);

const tile = "#FAFAFA";
const ink = "#0A0A0A";
const dark = readFileSync(path.join(logos, "favicon.svg"), "utf8");
if (!dark.includes(`fill="${tile}"`) || !dark.includes(`fill="${ink}"`)) {
  throw new Error(
    `favicon.svg no longer uses ${tile} / ${ink}; update the light swap in ${path.relative(root, import.meta.path)}`,
  );
}
const light = dark
  .replaceAll(`fill="${tile}"`, 'fill="__TILE__"')
  .replaceAll(`fill="${ink}"`, `fill="${tile}"`)
  .replaceAll('fill="__TILE__"', `fill="${ink}"`);
writeFileSync(path.join(publicDir, "favicon-light.svg"), light);

console.log(`brand assets: ${pack.length + 1} files into ${path.relative(root, publicDir)}`);
