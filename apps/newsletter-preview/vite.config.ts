import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { newslettersPlugin } from "./plugins/newsletters";

export default defineConfig({
  plugins: [react(), tailwindcss(), newslettersPlugin()],
  define: {
    "process.env.PUBLIC_SITE_URL": JSON.stringify(process.env.PUBLIC_SITE_URL ?? ""),
  },
  server: {
    port: 4322,
    open: true,
  },
  build: {
    outDir: "dist",
  },
});
