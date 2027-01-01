import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // Not in node_modules, which the agent sandbox cannot write to.
  cacheDir: ".cache/vite",
  test: {
    fsModuleCachePath: ".cache/vitest",
    include: ["src/**/*.test.{ts,tsx}"],
    // A leftover .only would otherwise skip the other tests and still pass.
    allowOnly: false,
  },
});
