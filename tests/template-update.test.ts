// An update, from one version of the template to the next, in a project that
// has edits of its own.

import assert from "node:assert/strict";
import { cpSync, existsSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { type TestContext, test } from "vitest";
import { append, node, rendered, root, Scratch } from "./support.ts";

const answersFile = ".copier-answers.yml";
const uvx = `shift\nexec "${join(root, ".venv/bin/copier")}" "$@"`;

/**
 * Makes a project from version 1 of the template, and then version 2, which
 * change makes. `make` is a fake, since `make setup` needs the network.
 */
function setup(
  t: TestContext,
  change: (source: Scratch) => void,
  answers = "plain",
) {
  const source = new Scratch(t);
  cpSync(rendered("template"), source.dir, { recursive: true });
  const release = (tag: string) => {
    source.git("add", "-A");
    source.git("commit", "--quiet", "-m", tag);
    source.git("tag", tag);
  };
  release("v1.0.0");

  const s = new Scratch(t);
  s.script(join(s.bin, "uvx"), uvx);
  s.fake(join(s.bin, "make"));
  symlinkSync(
    join(root, "tests/git-without-submodules.sh"),
    join(s.bin, "git"),
  );
  // The sample, which is made from the same files, as if from that tag.
  cpSync(rendered(answers), s.dir, { recursive: true });
  const settings = s.read(answersFile);
  const from = `_src_path: ${rendered("template")}\n`;
  assert.ok(settings.includes(from));
  s.write(
    answersFile,
    settings.replace(from, `_commit: v1.0.0\n_src_path: ${source.dir}\n`),
  );
  const commit = () => {
    s.git("add", "-A");
    s.git("commit", "--quiet", "--no-verify", "-m", "chore: save");
  };
  commit();

  change(source);
  release("v2.0.0");
  return {
    s,
    commit,
    update: (...args: string[]) =>
      s.start(node, ["scripts/harness/template-update.ts", ...args]),
  };
}

test.concurrent("takes a change, and keeps the project's edits", async (t) => {
  const { s, commit, update } = setup(t, (source) => {
    append(source, "template/.claude/rules/scope.md", "- **SC-4** New.\n");
    append(source, "template/AGENTS.md.jinja", "\nOnly for new projects.\n");
    source.write("template/docs/new.md", "# New\n");
  });
  append(s, ".gitignore", "/own/\n");
  append(s, "AGENTS.md", "\nThe project's own.\n");
  commit();

  const { status, stderr } = await update();
  assert.equal(status, 0, stderr);
  assert.match(s.read(".claude/rules/scope.md"), /SC-4/);
  assert.equal(s.read("docs/new.md"), "# New\n");
  assert.match(s.read(".gitignore"), /\/own\/\n$/);
  assert.match(s.read("AGENTS.md"), /The project's own\.\n$/);
  assert.doesNotMatch(s.read("AGENTS.md"), /Only for new projects/);
  assert.match(s.read(answersFile), /_commit: v2\.0\.0/);
  assert.deepEqual(s.runs(join(s.bin, "make")), ["make setup check"]);
});

test.concurrent("keeps an exception to a Go check", async (t) => {
  const path = ".golangci.yml";
  const { s, commit, update } = setup(
    t,
    (source) => {
      const old = source.read(`template/${path}`);
      const changed = old.replace(
        "    - godot\n",
        "    - godot\n    - iface\n",
      );
      assert.notEqual(changed, old);
      source.write(`template/${path}`, changed);
    },
    "go",
  );
  const example = "  # disable:\n  #   - godot # a whole linter\n";
  const own = "  disable:\n    - godot # Its comments are quotes.\n";
  assert.ok(s.read(path).includes(example));
  s.write(path, s.read(path).replace(example, own));
  commit();

  const { status, stderr } = await update();
  assert.equal(status, 0, stderr);
  assert.match(s.read(path), /- iface\n/);
  assert.ok(s.read(path).includes(own));
});

test.concurrent("says which files conflict", async (t) => {
  const line = "# Scope\n";
  const { s, commit, update } = setup(t, (source) => {
    const path = "template/.claude/rules/scope.md";
    source.write(path, source.read(path).replace(line, "# Scope, new\n"));
  });
  const path = ".claude/rules/scope.md";
  s.write(path, s.read(path).replace(line, "# Scope, own\n"));
  commit();

  const { status, stderr } = await update();
  assert.equal(status, 3, stderr);
  assert.match(stderr, /Conflicts to resolve:\n\.claude\/rules\/scope\.md\n/);
  assert.deepEqual(s.runs(join(s.bin, "make")), [], "nothing is checked");
});

test.concurrent("says which edits a deletion dropped", async (t) => {
  const { s, commit, update } = setup(t, (source) => {
    source.git("rm", "--quiet", "template/.shellcheckrc");
    source.git("rm", "--quiet", "template/.editorconfig");
  });
  append(s, ".shellcheckrc", "# The project's own\n");
  commit();

  const { status, stderr } = await update();
  assert.equal(status, 4, stderr);
  assert.match(stderr, /dropped[^\n]*\n\.shellcheckrc\n$/);
});

test.concurrent(
  "a new language brings the files that are written once",
  async (t) => {
    const { s, commit, update } = setup(t, (source) => {
      source.write("template/docs/new.md", "# New\n");
    });
    s.write("src/greeting.ts", "// The project's own.\n");
    s.git("rm", "--quiet", "README.md");
    commit();

    const { status, stdout, stderr } = await update(
      "--data",
      "languages=[typescript]",
    );
    assert.equal(status, 0, stderr);
    assert.match(stdout, /Added tsconfig\.json\n/);
    assert.match(s.read(".oxlintrc.json"), /oxlintrc\.base\.json/);
    assert.match(s.read("src/greeting.test.ts"), /greet/);
    assert.equal(s.read("src/greeting.ts"), "// The project's own.\n");
    assert.ok(!existsSync(join(s.dir, "README.md")), "a deleted file is back");
    assert.match(stdout, /^\+ {4}"vitest"/m);
    assert.doesNotMatch(s.read("package.json"), /vitest/);
  },
);

test.concurrent(
  "a new answer shows what the project's own files lack",
  async (t) => {
    const { s, update } = setup(
      t,
      (source) => {
        source.write("template/docs/new.md", "# New\n");
      },
      "go",
    );

    const { status, stdout, stderr } = await update("--data", "postgres=true");
    assert.equal(status, 0, stderr);
    assert.match(stdout, /^Added internal\/postgres\/postgres\.go$/m);
    assert.match(stdout, /^\+.*github\.com\/jackc\/pgx\/v5 /m);
    assert.doesNotMatch(s.read("go.mod"), /pgx/);
  },
);

test.concurrent("only a new language brings its sample code", async (t) => {
  const { s, commit, update } = setup(
    t,
    (source) => {
      source.write("template/docs/new.md", "# New\n");
    },
    "go",
  );
  // As if it had been applied to a project with code of its own.
  s.write(
    answersFile,
    s.read(answersFile).replace("is_new: true", "is_new: false"),
  );
  s.git("rm", "-r", "--quiet", "main.go", "internal");
  commit();

  const { status, stderr } = await update(
    "--data",
    "languages=[go, python]",
    "--data",
    "is_new=true",
  );
  assert.equal(status, 0, stderr);
  assert.ok(existsSync(join(s.dir, "src/sample_go/greeting.py")));
  assert.ok(!existsSync(join(s.dir, "main.go")));
  assert.ok(!existsSync(join(s.dir, "internal")));
});

test.concurrent("a renamed package gets no sample code", async (t) => {
  const { s, commit, update } = setup(
    t,
    (source) => {
      source.write("template/docs/new.md", "# New\n");
    },
    "python",
  );
  s.git("rm", "-r", "--quiet", "src");
  s.write("src/acme/__init__.py", "");
  commit();

  const { status, stdout, stderr } = await update(
    "--data",
    "package_name=acme",
  );
  assert.equal(status, 0, stderr);
  assert.match(stdout, /^\+module-name = "acme"$/m);
  assert.ok(!existsSync(join(s.dir, "src/acme/greeting.py")));
});

test.concurrent("goes on when an old answer is no longer valid", async (t) => {
  const { s, update } = setup(t, (source) => {
    const old = "^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$";
    const settings = source.read("copier.yml");
    assert.ok(settings.includes(old));
    source.write("copier.yml", settings.replace(old, "^new-[a-z]*$"));
    source.write("template/docs/new.md", "# New\n");
  });
  const { status, stderr } = await update("--data", "project_name=new-name");
  assert.equal(status, 0, stderr);
  assert.match(stderr, /refuses an old answer/);
  assert.deepEqual(s.runs(join(s.bin, "make")), ["make setup check"]);
});

// As Copier records a template without a tag, if its commit is digits alone.
test.concurrent("reads a commit that YAML quotes", async (t) => {
  const { s, commit, update } = setup(t, (source) => {
    source.write("template/docs/new.md", "# New\n");
    source.git("tag", "1234567", "v1.0.0");
  });
  s.write(
    answersFile,
    s.read(answersFile).replace(/^_commit: .*$/m, "_commit: '1234567'"),
  );
  commit();
  const { status, stderr } = await update();
  assert.doesNotMatch(stderr, /'1234567'/);
  assert.equal(status, 0, stderr);
});

test.concurrent("a new version brings no sample code", async (t) => {
  const { s, update } = setup(
    t,
    (source) => {
      const greeting = "template/internal/greeting";
      source.git("mv", `${greeting}/greeting.go`, `${greeting}/hello.go`);
    },
    "go",
  );

  const { status, stderr } = await update();
  assert.equal(status, 0, stderr);
  assert.ok(existsSync(join(s.dir, "internal/greeting/greeting.go")));
  assert.ok(!existsSync(join(s.dir, "internal/greeting/hello.go")));
});

test.concurrent("survives a new version of itself", async (t) => {
  const { update } = setup(t, (source) => {
    const path = "template/scripts/harness/template-update.ts";
    source.write(
      path,
      source.read(path).replace("\n\n", "\n# A new line.\n\n"),
    );
  });
  const { status, stderr } = await update();
  assert.equal(status, 0, stderr);
});

test.concurrent("passes on that Copier failed", async (t) => {
  const { s, update } = setup(t, (source) => {
    source.write("template/docs/new.md", "# New\n");
  });
  const { status, stderr } = await update("--data", "project_name=Not valid");
  assert.equal(status, 1, stderr);
  assert.match(stderr, /Use lowercase letters/);
  assert.deepEqual(s.runs(join(s.bin, "make")), []);
});

test.concurrent("reports a gate that fails afterwards", async (t) => {
  const { s, update } = setup(t, (source) => {
    source.write("template/docs/new.md", "# New\n");
  });
  s.fake(join(s.bin, "make"), 2, "a check failed\n");
  assert.equal((await update()).status, 5);
});

test.concurrent(
  "applied to an existing project, it keeps its files",
  async (t) => {
    const s = new Scratch(t);
    const own = ["AGENTS.md", "README.md", "package.json", "project.mk"];
    for (const path of own) s.write(path, "own\n");
    const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
      "copy",
      "--quiet",
      "--defaults",
      "--overwrite",
      "--data-file",
      join(root, "tests/answers/react.yml"),
      join(dirname(rendered("react")), "template"),
      ".",
    ]);
    assert.equal(status, 0, stderr);
    for (const path of own) assert.equal(s.read(path), "own\n", path);
    assert.match(s.read("Makefile"), /From the template/);
  },
);
