import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import type { AstroIntegration } from "astro";

const PRELOADS = [
  { asset: /^BaseLayout\.[^.]+\.css$/, attributes: "as=style" },
  { asset: /^onest-latin-wght-normal\.[^.]+\.woff2$/, attributes: "as=font; type=font/woff2; crossorigin" },
];

export function withPreloads(headers: string, assets: readonly string[]): string {
  const links = PRELOADS.map(({ asset, attributes }) => {
    const name = assets.find((candidate) => asset.test(candidate));
    if (!name) throw new Error(`No built asset matches ${asset}, so its preload header cannot be written`);
    return `  Link: </_astro/${name}>; rel=preload; ${attributes}\n`;
  });
  if (!headers.startsWith("/*\n")) throw new Error("_headers must start with the /* rule");
  return `/*\n${links.join("")}${headers.slice("/*\n".length)}`;
}

export function preloadHeaders(): AstroIntegration {
  return {
    name: "preload-headers",
    hooks: {
      "astro:build:done"({ dir }) {
        const file = new URL("_headers", dir);
        writeFileSync(file, withPreloads(readFileSync(file, "utf8"), readdirSync(new URL("_astro/", dir))));
      },
    },
  };
}
