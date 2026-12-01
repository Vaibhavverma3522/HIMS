import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const workspaceDirectory = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: resolve(workspaceDirectory, "app"),
  plugins: [react()],
  build: {
    outDir: resolve(workspaceDirectory, "dist"),
    emptyOutDir: true
  }
});
