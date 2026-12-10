import { defineConfig } from "vite";

export default defineConfig({
  root: ".",
  // Relative base so the site works under a sub-path (GitHub Pages: /WorldMaker/)
  base: "./",
  build: {
    outDir: "dist",
    // The browsers the site was built for under Vite 5 (its "modules" default). Vite 8's own default is
    // 'baseline-widely-available' (Safari 16.4, Chrome 111), which would quietly drop older browsers that
    // open the site today — a tooling upgrade should not decide that. CSS follows it (Lightning CSS keeps
    // `max-width:` media queries instead of the range syntax Safari 14 does not read).
    target: ["es2020", "edge88", "firefox78", "chrome87", "safari14"],
    rolldownOptions: {
      input: {
        main: "index.html",
        map: "map.html",
      },
    },
  },
});
