import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/Largo/",
  plugins: [react()],
  build: { outDir: "pages-dist", emptyOutDir: true },
});
