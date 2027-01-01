import assert from "node:assert/strict";
import { symlinkSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "vitest";
import { Scratch, template } from "./support.ts";

const script = join(template, "scripts/harness/on-files.sh");

// A repository with some files, one of them in the index.
function setup(t: TestContext) {
  const s = new Scratch(t);
  s.write("docs/a b.md", "");
  s.git("add", "-A");
  s.write("-c [d] 中.md", "");
  s.write("e.sh", "");
  return s;
}
// Prints each argument on a line of its own.
const print = ["--", "printf", "%s\\n"];

test("lists what git tracks or would track, whatever its name", (t) => {
  const s = setup(t);
  const got = s.run(script, ["*.md", ...print]);
  assert.equal(got.status, 0, got.stderr);
  assert.deepEqual(got.stdout.trim().split("\n").toSorted(), [
    "./-c [d] 中.md",
    "./docs/a b.md",
  ]);
  assert.equal(s.run(script, print).stdout.split("\n").length, 4);
});

test("leaves out what is ignored, a symlink or gone", (t) => {
  const s = setup(t);
  s.write(".git/info/exclude", "/e.sh\n");
  symlinkSync("e.sh", join(s.dir, "link"));
  s.run("rm", ["-r", "--", "docs", "-c [d] 中.md"]);
  // A file where the index has a directory.
  s.write("docs", "");
  assert.equal(s.run(script, ["--prefix=:", ...print]).stdout, ":docs\n");
});

test("no file is nothing to do", (t) => {
  const got = setup(t).run(script, ["*.go", "--", "false"]);
  assert.equal(got.status, 0, got.stderr);
});

test("--each runs the tool once for each file", (t) => {
  const got = setup(t).run(script, ["--each", "*.md", "--", "echo", "one"]);
  assert.equal(got.stdout.match(/^one /gm)?.length, 2);
});

test("fails if the tool does, or git, or without a tool", (t) => {
  const s = setup(t);
  assert.notEqual(s.run(script, ["--", "false"]).status, 0);
  assert.equal(s.run(script, ["*.md", "--"]).status, 2);
  s.run("rm", ["-r", ".git"]);
  assert.notEqual(s.run(script, print).status, 0);
});

test("takes more files than fit on a command line", (t) => {
  const s = setup(t);
  const name = "x".repeat(200);
  s.run("bash", [
    "-c",
    `mkdir many; for i in {1..9000}; do : >many/${name}$i; done`,
  ]);
  const got = s.run(script, ["many", "--", "sh", "-c", "echo $#", "sh"]);
  assert.equal(got.status, 0, got.stderr);
  const counts = got.stdout.trim().split("\n").map(Number);
  assert.equal(
    counts.reduce((sum, count) => sum + count, 0),
    9000,
  );
});
