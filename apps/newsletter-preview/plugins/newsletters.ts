import fs from "fs";
import path from "path";
import type { Plugin } from "vite";

const NEWSLETTERS_DIR = path.resolve(import.meta.dirname, "../../../content/newsletters");

export function newslettersPlugin(): Plugin {
  const virtualModuleId = "virtual:newsletters";
  const resolvedVirtualModuleId = "\0" + virtualModuleId;

  return {
    name: "newsletters",
    resolveId(id) {
      if (id === virtualModuleId) {
        return resolvedVirtualModuleId;
      }
      return undefined;
    },
    load(id) {
      if (id === resolvedVirtualModuleId) {
        if (!fs.existsSync(NEWSLETTERS_DIR)) {
          return "export const newsletters = []";
        }

        const files = fs
          .readdirSync(NEWSLETTERS_DIR)
          .filter((f) => f.endsWith(".md"))
          .toSorted();

        const newsletters = files.map((file) => {
          const slug = file.replace(/\.md$/, "");
          const content = fs.readFileSync(path.join(NEWSLETTERS_DIR, file), "utf-8");
          return { slug, content };
        });

        return `export const newsletters = ${JSON.stringify(newsletters)}`;
      }
      return undefined;
    },
    configureServer(server) {
      server.watcher.add(NEWSLETTERS_DIR);

      const handleChange = (filePath: string) => {
        const resolved = path.resolve(filePath);
        if (!resolved.startsWith(`${NEWSLETTERS_DIR}${path.sep}`) || !resolved.endsWith(".md")) {
          return;
        }
        const mod = server.moduleGraph.getModuleById(resolvedVirtualModuleId);
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: "full-reload" });
      };

      server.watcher.on("add", handleChange);
      server.watcher.on("change", handleChange);
      server.watcher.on("unlink", handleChange);
    },
  };
}
