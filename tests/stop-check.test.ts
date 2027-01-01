import assert from "node:assert/strict";
import { existsSync, rmSync, utimesSync } from "node:fs";
import { join } from "node:path";
import { type TestContext, test } from "vitest";
import { Scratch, template } from "./support.ts";

const hook = join(template, ".claude/hooks/stop-check.sh");

// A repository whose `make` is a fake that exits and prints as the test says, and
// whose tools are installed.
function setup(t: TestContext) {
  const s = new Scratch(t);
  const make = join(s.bin, "make");
  const gate = (status: number, output = "") => s.fake(make, status, output);
  const installed = `${make}.installed`;
  gate(0);
  s.fake(installed);
  s.write("a.txt", "a");
  s.git("add", "a.txt");
  return {
    s,
    gate,
    /** Sets how the check for the tools exits, and what it prints. */
    setInstalled: (status: number, output = "") =>
      s.fake(installed, status, output),
    runs: () => s.runs(make).filter((run) => run !== "make installed"),
    stop: (active = false) =>
      s.run(hook, [], {
        env: { CLAUDE_PROJECT_DIR: s.dir },
        input: JSON.stringify({ stop_hook_active: active }),
      }),
  };
}

test("a tree that passed is not checked again until it changes", (t) => {
  const { s, runs, stop } = setup(t);
  assert.equal(stop().status, 0);
  assert.equal(stop().status, 0);
  assert.deepEqual(runs(), ["make -k check"]);

  s.write("a.txt", "b");
  stop();
  assert.equal(runs().length, 2, "after an edit");
  s.write("untracked.txt", "c");
  stop();
  assert.equal(runs().length, 3, "after a new file");
});

test("a repository without an index is checked and cached", (t) => {
  const { s, runs, stop } = setup(t);
  s.run("rm", [".git/index"]);
  assert.equal(stop().status, 0);
  assert.equal(stop().status, 0);
  assert.equal(runs().length, 1);
});

test("a failure blocks once per tree", (t) => {
  const { s, gate, runs, stop } = setup(t);
  gate(1, "a link is broken\n");
  const first = stop();
  assert.equal(first.status, 2);
  assert.match(first.stderr, /make check failed[^]*a link is broken/);

  assert.equal(stop(true).status, 0, "the same tree again");
  assert.equal(runs().length, 1);
  s.write("a.txt", "still wrong");
  assert.equal(stop(true).status, 2, "after an edit");
});

// CLAUDE_PROJECT_DIR stays at the main checkout, and the hook's input says where
// Claude is.
test("the worktree that Claude is in is checked", (t) => {
  const { s } = setup(t);
  s.git("commit", "--quiet", "-m", "chore: start");
  s.git("worktree", "add", "--quiet", "../linked");
  s.write("../linked/sub/b.txt", "b");
  s.write("../other/c.txt", "c");
  s.git("init", "--quiet", "../other");
  const make = join(s.bin, "make");
  rmSync(make);
  s.script(make, 'pwd >>"$0.runs"');

  for (const cwd of ["../linked", "../linked/sub", "../other", "../missing"])
    s.run(hook, [], {
      env: { CLAUDE_PROJECT_DIR: s.dir },
      input: JSON.stringify({ cwd: join(s.dir, cwd), stop_hook_active: false }),
    });
  // The second and the fourth find a tree that has passed.
  assert.deepEqual(s.runs(make), [join(s.dir, "../linked"), s.dir]);
});

// The tools are ignored by git, so the tree stays the same.
test("a failure for lack of tools does not count once they are there", (t) => {
  const { s, gate, runs, stop } = setup(t);
  s.write(".gitignore", "/bin\n/node_modules\n");
  gate(1, "the tools are not installed\n");
  assert.equal(stop().status, 2);
  s.write("node_modules/.pins", "installed");
  gate(1, "a test failed\n");
  assert.equal(stop().status, 2);
  assert.equal(runs().length, 2);
});

