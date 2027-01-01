// Installs what the samples need and this repository does not: release
// binaries, and the Go modules of the sample with a database. `make tools`
// runs it.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { readConfig } from "../template/scripts/harness/config.ts";
import {
  binaries,
  install,
  sha256,
} from "../template/scripts/harness/tools.ts";

const root = resolve(import.meta.dirname, "..");
const stamp = join(root, "bin/.pins-of-samples");

const platform = `${process.platform}-${process.arch}`;
const config = readConfig(join(root, "scripts/harness"));
const own = new Set(binaries(config, platform).map(({ name }) => name));
const extra = binaries(
  {
    ...config,
    languages: ["go", "python", "typescript", "terraform"],
    postgres: true,
  },
  platform,
).filter(({ name }) => !own.has(name));
const goSum = readFileSync(join(root, "template/go.sum"), "utf8");
const pins = sha256(JSON.stringify(extra) + goSum);
const bin = join(root, "bin");
/** Where the samples' Go modules are: beside bin/, a link in a linked worktree. */
export const goModules = join(
  existsSync(bin) ? dirname(realpathSync(bin)) : root,
  ".cache/go-mod",
);

/** Says whether all of it is installed, as the template pins it. */
export function areInstalled(): boolean {
  return existsSync(stamp) && readFileSync(stamp, "utf8") === pins;
}

function downloadModules(): void {
  const dir = mkdtempSync(join(tmpdir(), "modules-"));
  try {
    execFileSync(join(root, ".venv/bin/copier"), [
      "copy",
      "--quiet",
      "--defaults",
      "--vcs-ref=HEAD",
      "--data-file",
      join(root, "tests/answers/postgres.yml"),
      root,
      dir,
    ]);
    // As the project's own `make tools` does.
    for (const args of [["download"], ["tidy", "-diff"]])
      execFileSync("go", ["mod", ...args], {
        cwd: dir,
        // Without -modcacherw nobody could delete .cache.
        env: { ...process.env, GOMODCACHE: goModules, GOFLAGS: "-modcacherw" },
        stdio: "inherit",
      });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (import.meta.main && !areInstalled()) {
  await Promise.all(extra.map((binary) => install(root, binary)));
  downloadModules();
  writeFileSync(stamp, pins);
}
