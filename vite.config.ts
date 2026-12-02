import { defineConfig } from "vitest/config"

export default defineConfig({
  build: { target: "es2023" },
  server: { port: 4178, strictPort: true },
  preview: { port: 4178, strictPort: true },
  test: { include: ["src/**/*.test.ts"] },
})
