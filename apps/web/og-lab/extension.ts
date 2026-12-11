import { fileURLToPath } from "node:url";
import type { BrandExtension } from "@hmziqrs/brand-astro/integration";
import { ogMaker } from "./maker-plugin.ts";

const here = (file: string) => fileURLToPath(new URL(file, import.meta.url));

const pages = [
  { pattern: "/og-lab/[...variant]", file: "lab.astro" },
  { pattern: "/og-cards/[...card]", file: "cards.astro" },
  { pattern: "/og-maker/[...maker]", file: "maker.astro" },
];

// why: the kit's source tracer does not follow relative imports between site files, so SignedCard is listed too.
const sources = [...pages.map((page) => page.file), "SignedCard.astro"];

export function ogLab(): BrandExtension {
  return {
    name: "og-lab",
    hooks: {
      "brand:setup"(context) {
        if (context.command !== "dev") return;
        for (const page of pages)
          context.injectRoute({ pattern: page.pattern, entrypoint: here(page.file), prerender: true });
        context.addVitePlugin(ogMaker());
        for (const file of sources) context.addSource(here(file));
      },
    },
  };
}
