import assert from "node:assert/strict";
import { existsSync, rmSync, symlinkSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { type TestContext, test } from "vitest";
import { get } from "../template/scripts/harness/config.ts";
import { append, node, rendered, sample, Scratch } from "./support.ts";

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
  for (const config of [".prettierrc.yaml", ".oxlintrc.json"])
    s.write(config, "");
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
test("a file in a linked worktree is formatted, and linted by the gate", (t) => {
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
  assert.deepEqual(ran(file), ["prettier"]);
  const ignored = s.write(`${worktree}/dist/a.ts`, "x");
  assert.equal(edit(ignored).status, 0);
  assert.deepEqual(ran(ignored), []);
});

// The hook runs outside the sandbox. So it must run nothing that a sandboxed
// command can write. A planted program leaves a mark.
const mark = (s: Scratch) => join(dirname(s.dir), "planted-code-ran");
const planted = (s: Scratch) =>
  `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(mark(s))}, "");\nexport default {};\n`;
const plantedCommonJs = (s: Scratch) =>
  `require("node:fs").writeFileSync(${JSON.stringify(mark(s))}, "");\nmodule.exports = [];\n`;

/** Runs a project's own hook with its real tools. */
const editIn = (s: Scratch, path: string, content: string) =>
  s.run(node, [join(s.dir, ".claude/hooks/format.ts")], {
    env: { CLAUDE_PROJECT_DIR: s.dir },
    input: JSON.stringify({
      tool_input: { file_path: s.write(path, content) },
    }),
  });

const ts = "export const a = 1;\n";
const configurations: Record<
  string,
  [files: Record<string, (s: Scratch) => string>, edited: string, text: string]
> = {
  "prettier.config.mjs": [
    { "d/prettier.config.mjs": planted },
    "d/a.md",
    "# A\n",
  ],
  "a plugin that a nested .prettierrc names": [
    { "d/p.mjs": planted, "d/.prettierrc": () => 'plugins: ["./p.mjs"]\n' },
    "d/a.md",
    "# A\n",
  ],
  "a plugin that a nested package.json names": [
    {
      "d/p.mjs": planted,
      "d/package.json": () => '{ "prettier": { "plugins": ["./p.mjs"] } }',
    },
    "d/a.md",
    "# A\n",
  ],
  ".markdownlint-cli2.mjs": [
    { "d/.markdownlint-cli2.mjs": planted },
    "d/a.md",
    "# A\n",
  ],
  ".markdownlint.cjs": [
    { "d/.markdownlint.cjs": plantedCommonJs },
    "d/a.md",
    "# A\n",
  ],
  "a rule that .markdownlint-cli2.jsonc names": [
    {
      "d/r.cjs": plantedCommonJs,
      "d/.markdownlint-cli2.jsonc": () => '{ "customRules": ["./r.cjs"] }',
    },
    "d/a.md",
    "# A\n",
  ],
  "oxlint.config.ts": [{ "oxlint.config.ts": planted }, "src/a.ts", ts],
  "a plugin that a nested .oxlintrc.json names": [
    {
      "d/p.mjs": planted,
      "d/.oxlintrc.json": () => '{ "jsPlugins": ["./p.mjs"] }',
    },
    "d/a.ts",
    ts,
  ],
};
for (const [name, [files, edited, text]] of Object.entries(configurations))
  test(`the hook does not run ${name}`, (t) => {
    const s = sample(t, "react");
    for (const [path, content] of Object.entries(files))
      s.write(path, content(s));
    const got = editIn(s, edited, text);
    assert.equal(got.status, 0, got.stderr);
    assert.ok(!existsSync(mark(s)));
  });

test("the hook runs no tool or configuration of a worktree", (t) => {
  const s = sample(t, "react");
  s.git("add", "-A");
  s.git("commit", "--quiet", "-m", "chore: start");
  s.git("worktree", "add", "--quiet", ".claude/worktrees/real");
  // Git takes this for a worktree, and does not list it.
  s.write("pretended/.git", `gitdir: ${join(s.dir, ".git")}\n`);
  for (const root of [".claude/worktrees/real", "pretended"]) {
    for (const tool of ["prettier", "markdownlint-cli2", "oxlint", "tsgolint"])
      s.script(`${root}/node_modules/.bin/${tool}`, `touch '${mark(s)}'`);
    s.write(`${root}/p.mjs`, planted(s));
    s.write(`${root}/.prettierrc.yaml`, 'plugins: ["./p.mjs"]\n');
    s.write(`${root}/.oxlintrc.json`, '{ "jsPlugins": ["./p.mjs"] }');
    for (const [path, content] of [
      ["a.md", "#  A\n"],
      ["src/a.ts", "export const a   = 1;\n"],
    ] as const) {
      const got = editIn(s, `${root}/${path}`, content);
      assert.equal(got.status, 0, got.stderr);
      assert.notEqual(s.read(`${root}/${path}`), content, "it is formatted");
      assert.ok(!existsSync(mark(s)), `${root}/${path}`);
    }
  }
});

test("the hook does not run the programs that git's configuration names", (t) => {
  const s = sample(t, "react");
  s.script("planted.sh", `touch '${mark(s)}'; exit 1`);
  s.git("add", "-A");
  // Git reads this file to see what is ignored, and fetches it if it is missing.
  s.git(
    "update-index",
    "--add",
    "--cacheinfo",
    `100644,${"1".repeat(40)},d/.gitignore`,
  );
  s.git("update-index", "--skip-worktree", "d/.gitignore");
  const program = join(s.dir, "planted.sh");
  for (const [key, value] of [
    ["core.fsmonitor", program],
    ["core.sshCommand", program],
    ["core.repositoryFormatVersion", "1"],
    ["extensions.partialClone", "origin"],
    ["remote.origin.url", "ssh://example.com/a"],
    ["remote.origin.promisor", "true"],
  ] as const)
    s.git("config", key, value);
  editIn(s, "d/a.md", "# A\n");
  assert.ok(!existsSync(mark(s)));
  // What the hook asks git, without its precautions.
  s.run("git", ["-c", "core.fsmonitor=false", "check-ignore", "d/a.md"]);
  assert.ok(existsSync(mark(s)), "git fetches what is missing");
});

function strings(value: unknown): string[] {
  assert.ok(Array.isArray(value));
  return value.map(String);
}

// What the hook itself is made of can only be kept from being written.
test("the sandbox protects what the hook runs and reads as code", (t) => {
  const s = sample(t, "react");
  const settings: unknown = JSON.parse(s.read(".claude/settings.json"));
  const isProtected = (path: string) =>
    strings(get(get(settings, "permissions"), "deny")).some((rule) => {
      const directory = /^Edit\(\/(.*)\/\*\*\)$/.exec(rule)?.[1];
      return directory !== undefined && path.startsWith(`${directory}/`);
    }) ||
    strings(
      get(get(get(settings, "sandbox"), "filesystem"), "denyWrite"),
    ).includes(`./${path}`);

  const hook = s.read(".claude/hooks/format.ts");
  const imported = [...hook.matchAll(/from "(\..*)"/g)].map(([, path = ""]) =>
    resolve("/.claude/hooks", path).slice(1),
  );
  assert.deepEqual(imported, ["scripts/harness/config.ts"]);
  const read = [".prettierrc.yaml", ".oxlintrc.json", ".oxlintrc.base.json"];
  const programs = ["node_modules/.bin/prettier", "bin/shfmt"];
  for (const path of [...imported, ...read, ...programs])
    assert.ok(isProtected(path), path);
  assert.ok(!isProtected("src/a.ts"));
});

test("a project's own options for Prettier count", (t) => {
  const s = sample(t, "react");
  append(s, ".prettierrc.yaml", "singleQuote: true\n");
  const got = editIn(s, "src/a.ts", 'export const a = "a";\n');
  assert.equal(got.status, 0, got.stderr);
  assert.equal(s.read("src/a.ts"), "export const a = 'a';\n");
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

test.for([
  [".prettierrc.yaml", "a.md"],
  [".oxlintrc.json", "src/a.ts"],
] as const)(
  "without %s, an edit of %s says what is missing",
  ([config, path], t) => {
    const { s, edit } = setup(t);
    const other = s.write("a.go", "x");
    rmSync(join(s.dir, config));
    const got = edit(s.write(path, "x"));
    assert.equal(got.status, 2);
    assert.ok(got.stderr.includes(`${config} is missing. Restore it`));
    assert.equal(edit(other).status, 0, "a tool that does not read it");
  },
);

test("input that names no file is reported, not passed over", (t) => {
  const { hook } = setup(t);
  for (const input of ["", "null", "{}", '{"tool_input":{"file_path":1}}']) {
    const got = hook(input);
    assert.equal(got.status, 2, input);
    assert.match(got.stderr, /cannot read which file/, input);
  }
});
