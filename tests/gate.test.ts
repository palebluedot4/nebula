// The gate of a project made from the template: it passes on a new project, and
// fails once a file with one mistake is added. A gate that passes when it
// should fail looks like one that works, and several of these rules are
// skipped without a word when they are configured wrong.

import assert from "node:assert/strict";
import { existsSync, rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";
import { append, sample, samples, type Scratch } from "./support.ts";

const component = (body: string, imports = "") =>
  `${imports}\nexport function Broken(props: { on: boolean; xs: string[] }) {\n${body}\n}\n`;
const useState = 'import { useState } from "react";\n';

const workflow = (run: string) => `name: Broken
on: pull_request
permissions: {}
jobs:
  a:
    runs-on: ubuntu-latest
    steps:
      - run: ${run}
`;

const go = (imports: string, code: string) =>
  `// Package broken is.\npackage broken\n\n${imports}\n\n${code}\n`;

interface Mistake {
  /** Absent for the React sample. */
  sample?: string;
  check: string;
  file: string;
  content: string;
  /** What the check must say, so that it fails for the right reason. */
  says: RegExp;
}

const mistakes: Record<string, Mistake> = {
  "bad formatting": {
    check: "format-check",
    file: "src/broken.ts",
    content: "export const a   = 1\n",
    says: /broken\.ts/,
  },
  "bad formatting under a Chinese name": {
    check: "format-check",
    file: "docs/中文 筆記.md",
    content: "#  標題\n",
    says: /筆記\.md/,
  },
  "a skipped heading level": {
    check: "markdown-lint",
    file: "docs/broken.md",
    content: "# One\n\n### Three\n",
    says: /MD001/,
  },
  "a hook called in a condition": {
    check: "lint",
    file: "src/Broken.tsx",
    content: component(
      "  if (props.on) useState(0);\n  return null;",
      useState,
    ),
    says: /react-hooks\(rules-of-hooks\)/,
  },
  "an image without alt": {
    check: "lint",
    file: "src/Broken.tsx",
    content: component('  return props.on && <img src="/a.png" />;'),
    says: /alt-text/,
  },
  "a default export": {
    check: "lint",
    file: "src/broken.ts",
    content: "const a = 1;\nexport default a;\n",
    says: /no-default-export/,
  },
  "a dropped promise, which needs types to see": {
    check: "lint",
    file: "src/broken.ts",
    content:
      'export function load(): void {\n  fetch("/a.json");\n  return;\n}\n',
    says: /no-floating-promises/,
  },
  "a wrong type in the site": {
    check: "typecheck",
    file: "src/broken.ts",
    content: 'export const a: number = "one";\n',
    says: /TS2322/,
  },
  "an array element that may be missing": {
    check: "typecheck",
    file: "src/broken.ts",
    content: "export const first = (xs: string[]): string => xs[0];\n",
    says: /TS2322/,
  },
  "a wrong type without React": {
    sample: "node",
    check: "typecheck",
    file: "src/broken.ts",
    content: 'export const a: number = "one";\n',
    says: /TS2322/,
  },
  "a failing test": {
    check: "test",
    file: "src/broken.test.ts",
    content:
      'import { expect, test } from "vitest";\ntest("a", () => expect(1).toBe(2));\n',
    says: /1 failed/,
  },
  "a failing test without React": {
    sample: "node",
    check: "test",
    file: "src/broken.test.ts",
    content:
      'import { expect, test } from "vitest";\ntest("a", () => expect(1).toBe(2));\n',
    says: /1 failed/,
  },
  "a leftover .only": {
    check: "test",
    file: "src/broken.test.ts",
    content:
      'import { expect, test } from "vitest";\ntest.only("a", () => expect(1).toBe(1));\n',
    says: /only/,
  },
  "an import of a missing Markdown file": {
    check: "build",
    file: "src/main.tsx",
    content: 'import text from "./missing.md?raw";\nconsole.log(text);\n',
    says: /missing\.md/,
  },
  "an unquoted variable": {
    check: "shell-lint",
    file: "scripts/broken.sh",
    content: "#!/bin/bash\n\nrm $1\n",
    says: /SC2086/,
  },
  "a failure hidden inside an argument, an optional check": {
    check: "shell-lint",
    file: "scripts/broken.sh",
    content: '#!/bin/bash\n\necho "$(ls /missing)"\n',
    says: /SC2312/,
  },
  "a mistake in a shell script with a space in its name": {
    check: "shell-lint",
    file: "scripts/broken 中.sh",
    content: "#!/bin/bash\n\nrm $1\n",
    says: /SC2086/,
  },
  "a shell script with tabs": {
    check: "shell-lint",
    file: "scripts/broken.sh",
    content: "#!/bin/bash\n\nif true; then\n\techo a\nfi\n",
    says: /broken\.sh/,
  },
  "an expression that GitHub does not know": {
    check: "workflow-lint",
    file: ".github/workflows/broken.yml",
    content: workflow("echo ${{ github.nothing }}"),
    says: /property "nothing" is not defined/,
  },
  "an unquoted variable in a workflow": {
    check: "workflow-lint",
    file: ".github/workflows/broken.yml",
    content: workflow("rm $HOME"),
    says: /SC2086/,
  },
  "a title from outside in a workflow's shell": {
    check: "workflow-lint",
    file: ".github/workflows/broken.yml",
    content: workflow("echo '${{ github.event.pull_request.title }}'"),
    says: /template-injection|untrusted/,
  },
  "an action without a commit": {
    check: "workflow-lint",
    file: ".github/workflows/broken.yml",
    content: workflow("true").replace(
      "      - run",
      "      - uses: actions/checkout@v7\n      - run",
    ),
    says: /unpinned-uses/,
  },
  "Go that is not formatted": {
    sample: "go",
    check: "format-check",
    file: "internal/broken/broken.go",
    content: "// Package broken is.\npackage broken\n\nvar  a = 1\n",
    says: /var a = 1/,
  },
  "an error message that names no action": {
    sample: "go",
    check: "lint",
    file: "internal/broken/broken.go",
    content: go(
      'import "fmt"',
      '// Load is.\nfunc Load(err error) error {\n\treturn fmt.Errorf("failed to load config: %w", err)\n}',
    ),
    says: /name the action/,
  },
  "a dropped error": {
    sample: "go",
    check: "lint",
    file: "internal/broken/broken.go",
    content: go('import "os"', '// Drop is.\nfunc Drop() { os.Remove("a") }'),
    says: /errcheck/,
  },
  "a comparison that misses a wrapped error": {
    sample: "go",
    check: "lint",
    file: "internal/broken/broken.go",
    content: go(
      'import "io"',
      "// Done is.\nfunc Done(err error) bool { return err == io.EOF || err == io.ErrUnexpectedEOF }",
    ),
    says: /errorlint/,
  },
  "a package named util": {
    sample: "go",
    check: "lint",
    file: "internal/util/util.go",
    content: "// Package util is.\npackage util\n",
    says: /package-naming/,
  },
  "a suppression that gives no reason": {
    sample: "go",
    check: "lint",
    file: "internal/broken/broken.go",
    content: go(
      'import "os"',
      '// Drop is.\nfunc Drop() { os.Remove("a") } //nolint',
    ),
    says: /nolintlint/,
  },
  "a requirement that nothing uses": {
    sample: "go",
    check: "lint",
    file: "go.mod",
    content:
      "module github.com/sample-owner/sample-go\n\ngo 1.27.5\n\nrequire github.com/jackc/pgx/v5 v5.14.1\n",
    says: /-require github\.com\/jackc\/pgx/,
  },
  "Go code that is older than its query": {
    sample: "postgres",
    check: "sqlc-check",
    file: "internal/notes/queries.sql",
    content: "-- name: Add :exec\nINSERT INTO notes (body)\nVALUES (@body);\n",
    says: /-.*Add\(|\+.*Add\(/,
  },
  "a query of a column that is not there": {
    sample: "postgres",
    check: "sqlc-check",
    file: "internal/notes/queries.sql",
    content: "-- name: Add :many\nSELECT nope FROM notes;\n",
    says: /column "nope" does not exist/,
  },
  "a failing Go test": {
    sample: "go",
    check: "test",
    file: "internal/broken/broken_test.go",
    content:
      'package broken\n\nimport "testing"\n\nfunc TestA(t *testing.T) { t.Error("a") }\n',
    says: /FAIL: TestA/,
  },
  "a data race": {
    sample: "go",
    check: "test",
    file: "internal/broken/broken_test.go",
    content:
      'package broken\n\nimport "testing"\n\nfunc TestA(t *testing.T) {\n\tn := 0\n\tdone := make(chan bool)\n\tgo func() { n++; done <- true }()\n\tn++\n\t<-done\n\t_ = n\n}\n',
    says: /DATA RACE/,
  },
  "Python that is not formatted": {
    sample: "python",
    check: "format-check",
    file: "src/broken.py",
    content: '"""Broken."""\n\nA  = 1\n',
    says: /broken\.py/,
  },
  "an exception caught blindly": {
    sample: "python",
    check: "lint",
    file: "src/broken.py",
    content:
      '"""Broken."""\n\n\ndef load() -> int:\n    """Load it."""\n    try:\n        return int("1")\n    except Exception:\n        return 0\n',
    says: /BLE001/,
  },
  "a public function without a docstring": {
    sample: "python",
    check: "lint",
    file: "src/broken.py",
    content: '"""Broken."""\n\n\ndef load() -> int:\n    return 0\n',
    says: /D103/,
  },
  "a value typed Any": {
    sample: "python",
    check: "lint",
    file: "src/broken.py",
    content:
      '"""Broken."""\n\nfrom typing import Any\n\nA: dict[str, Any] = {}\n',
    says: /TID251/,
  },
  "a wrong type in Python": {
    sample: "python",
    check: "typecheck",
    file: "src/broken.py",
    content: '"""Broken."""\n\nA: int = "one"\n',
    says: /reportAssignmentType/,
  },
  "a type argument left out, which only strict mode sees": {
    sample: "python",
    check: "typecheck",
    file: "src/broken.py",
    content:
      '"""Broken."""\n\n\ndef count(a: list) -> int:\n    """Count them."""\n    return len(a)\n',
    says: /reportMissingTypeArgument/,
  },
  "an override that does not say so": {
    sample: "python",
    check: "typecheck",
    file: "src/broken.py",
    content:
      '"""Broken."""\n\n\nclass A:\n    """A."""\n\n    def f(self) -> int:\n        """F."""\n        return 1\n\n\nclass B(A):\n    """B."""\n\n    def f(self) -> int:\n        """F."""\n        return 2\n',
    says: /reportImplicitOverride/,
  },
  "a failing Python test": {
    sample: "python",
    check: "test",
    file: "tests/test_broken.py",
    content: "def test_a() -> None:\n    assert 1 == 2\n",
    says: /1 failed/,
  },
  "Terraform that is not formatted": {
    sample: "terraform",
    check: "format-check",
    file: "infra/broken.tf",
    content: "locals {\n  a=1\n}\n",
    says: /broken\.tf/,
  },
  "a reference to a variable that is not there": {
    sample: "terraform",
    check: "lint",
    file: "infra/broken.tf",
    content: "locals {\n  a = var.nam\n}\n",
    says: /undeclared input variable/,
  },
  "a failing Terraform test": {
    sample: "terraform",
    check: "test",
    file: "infra/tests/broken.tftest.hcl",
    content: `run "broken" {
  variables {
    name = "Ada"
  }
  assert {
    condition     = output.greeting == "Hi"
    error_message = "The greeting is wrong."
  }
}
`,
    says: /The greeting is wrong/,
  },
  "a misspelled pytest marker": {
    sample: "python",
    check: "test",
    file: "tests/test_broken.py",
    content:
      "import pytest\n\n\n@pytest.mark.parametrise\ndef test_a() -> None:\n    pass\n",
    says: /parametrise/,
  },
};

for (const name of samples)
  test.concurrent(`a new project passes: ${name}`, async (t) => {
    const s = sample(t, name);
    const { status, stdout, stderr } = await s.start("make", [
      "-k",
      "-j4",
      "check",
    ]);
    assert.equal(status, 0, stdout + stderr);
  });

// Elsewhere /bin/bash is newer, and accepts it.
test.runIf(process.platform === "darwin")(
  "shell-lint catches shell syntax newer than Bash 3.2",
  (t) => {
    const s = sample(t, "react");
    s.write("scripts/broken.sh", "#!/bin/bash\n\necho a |& cat\n");
    const { status, stderr } = s.run("make", ["shell-lint"]);
    assert.notEqual(status, 0, "the check passed");
    assert.match(stderr, /syntax error/);
  },
);

test.concurrent(
  "files that only this clone ignores are left alone",
  async (t) => {
    const s = sample(t, "react");
    s.write(".git/info/exclude", "/notes/\n");
    const bad = "#bad\n*  a\n";
    s.write("notes/a.md", bad);
    s.write("notes/a.sh", "echo $1\n");
    const checks = ["format-check", "markdown-lint", "shell-lint"];
    const { status, stdout, stderr } = await s.start("make", ["-k", ...checks]);
    assert.equal(status, 0, stdout + stderr);
    assert.equal((await s.start("make", ["fmt"])).status, 0);
    assert.equal(s.read("notes/a.md"), bad);
  },
);

// Nothing in this name is a pattern, or an option.
test.concurrent(
  "markdown-lint and format-check read a file with an odd name",
  async (t) => {
    const s = sample(t, "react");
    s.write("-a [b]/!c (d) 中.md", "#bad\n*  a\n");
    for (const check of ["format-check", "markdown-lint"]) {
      const { status, stdout, stderr } = await s.start("make", [check]);
      assert.notEqual(status, 0, check);
      assert.match(stdout + stderr, /!c \(d\) 中\.md/);
    }
  },
);

// A markdownlint file beside it makes its directory the one that patterns in
// "ignores" start from.
test.concurrent(
  "a skill stays as installed, also with a markdownlint file",
  async (t) => {
    const s = sample(t, "react");
    const skill = ".claude/skills/other";
    const bad = "# A\n\n### B\n\n\n- c\n";
    s.write(`${skill}/.markdownlint.json`, "{}\n");
    s.write(`${skill}/SKILL.md`, bad);
    s.write(".prettierignore", `${s.read(".prettierignore")}${skill}/\n`);
    const { status, stdout, stderr } = await s.start("make", ["markdown-lint"]);
    assert.equal(status, 0, stdout + stderr);
    assert.equal((await s.start("make", ["fmt"])).status, 0);
    assert.equal(s.read(`${skill}/SKILL.md`), bad);
  },
);

test.concurrent(
  "make fmt goes on after a problem that has no fix",
  async (t) => {
    const s = sample(t, "react");
    s.write("docs/a.md", "# A\n\n[x]()\n");
    s.write("src/a.ts", "export const a  =  1;\n");
    assert.equal((await s.start("make", ["fmt"])).status, 0);
    assert.equal(s.read("src/a.ts"), "export const a = 1;\n");
  },
);

// What a linter's fix writes still has to be laid out.
test.concurrent("format-check passes after make fmt", async (t) => {
  const s = sample(t, "react");
  s.write(
    "src/shape.ts",
    "export type Shape = { width: number; height: number };\n",
  );
  assert.equal((await s.start("make", ["fmt"])).status, 0);
  assert.match(s.read("src/shape.ts"), /interface/);
  const { status, stdout, stderr } = await s.start("make", ["format-check"]);
  assert.equal(status, 0, stdout + stderr);
});

// As Claude Code makes one, with links to the tools. What the main checkout holds
// by then is broken, and must not count.
test.concurrent("a linked worktree passes on its own", async (t) => {
  const s = sample(t, "all");
  s.git("add", "-A");
  s.git("commit", "--quiet", "-m", "chore: start");
  const worktree = ".claude/worktrees/a";
  s.git("worktree", "add", "--quiet", worktree);
  for (const name of [".venv", "bin", "node_modules"])
    symlinkSync(join(s.dir, name), join(s.dir, worktree, name));
  for (const path of ["src/sample_all/__init__.py", "src/broken.ts"])
    s.write(path, "broken(\n");

  const args = ["-C", worktree, "-k", "-j4", "check"];
  const { status, stdout, stderr } = await s.start("make", args);
  assert.equal(status, 0, stdout + stderr);
  assert.equal(s.git("-C", worktree, "status", "--porcelain"), "");
});

// Otherwise it would change those of the main checkout.
test("an installation in a linked worktree gives up its links", (t) => {
  const s = sample(t, "react");
  const tools = join(s.dir, "../tools");
  s.write(join(tools, "a"), "a");
  for (const name of [".venv", "bin", "node_modules"]) {
    rmSync(join(s.dir, name), { recursive: true, force: true });
    symlinkSync(tools, join(s.dir, name));
  }
  assert.match(s.run("make", ["-n", "tools"]).stdout, /^find [^]*pnpm install/);
  assert.equal(s.run("make", ["unshare"]).status, 0);
  assert.ok(!existsSync(join(s.dir, "node_modules")));
  assert.ok(!existsSync(join(s.dir, "bin")));
  assert.equal(s.read(join(tools, "a")), "a");
});

for (const [name, mistake] of Object.entries(mistakes))
  test.concurrent(`${mistake.check} catches ${name}`, async (t) => {
    const s = sample(t, mistake.sample ?? "react");
    s.write(mistake.file, mistake.content);
    const { status, stdout, stderr } = await s.start("make", [mistake.check]);
    assert.notEqual(status, 0, "the check passed");
    assert.match(stdout + stderr, mistake.says);
  });

/** Turns the examples in .golangci.yml, which are comments, into settings. */
const enableExamples = (s: Scratch) => {
  const path = ".golangci.yml";
  const example = /^( *)# ( *(?:disable:|rules:|- |linters:|text:))/gm;
  s.write(path, s.read(path).replaceAll(example, "$1$2"));
};

const replacing = (path: string, from: string, to: string) => (s: Scratch) => {
  assert.ok(s.read(path).includes(from), `${path} has changed`);
  s.write(path, s.read(path).replace(from, to));
};

const pythonName: Mistake = {
  sample: "python",
  check: "lint",
  file: "src/sample_python/a.py",
  content:
    '"""A."""\n\n\ndef twoSum() -> int:\n    """Return 2."""\n    return 2\n',
  says: /N802/,
};

// Where exceptions.md says that a project makes its exceptions.
const exceptions: Record<string, Mistake & { except: (s: Scratch) => void }> = {
  "a linter in Go": {
    sample: "go",
    check: "lint",
    file: "internal/a/a.go",
    content: "// Package a is.\npackage a\n\n// F does nothing\nfunc F() {}\n",
    says: /\(godot\)/,
    except: enableExamples,
  },
  "a linter in one directory in Go": {
    sample: "go",
    check: "lint",
    file: "examples/a.go",
    content: "// Package a is.\npackage a\n\nfunc unused() {}\n",
    says: /\(unused\)/,
    except: enableExamples,
  },
  "one message of a linter in Go": {
    sample: "go",
    check: "lint",
    file: "internal/a/a.go",
    content: "// Package a is.\npackage a\n\nfunc Exported() {}\n",
    says: /exported: .*\(revive\)/,
    except: enableExamples,
  },
  "a rule in Python": {
    ...pythonName,
    except: (s) =>
      append(s, "pyproject.toml", '\n[tool.ruff.lint]\nignore = ["N802"]\n'),
  },
  "a rule in one directory in Python": {
    ...pythonName,
    except: (s) =>
      append(
        s,
        "pyproject.toml",
        '\n[tool.ruff.lint.extend-per-file-ignores]\n"src/**" = ["N802"]\n',
      ),
  },
  "a type check in Python": {
    sample: "python",
    check: "typecheck",
    file: "src/sample_python/a.py",
    content:
      '"""A."""\n\n\nclass A(list[int]):\n    """A."""\n\n    def clear(self) -> None:\n        """Do nothing."""\n',
    says: /reportImplicitOverride/,
    except: replacing(
      "pyproject.toml",
      "[tool.pyright]\n",
      "[tool.pyright]\nreportImplicitOverride = false\n",
    ),
  },
  "a rule in TypeScript": {
    check: "lint",
    file: "src/broken.ts",
    content: "export default 1;\n",
    says: /no-default-export/,
    except: replacing(
      ".oxlintrc.json",
      '"extends"',
      '"rules": { "import/no-default-export": "off" },\n  "extends"',
    ),
  },
  "a rule that the template sets for some files in TypeScript": {
    check: "lint",
    file: "src/two-sum.ts",
    content: "export const a = 1;\n",
    says: /filename-case/,
    except: replacing(
      ".oxlintrc.json",
      '"extends"',
      '"overrides": [{ "files": ["src/**"], "rules": { "unicorn/filename-case": "off" } }],\n  "extends"',
    ),
  },
  "a rule in one directory of documents": {
    check: "markdown-lint",
    file: "docs/notes/a.md",
    content: "# One\n\n### Three\n",
    says: /MD001/,
    except: (s) =>
      s.write(
        "docs/notes/.markdownlint.jsonc",
        '{ "extends": "../../.markdownlint.jsonc", "MD001": false }\n',
      ),
  },
  "a file's formatting": {
    check: "format-check",
    file: "src/broken.ts",
    content: "export const a   = 1\n",
    says: /broken\.ts/,
    except: (s) => append(s, ".prettierignore", "src/broken.ts\n"),
  },
};
for (const [name, exception] of Object.entries(exceptions))
  test.concurrent(`a project can except ${name}`, async (t) => {
    const s = sample(t, exception.sample ?? "react");
    s.write(exception.file, exception.content);
    const before = await s.start("make", [exception.check]);
    assert.match(before.stdout + before.stderr, exception.says);
    exception.except(s);
    const { status, stdout, stderr } = await s.start("make", [exception.check]);
    assert.equal(status, 0, stdout + stderr);
  });

test("a project can leave out a whole check", (t) => {
  const s = sample(t, "react");
  assert.match(s.run("make", ["-n", "check"]).stdout, /markdownlint/);
  const line = "CHECKS := $(filter-out markdown-lint,$(CHECKS))\n";
  append(s, "project.mk", line);
  assert.ok(s.read(".claude/rules/exceptions.md").includes(line.trimEnd()));
  const { stdout } = s.run("make", ["-n", "check"]);
  assert.match(stdout, /oxlint/);
  assert.doesNotMatch(stdout, /markdownlint/);
});

// `sqlc vet` runs only once the generated code is current, so each query is
// planted with its code.
const queries: Record<string, [query: string, rule: string]> = {
  "NOT IN with a query": [
    "SELECT id FROM notes WHERE id NOT IN (SELECT id FROM notes) ORDER BY id",
    "no-not-in-subquery",
  ],
  "LIMIT without ORDER BY": [
    "SELECT id FROM notes LIMIT 3",
    "limit-needs-order",
  ],
  "UPDATE without WHERE": ["UPDATE notes SET body = ''", "write-needs-where"],
};
for (const [name, [query, rule]] of Object.entries(queries))
  test.concurrent(`sqlc-check catches ${name}`, async (t) => {
    const s = sample(t, "postgres");
    const kind = query.startsWith("SELECT") ? "many" : "exec";
    s.write("internal/notes/queries.sql", `-- name: Q :${kind}\n${query};\n`);
    assert.equal((await s.start("make", ["sqlc"])).status, 0);
    const { status, stdout, stderr } = await s.start("make", ["sqlc-check"]);
    assert.notEqual(status, 0, "the check passed");
    assert.match(stdout + stderr, new RegExp(rule));
  });

// t.Context is canceled before a cleanup runs, and one of usetesting's options
// puts it there.
test.concurrent("make fmt leaves the context of a cleanup alone", async (t) => {
  const s = sample(t, "go");
  const content = go(
    'import (\n\t"context"\n\t"testing"\n)',
    "func TestA(t *testing.T) {\n\tt.Cleanup(func() { use(context.Background()) })\n}\n\nfunc use(context.Context) {}",
  );
  s.write("internal/broken/a_test.go", content);
  const { status, stdout, stderr } = await s.start("make", ["fmt"]);
  assert.equal(status, 0, stdout + stderr);
  assert.match(s.read("internal/broken/a_test.go"), /context\.Background/);
});

// Vite empties its output directory before it writes there.
test.concurrent("make build keeps the program beside the site", async (t) => {
  const s = sample(t, "all");
  const { status, stdout, stderr } = await s.start("make", ["build"]);
  assert.equal(status, 0, stdout + stderr);
  assert.ok(existsSync(join(s.dir, "dist/bin/sample-all")));
  assert.ok(existsSync(join(s.dir, "dist/web/index.html")));
});

// Otherwise a newer Go on this machine hides what the program is built with.
test.for([
  ["go 1.26.1", "-exec 'env GOTOOLCHAIN=go1.26.1+auto' "],
  ["go 1.26.1\n\ntoolchain go1.27.5", "-exec 'env GOTOOLCHAIN=go1.27.5+auto' "],
  // Go has no toolchain of this name.
  ["go 1.27", ""],
] as const)("govulncheck runs with the Go of %j", ([lines, option], t) => {
  const s = sample(t, "go");
  s.write("go.mod", s.read("go.mod").replace(/^go .*$/m, lines));
  for (const target of ["govulncheck", "audit"]) {
    const { stdout } = s.run("make", ["-n", target]);
    const command = stdout.replaceAll(/ +/g, " ");
    assert.ok(command.includes(`go run ${option}golang.org/x/vuln/`), stdout);
  }
});

test("every check of the gate is tested, here or in self-check.test.ts", (t) => {
  const checks = ["react", "postgres"].flatMap((name) => {
    const { stdout } = sample(t, name).run("make", ["-n", "-p", "check"]);
    const [, list = ""] = /^check: (.*)$/m.exec(stdout) ?? [];
    return list.split(" ");
  });
  assert.deepEqual(
    new Set(checks),
    new Set([
      ...Object.values(mistakes).map(({ check }) => check),
      "harness-check",
    ]),
  );
});
