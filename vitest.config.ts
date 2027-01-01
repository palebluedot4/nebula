import { defineConfig } from "vitest/config";

export default defineConfig({
  // Not in node_modules, which the agent sandbox cannot write to.
  cacheDir: ".cache/vite",
  test: {
    fsModuleCachePath: ".cache/vitest",
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/render.ts",
    // A leftover .only would otherwise skip the other tests and still pass.
    allowOnly: false,
    // Most tests run a real tool in a real project.
    testTimeout: 60_000,
  },
});
