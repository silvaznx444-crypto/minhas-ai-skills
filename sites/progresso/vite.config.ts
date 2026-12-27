import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { zipDoWidget } from "./local/zip.ts";

export default defineConfig({
  plugins: [react(), {
    name: "widget",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "widget/PROGRESSO.zip", source: zipDoWidget() });
    },
  }],
});
