/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
  },
  build: {
    lib: {
      entry: "src/worker.ts",
      name: "WebWorkerDb",
      formats: ["iife"],
      fileName: () => "web.worker.db.js",
    },
  },
});
