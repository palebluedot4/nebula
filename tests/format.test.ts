import assert from "node:assert/strict";
import { rmSync, symlinkSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { type TestContext, test } from "vitest";
import { node, rendered, sample, Scratch } from "./support.ts";

const tools = [
  "node_modules/.bin/prettier",
  "node_modules/.bin/markdownlint-cli2",
  "node_modules/.bin/oxlint",
  "bin/shfmt",
  "bin/shellcheck",
  "bin/golangci-lint",
  ".venv/bin/ruff",
  "bin/terraform",
];

// A project whose tools are fakes, with the hook of a sample.
function setup(t: TestContext, name = "all") {
  const s = new Scratch(t);
  for (const tool of tools) s.fake(tool);
  s.write(".gitignore", "/dist/\n");
  const hook = (input: string) =>
    s.run(node, [join(rendered(name), ".claude/hooks/format.ts")], {
      env: { CLAUDE_PROJECT_DIR: s.dir },
      input,
    });
  return {
    s,
    hook,
    edit: (file: string) =>
      hook(JSON.stringify({ tool_input: { file_path: file } })),
    /** The tools that ran, each on the given file. */
    ran: (file: string) =>
      tools
        .filter((tool) => s.runs(tool).some((run) => run.endsWith(` ${file}`)))
        .map((tool) => basename(tool)),
    ranAny: () => tools.some((tool) => s.runs(tool).length > 0),
  };
}

const kinds: Record<string, string[]> = {
  "AGENTS.md": ["prettier", "markdownlint-cli2"],
  "docs/a.md": ["prettier", "markdownlint-cli2"],
  "docs/中文 筆記.md": ["prettier", "markdownlint-cli2"],
  ".claude/skills/a/SKILL.md": ["prettier"],
  ".claude/skills/a/evals/b/files/a.go": [],
  "src/a.tsx": ["prettier", "oxlint"],
  "a.css": ["prettier"],
  "a.json": ["prettier"],
  "scripts/a.sh": ["shfmt", "shellcheck"],
  ".githooks/commit-msg": ["shfmt", "shellcheck"],
  "internal/a.go": ["golangci-lint"],
  "src/a.py": ["ruff"],
  "infra/a.tf": ["terraform"],
  "infra/tests/a.tftest.hcl": ["terraform"],
  "a.txt": [],
};
for (const [path, expected] of Object.entries(kinds))
  test(`${path} goes through ${expected.join(", ") || "nothing"}`, (t) => {
    const { s, edit, ran } = setup(t);
    const file = s.write(path, "x");
    const got = edit(file);
    assert.equal(got.status, 0, got.stderr);
    assert.deepEqual(ran(file), expected);
  });

test("a language that the project does not have is not asked for", (t) => {
  const { s, edit, ran } = setup(t, "plain");
  const file = s.write("a.ts", "x");
  assert.equal(edit(file).status, 0);
  assert.deepEqual(ran(file), ["prettier"]);
  const go = s.write("a.go", "x");
  assert.equal(edit(go).status, 0);
  assert.deepEqual(ran(go), []);
});

// The edit that adds an import often comes before the one that uses it.
test("an import that nothing uses yet is kept", (t) => {
  const s = sample(t, "all");
  const files = {
    "src/a.py": '"""A."""\n\nimport json\n',
    "internal/a/a.go": '// Package a is.\npackage a\n\nimport "fmt"\n',
  };
  for (const [path, content] of Object.entries(files)) {
    const got = s.run(node, [join(s.dir, ".claude/hooks/format.ts")], {
      env: { CLAUDE_PROJECT_DIR: s.dir },
      input: JSON.stringify({
        tool_input: { file_path: s.write(path, content) },
      }),
    });
    assert.equal(got.status, 0, got.stderr);
    assert.equal(s.read(path), content);
  }
});

// Git ignores the worktrees that Claude Code makes, so from the main checkout
// their files look like ones to leave alone.
test("a file in a linked worktree is formatted by its rules", (t) => {
  const { s, edit, ran } = setup(t);
  s.write(".gitignore", "/dist/\n.claude/worktrees/\n/node_modules\n");
  s.git("add", ".gitignore");
  s.git("commit", "--quiet", "-m", "chore: start");
  const worktree = ".claude/worktrees/a";
  s.git("worktree", "add", "--quiet", worktree);
  symlinkSync(
    join(s.dir, "node_modules"),
    join(s.dir, worktree, "node_modules"),
  );
  const file = s.write(`${worktree}/src/a.ts`, "x");
  assert.equal(edit(file).status, 0);
  assert.deepEqual(ran(file), ["prettier", "oxlint"]);
  const ignored = s.write(`${worktree}/dist/a.ts`, "x");
  assert.equal(edit(ignored).status, 0);
  assert.deepEqual(ran(ignored), []);
});

test("a symlink leads to its file", (t) => {
  const { s, edit, ran } = setup(t);
  const file = s.write("AGENTS.md", "x");
  symlinkSync("AGENTS.md", join(s.dir, "CLAUDE.md"));
  assert.equal(edit(join(s.dir, "CLAUDE.md")).status, 0);
  assert.deepEqual(ran(file), ["prettier", "markdownlint-cli2"]);
});

test("files outside the project, ignored or missing are left alone", (t) => {
  const { s, edit, ranAny } = setup(t);
  const outside = s.write(join(dirname(s.dir), "outside/a.json"), "{}");
  symlinkSync(dirname(outside), join(s.dir, "link"));
  const files = [
    outside,
    `${s.dir}/../outside/a.json`,
    `${s.dir}/link/a.json`,
    s.write("dist/a.json", "{}"),
    `${s.dir}/missing.json`,
  ];
  for (const file of files) assert.equal(edit(file).status, 0, file);
  assert.equal(ranAny(), false);
});

// A project can hold another one's files, as this repository does.
test("a nested configuration does not count", (t) => {
  const s = sample(t, "react");
  s.write("nested/.oxlintrc.json", '{ "extends": ["./missing.json"] }');
  const got = s.run(node, [join(s.dir, ".claude/hooks/format.ts")], {
    env: { CLAUDE_PROJECT_DIR: s.dir },
    input: JSON.stringify({
      tool_input: {
        file_path: s.write("nested/a.ts", "export const a = 1;\n"),
      },
    }),
  });
  assert.equal(got.status, 0, got.stderr);
});

test("what a tool reports reaches Claude", (t) => {
  const { s, edit } = setup(t);
  s.fake("node_modules/.bin/oxlint", 1, "unused variable");
  const got = edit(s.write("src/a.ts", "x"));
  assert.equal(got.status, 2);
  assert.match(got.stderr, /src\/a\.ts[^]*unused variable/);
});

test("a missing tool is named, with who installs it", (t) => {
  const { s, edit } = setup(t);
  rmSync(join(s.dir, "bin/shfmt"));
  const got = edit(s.write("a.sh", "x"));
  assert.equal(got.status, 2);
  assert.match(got.stderr, /bin\/shfmt is not installed.*make setup/);
});

test("input that names no file is reported, not passed over", (t) => {
  const { hook } = setup(t);
  for (const input of ["", "null", "{}", '{"tool_input":{"file_path":1}}']) {
    const got = hook(input);
    assert.equal(got.status, 2, input);
    assert.match(got.stderr, /cannot read which file/, input);
  }
});
