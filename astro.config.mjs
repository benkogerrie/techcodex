import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://techcodex.org",
  trailingSlash: "never",
  output: "static",
  build: {
    format: "file",
    inlineStylesheets: "always",
  },
  vite: {
    server: {
      allowedHosts: true,
    },
  },
});