// Claude may not install tools, so it must not be asked to fix this.
test("missing tools are left to the user", (t) => {
  const { s, gate, setInstalled, stop } = setup(t);
  gate(2, "bin/shfmt is not installed.\n");
  setInstalled(2, "The maintainer runs: make setup\n");
  const got = stop();
  assert.equal(got.status, 2);
  assert.match(got.stderr, /Nothing was checked[^]*the user[^]*make setup/);
  assert.match(got.stderr, /bin\/shfmt is not installed/);
  assert.doesNotMatch(got.stderr, /Fix the cause/);
  assert.equal(stop(true).status, 0, "once per tree");

  setInstalled(0);
  s.write("a.txt", "b");
  assert.match(stop().stderr, /^make check failed\. Fix the cause/);

  // Claude can break the Makefile, and then has to mend it.
  setInstalled(2, "project.mk:2: *** missing separator.  Stop.\n");
  s.write("a.txt", "c");
  assert.match(stop().stderr, /^make check failed\. Fix the cause/);
});

// With stdout blank and "No such file" on stderr, Claude Code takes the hook
// for missing and lets Claude stop.
test("a failure is not mistaken for a missing hook", (t) => {
  const { gate, stop } = setup(t);
  gate(2, "dist/index.html: No such file or directory\n");
  const got = stop();
  assert.equal(got.status, 2);
  assert.notEqual(got.stdout.trim(), "");
});

// With the real make on PATH, whose -k and messages the hook relies on. The first
// check to fail is no longer at the end of the output.
test("every check that failed is named, even in long output", (t) => {
  const { s, stop } = setup(t);
  rmSync(join(s.bin, "make"));
  s.write(
    "Makefile",
    "check: first passes last\n" +
      "installed:\n" +
      "first:\n\t@seq 100; exit 1\n" +
      "passes:\n\t@seq 100\n" +
      "last:\n\t@seq 100; exit 1\n",
  );
  const { status, stderr } = stop();
  assert.equal(status, 2);
  for (const name of ["first", "last"])
    assert.match(stderr, new RegExp(`make: \\*\\*\\* \\[.*${name}\\]`));
});

// Two sessions can stop in one checkout at once. If they shared a throwaway
// index, one could hash the other's copy, without the edits, and find a tree
// that already passed. The fake git runs a second session just before the
// first writes its tree, and stops that one after it has copied the index.
test("another session stopping at once does not hide an edit", (t) => {
  const { s, gate, stop } = setup(t);
  assert.equal(stop().status, 0);

  const git = s.run("sh", ["-c", "command -v git"]).stdout.trim();
  const reached = join(s.bin, "reached");
  s.script(
    join(s.bin, "git"),
    `case "$SECOND$1" in
write-tree) echo '{}' | SECOND=second- "${hook}" ;;
second-add) echo >"${reached}"; exit 1 ;;
esac
exec "${git}" "$@"`,
  );
  s.write("a.txt", "broken");
  gate(1, "a test failed\n");
  assert.equal(stop().status, 2);
  assert.ok(existsSync(reached), "the second session copied the index");
});

// Git rereads a file whose size and time still match only if the file is not
// older than the index, so a copy of the index dated now would hide an edit
// made in the same second as the last `git add`.
test("an edit in the same second as the last git add is seen", (t) => {
  const { s, gate, stop } = setup(t);
  const at = Math.floor(Date.now() / 1000) - 3600;
  const setTime = (path: string) => utimesSync(join(s.dir, path), at, at);
  // A test cannot set a file's change time, so git is told to ignore it.
  s.write("../.gitconfig", "[core]\n\ttrustctime = false\n");
  setTime("a.txt");
  s.git("add", "a.txt");
  setTime(".git/index");
  assert.equal(stop().status, 0);

  s.write("a.txt", "b");
  setTime("a.txt");
  gate(1);
  assert.equal(stop().status, 2);
});

test("the real index is left as it was", (t) => {
  const { s, stop } = setup(t);
  s.write("a.txt", "unstaged");
  s.write("untracked.txt", "u");
  const before = s.git("status", "--porcelain");
  stop();
  assert.equal(s.git("status", "--porcelain"), before);
});

test("without a hash nothing is cached, and Claude is not trapped", (t) => {
  const { s, gate, runs, stop } = setup(t);
  s.write(".git/index", "not an index");
  stop();
  stop();
  assert.equal(runs().length, 2);

  gate(1);
  assert.equal(stop().status, 2);
  assert.equal(stop(true).status, 0);
});

test("a missing repository is reported once, not passed over", (t) => {
  const s = new Scratch(t);
  const stop = (active: boolean) =>
    s.run(hook, [], {
      env: { CLAUDE_PROJECT_DIR: join(s.dir, "missing") },
      input: JSON.stringify({ stop_hook_active: active }),
    });
  assert.equal(stop(false).status, 2);
  assert.equal(stop(true).status, 0);
});
