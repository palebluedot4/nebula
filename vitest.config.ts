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
    // Most tests run a real tool in a real project. On a CI runner without a
    // cache Go first compiles its standard library, which slows the tests beside
    // it too: one test took 94 seconds.
    testTimeout: 300_000,
  },
});
