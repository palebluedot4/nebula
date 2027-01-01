// Vitest runs this once before the tests: it makes one project from each file
// in tests/answers/, and the tests work on copies of them.

import { execFile } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { promisify } from "node:util";
import type { TestProject } from "vitest/node";
import { areInstalled } from "./install-tools.ts";

declare module "vitest" {
  export interface ProvidedContext {
    /** Holds template/, a copy of the template, and a directory per sample. */
    rendered: string;
  }
}

const root = resolve(import.meta.dirname, "..");
const answers = join(root, "tests/answers");

let rendered = "";

/** Makes the projects. */
export async function setup(project: TestProject): Promise<void> {
  if (!areInstalled())
    throw new Error("The samples' tools are not installed: make tools");
  rendered = realpathSync(mkdtempSync(join(tmpdir(), "rendered-")));
  // Without .git, so that Copier takes the files as they are now.
  const template = join(rendered, "template");
  for (const path of ["copier.yml", "includes", "template"])
    cpSync(join(root, path), join(template, path), { recursive: true });

  const run = promisify(execFile);
  await Promise.all(
    readdirSync(answers).map((file) =>
      run(join(root, ".venv/bin/copier"), [
        "copy",
        "--quiet",
        "--defaults",
        "--data-file",
        join(answers, file),
        template,
        join(rendered, basename(file, ".yml")),
      ]),
    ),
  );
  project.provide("rendered", rendered);
}

/** Removes them. */
export function teardown(): void {
  rmSync(rendered, { recursive: true, force: true });
}
