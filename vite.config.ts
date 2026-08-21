import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function githubPagesBase() {
  if (process.env.BASE_PATH) return process.env.BASE_PATH;

  const repository = process.env.GITHUB_REPOSITORY?.split("/").pop();
  const owner = process.env.GITHUB_REPOSITORY_OWNER;

  if (process.env.GITHUB_ACTIONS === "true" && repository && owner) {
    return repository.toLowerCase() === `${owner.toLowerCase()}.github.io`
      ? "/"
      : `/${repository}/`;
  }

  return "/";
}

export default defineConfig({
  base: githubPagesBase(),
  plugins: [react()],
  build: {
    target: "es2022",
    sourcemap: true,
    // Three.js and the OBJ viewer intentionally ship in the first interactive chunk.
    // The resulting bundle is about 213 kB gzip, so the default raw-size warning is too strict here.
    chunkSizeWarningLimit: 850,
  },
});
