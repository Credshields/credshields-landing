import react from "@astrojs/react";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://credshields.github.io",
  base: "/credshields-landing",
  integrations: [react()],
  vite: {
    resolve: {
      dedupe: ["three"],
    },
  },
});
