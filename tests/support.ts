// What the tests share: a scratch repository, and a way to run a program in it
// by path, as its caller does, with an environment built from nothing. Git
// exports variables such as GIT_DIR to its hooks, and they must not leak in.

import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { text } from "node:stream/consumers";
import { inject, type TestContext } from "vitest";
import { goModules } from "./install-tools.ts";
import { readConfig } from "../template/scripts/harness/config.ts";
import { binaries, stamps } from "../template/scripts/harness/tools.ts";

/** This repository's own root. */
export const root = resolve(import.meta.dirname, "..");
/** The template's files, as they are in this repository. */
export const template = join(root, "template");
/** The pinned Node.js. */
export const node = join(root, "node_modules/.bin/node");

interface Result {
  status: number | null;
  stdout: string;
  stderr: string;
}

interface Options {
  env?: Record<string, string>;
  input?: string;
}

/** A repository in a directory of its own, removed after the test. */
export class Scratch {
  readonly dir: string;
  /** Fakes put here come first on PATH. */
  readonly bin: string;

  constructor(t: TestContext) {
    // Resolved, since macOS's temporary directory is behind a symlink.
    const base = realpathSync(mkdtempSync(join(tmpdir(), "nebula-")));
    // Retried, since go leaves a process behind that still writes to HOME.
    t.onTestFinished(() =>
      rmSync(base, { recursive: true, force: true, maxRetries: 5 }),
    );
    this.dir = join(base, "repo");
    this.bin = join(base, "bin");
    mkdirSync(this.dir);
    mkdirSync(this.bin);
    this.git("init", "--quiet", "--initial-branch=main");
  }

  /** Writes a file, at a path from the repository's root or an absolute one. */
  write(path: string, content: string): string {
    const file = resolve(this.dir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    return file;
  }

  read(path: string): string {
    return readFileSync(resolve(this.dir, path), "utf8");
  }

  /** Writes an executable shell script. */
  script(path: string, body: string): void {
    chmodSync(this.write(path, `#!/bin/sh\n${body}\n`), 0o755);
  }

  /**
   * Puts a fake tool at a path, and says how it exits and what it prints. Call
   * it again to change that.
   */
  fake(path: string, status = 0, output = ""): void {
    const file = this.write(`${path}.status`, String(status));
    this.write(`${path}.output`, output);
    const tool = file.slice(0, -".status".length);
    rmSync(tool, { force: true });
    symlinkSync(join(root, "tests/fake-tool.sh"), tool);
  }

  /** Returns the runs of a fake tool, each as its name and arguments. */
  runs(path: string): string[] {
    const file = resolve(this.dir, `${path}.runs`);
    return existsSync(file)
      ? readFileSync(file, "utf8").trimEnd().split("\n")
      : [];
  }

  #environment(): Record<string, string> {
    return {
      PATH: `${this.bin}:${process.env.PATH}`,
      HOME: dirname(this.dir),
      TMPDIR: dirname(this.dir),
      GIT_CONFIG_NOSYSTEM: "1",
      // Shared, or every test would compile the standard library.
      GOCACHE: join(root, ".cache/go-build"),
      GOMODCACHE: goModules,
      GOPROXY: "off",
      GIT_AUTHOR_NAME: "A U Thor",
      GIT_AUTHOR_EMAIL: "author@example.com",
      GIT_COMMITTER_NAME: "C O Mitter",
      GIT_COMMITTER_EMAIL: "committer@example.com",
    };
  }

  run(
    command: string,
    args: readonly string[] = [],
    options: Options = {},
  ): Result {
    const { status, stdout, stderr, error } = spawnSync(command, args, {
      cwd: this.dir,
      encoding: "utf8",
      input: options.input ?? "",
      env: { ...this.#environment(), ...options.env },
    });
    if (error) throw error;
    return { status, stdout, stderr };
  }

  /** Runs a program like run, but lets other tests go on meanwhile. */
  async start(command: string, args: readonly string[]): Promise<Result> {
    const child = spawn(command, args, {
      cwd: this.dir,
      env: this.#environment(),
      stdio: ["ignore", "pipe", "pipe"],
    });
    const [status, stdout, stderr] = await Promise.all([
      new Promise<number | null>((done, failed) => {
        child.on("close", done);
        child.on("error", failed);
      }),
      text(child.stdout),
      text(child.stderr),
    ]);
    return { status, stdout, stderr };
  }

  /** Runs git, which must succeed, and returns what it prints. */
  git(...args: string[]): string {
    const { status, stdout, stderr } = this.run("git", args);
    if (status !== 0) throw new Error(`git ${args.join(" ")}: ${stderr}`);
    return stdout.trim();
  }
}

/** The names of the files in tests/answers/. */
export const samples = readdirSync(join(root, "tests/answers")).map((file) =>
  basename(file, ".yml"),
);

/** Returns the directory of the project made from tests/answers/<name>.yml. */
export function rendered(name: string): string {
  return join(inject("rendered"), name);
}

/** Puts a link in a directory to each entry of another one. */
function link(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from))
    if (entry !== ".pins") symlinkSync(join(from, entry), join(to, entry));
}

/** Adds text at the end of a file. */
export function append(s: Scratch, path: string, added: string): void {
  s.write(path, s.read(path) + added);
}

/** Returns a copy of a sample, with this repository's tools in its place. */
export function sample(t: TestContext, name: string): Scratch {
  const s = new Scratch(t);
  cpSync(rendered(name), s.dir, { recursive: true });
  s.write("pnpm-lock.yaml", "");

  link(join(root, "node_modules"), join(s.dir, "node_modules"));
  if (existsSync(join(s.dir, "pyproject.toml"))) {
    s.write("uv.lock", "");
    const [venv, its] = [join(root, ".venv"), join(s.dir, ".venv")];
    const packages = "lib/python3.15/site-packages";
    link(join(venv, "bin"), join(its, "bin"));
    link(join(venv, packages), join(its, packages));
    cpSync(join(venv, "pyvenv.cfg"), join(its, "pyvenv.cfg"));
    // As `uv sync` installs the project itself.
    s.write(join(its, packages, "sample.pth"), join(s.dir, "src"));
  }
  mkdirSync(join(s.dir, "bin"));
  const pinned = binaries(
    readConfig(join(s.dir, "scripts/harness")),
    `${process.platform}-${process.arch}`,
  );
  for (const { name: tool } of pinned)
    symlinkSync(join(root, "bin", tool), join(s.dir, "bin", tool));
  for (const [file, content] of Object.entries(stamps(s.dir, pinned)))
    writeFileSync(file, content);
  return s;
}
