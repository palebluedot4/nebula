// What the template makes from its answers, beyond what the gate checks.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "vitest";
import { get } from "../template/scripts/harness/config.ts";
import { rendered, root, samples, Scratch, template } from "./support.ts";

const read = (...path: string[]) => readFileSync(join(...path), "utf8");

/** Returns the files under a directory, by path from it. */
function files(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) =>
      join(entry.parentPath, entry.name).slice(directory.length + 1),
    );
}

/** Returns what copier.yml holds. */
function questions(): object {
  const { stdout } = spawnSync(
    join(root, ".venv/bin/python"),
    [
      "-Ic",
      "import json, sys, yaml; print(json.dumps(yaml.safe_load(sys.stdin)))",
    ],
    { encoding: "utf8", input: read(root, "copier.yml") },
  );
  const settings: unknown = JSON.parse(stdout);
  assert.ok(typeof settings === "object" && settings !== null);
  return settings;
}

/** Returns the list under a key of copier.yml. */
function setting(key: string): string[] {
  const list = get(questions(), key);
  assert.ok(Array.isArray(list));
  return list.map(String);
}

/** Returns a test for the paths that an update leaves to the project. */
function projectsOwn(): (path: string) => boolean {
  const once = setting("_skip_if_exists").map((path) => path.slice(1));
  return (path) =>
    once.some((own) => path === own || path.startsWith(`${own}/`));
}

test("every file of the template is in some sample", () => {
  const made = new Set(samples.flatMap((name) => files(rendered(name))));
  const unused = files(template)
    .filter((path) => !path.includes("/evals/"))
    .map((path) =>
      path
        .replace(/\.jinja$/, "")
        .replace("{{ package_name }}", "sample_python")
        .replace("{{ _copier_conf.answers_file }}", ".copier-answers.yml"),
    )
    .filter((path) => !made.has(path));
  assert.deepEqual(unused, []);
});

test("no project gets the tests of a skill", () => {
  assert.ok(files(template).some((path) => path.includes("/evals/")));
  const got = files(rendered("all")).filter((path) => path.includes("/evals/"));
  assert.deepEqual(got, []);
});

test("no sample holds what Jinja left behind", () => {
  for (const name of samples)
    for (const path of files(rendered(name))) {
      const text = read(rendered(name), path);
      // Go's own templates have no space after the braces.
      assert.doesNotMatch(text, /\{%|%\}|(?<!\$)\{\{ |\{#/, `${name}: ${path}`);
      // An undefined name after GitHub's dollar sign leaves only the sign.
      assert.doesNotMatch(text, /: \$$/m, `${name}: ${path}`);
    }
});

// `_skip_if_exists` keeps such a file when the template is first applied, and
// `_exclude` when it is updated; a file in one list only would be overwritten
// or come back.
test("the two lists of files that are written once agree", () => {
  const start = "{% if _copier_operation == 'update' %}";
  const excluded = setting("_exclude")
    .filter((line) => line.startsWith(start))
    .map((line) => line.slice(start.length).replace("{% endif %}", ""));
  assert.deepEqual(excluded, setting("_skip_if_exists"));
});

// To make a project as it was, an update takes this list with the old answers,
// and an undefined name stops it.
test("a question newer than v0.1.4 has a default in _exclude", () => {
  const old =
    /^(ci|is_new|languages|license|package_name|postgres|public|react|_copier_operation)$/;
  const names = Object.keys(questions()).filter((name) => !old.test(name));
  const without = setting("_exclude").filter((line) =>
    names.some(
      (name) =>
        new RegExp(`\\b${name}\\b`).test(line) &&
        !line.includes(`${name} | default(`),
    ),
  );
  assert.deepEqual(without, []);
});

test("a file that is not written once says who owns it", () => {
  // JSON has no comments, and these say it in other words or are too small.
  const silent = new Set([
    ".claude/settings.json",
    "scripts/harness/config.json",
    ".copier-answers.yml",
    ".editorconfig",
    ".gitignore",
    ".markdownlint-cli2.jsonc",
    ".markdownlint.jsonc",
    ".prettierignore",
    ".shellcheckrc",
    "pnpm-workspace.yaml",
  ]);
  const isOwn = projectsOwn();
  for (const path of files(rendered("all"))) {
    if (silent.has(path) || isOwn(path)) continue;
    assert.match(
      read(rendered("all"), path),
      /[Ff]rom the template|belongs to the\s+template/,
      path,
    );
  }
});

// The update script cannot read copier.yml, so it has a pattern of its own.
test("the update script knows what is sample code", () => {
  const paths = setting("_exclude").flatMap(
    (line) =>
      /^\{% if not is_new %\}\/(.*)\{% endif %\}$/.exec(line)?.[1] ?? [],
  );
  const script = read(template, "scripts/harness/template-update.ts");
  const pattern = /^const sample = \/(.*)\/;$/m.exec(script)?.[1];
  assert.ok(paths.length > 0 && pattern !== undefined);
  const sample = new RegExp(pattern);
  const found = files(rendered("all")).filter((path) => sample.test(path));
  const wanted = files(rendered("all")).filter((path) =>
    paths.some((own) => path === own || path.startsWith(`${own}/`)),
  );
  assert.deepEqual(found, wanted);
});

test("git ignores a saved Terraform plan", (t) => {
  const s = new Scratch(t);
  s.write(".gitignore", read(rendered("terraform"), ".gitignore"));
  const plans = ["tfplan", "infra/tfplan", "infra/prod.tfplan"];
  assert.equal(s.git("check-ignore", ...plans), plans.join("\n"));
});

test("versions here and in the template are the same", () => {
  const here: unknown = JSON.parse(read(root, "package.json"));
  const inTemplate: unknown = JSON.parse(read(rendered("all"), "package.json"));
  for (const key of ["packageManager", "devEngines"])
    assert.deepEqual(get(inTemplate, key), get(here, key));
  const packages = {
    ...Object(get(inTemplate, "dependencies")),
    ...Object(get(inTemplate, "devDependencies")),
  };
  assert.deepEqual(packages, get(here, "devDependencies"));

  const python = (...path: string[]) =>
    /^dev = (\[.*\])$/m.exec(read(...path, "pyproject.toml"))?.[1];
  assert.ok(python(root));
  assert.equal(python(rendered("all")), python(root));
  assert.equal(
    read(rendered("all"), ".python-version"),
    read(root, ".python-version"),
  );

  const workflow = (...path: string[]) =>
    read(...path, ".github/workflows/ci.yml");
  const go = /^go (.*)$/m.exec(read(rendered("go"), "go.mod"))?.[1];
  const known = `${workflow(rendered("go"))}${workflow(rendered("python"))}
          go-version: "${go}"`.split("\n");
  for (const line of workflow(root).split("\n"))
    if (/uses:|version:/.test(line)) assert.ok(known.includes(line), line);

  const copier = /copier==([\d.]+)/.exec(read(root, "pyproject.toml"))?.[1];
  const makefile = read(rendered("react"), "Makefile");
  const update = read(template, "scripts/harness/template-update.ts");
  assert.ok(copier);
  assert.ok(makefile.includes(`copier@${copier} `));
  assert.ok(update.includes(`copier@${copier}"`));
});

test.concurrent.for([
  "go.mod",
  "requirements.txt",
  "main.tf",
  "infra/main.tf",
  "src/app/main.py",
])("a project that has %s gets no sample code", async (own, t) => {
  const s = new Scratch(t);
  s.write(own, "module example.com/a\n");
  const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
    "copy",
    "--quiet",
    "--defaults",
    "--data-file",
    join(root, "tests/answers/all.yml"),
    rendered("template"),
    s.dir,
  ]);
  assert.equal(status, 0, stderr);
  assert.equal(s.read(own), "module example.com/a\n");
  for (const path of ["main.go", "internal", "src", "tests", "infra"]) {
    assert.ok(existsSync(join(rendered("all"), path)), path);
    const got = existsSync(join(s.dir, path)) ? files(join(s.dir, path)) : [];
    assert.deepEqual(
      got.filter((file) => join(path, file) !== own),
      [],
    );
  }
});

const refused: Record<string, [answer: string, says: RegExp]> = {
  "a rule that is not in a list": [
    'extra_permissions={allow: "Bash(x)"}',
    /as a list of strings/,
  ],
  "a rule that is not a string": [
    "extra_permissions={deny: [1]}",
    /as a list of strings/,
  ],
  "a misspelled kind of rule": [
    "extra_permissions={alow: []}",
    /only the keys/,
  ],
  "a scope that is not a string": ["commit_scopes=[1]", /Write a list/],
  "a host that is not in a list": ["allowed_domains=a.test", /Write a list/],
  "an address in place of an account": [
    "github_owner=github.com/acme",
    /only the account's name/,
  ],
  "a name that ends in a separator": [
    "project_name=foo-",
    /letter or digit at both ends/,
  ],
  "a Python package named like a number": [
    "package_name=12factor",
    /start with a letter/,
  ],
  "a Python package with a hyphen": [
    "package_name=a-b",
    /Use lowercase letters, digits/,
  ],
  "a Python package with a capital": ["package_name=Acme", /Use lowercase/],
  "a Python package named like a keyword": ["package_name=lambda", /a keyword/],
  "a Python package named like a standard module": [
    "package_name=platform",
    /a standard module/,
  ],
};
for (const [name, [answer, says]] of Object.entries(refused))
  test.concurrent(`refuses ${name}`, async (t) => {
    const s = new Scratch(t);
    const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
      "copy",
      "--quiet",
      "--defaults",
      "--data-file",
      join(root, "tests/answers/python.yml"),
      "--data",
      answer,
      rendered("template"),
      s.dir,
    ]);
    assert.notEqual(status, 0, "the answer passed");
    assert.match(stderr, says);
  });

// CI starts from nothing, so Terraform itself has to be there first.
test("make tools installs the modules and providers after Terraform", (t) => {
  const s = new Scratch(t);
  cpSync(rendered("terraform"), s.dir, { recursive: true });
  const commands = () => s.run("make", ["--silent", "-n", "tools"]).stdout;
  assert.match(
    commands(),
    /tools\.ts install\n[^]*terraform -chdir=infra init/,
  );
  s.run("rm", ["-r", "infra"]);
  assert.doesNotMatch(commands(), /init/);
});

test("the names that a Python package cannot have are this Python's", () => {
  const s = spawnSync(
    join(root, ".venv/bin/python"),
    [
      "-Ic",
      "import jinja2, keyword, sys\n" +
        "env = jinja2.Environment(loader=jinja2.FileSystemLoader('.'))\n" +
        "taken = env.get_template('includes/python.jinja').module.taken\n" +
        "names = {*keyword.kwlist, *sys.stdlib_module_names}\n" +
        "want = {n for n in names if n.islower() and n[0] != '_'}\n" +
        "print(sorted(want ^ set(taken)))",
    ],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(s.stdout, "[]\n", s.stderr);
});

// As the README says to apply the template to a project that exists.
for (const [directory, name] of [
  ["my-tool", "my-tool"],
  ["My App_", "my-app"],
  ["專案", "my-project"],
] as const)
  test.concurrent(
    `the default name in the directory ${directory} is ${name}`,
    async (t) => {
      const s = new Scratch(t);
      s.write(`${directory}/README.md`, "");
      const { status, stderr } = await s.start("sh", [
        "-c",
        'cd "$1" && "$2" copy --quiet --defaults --data description=A "$3" .',
        "sh",
        directory,
        join(root, ".venv/bin/copier"),
        rendered("template"),
      ]);
      assert.equal(status, 0, stderr);
      const answers = s.read(`${directory}/.copier-answers.yml`);
      assert.match(answers, new RegExp(`^project_name: ${name}$`, "m"));
      assert.match(answers, /^is_new: true$/m);
    },
  );

// The second starts like the sample files of TypeScript, src/greeting*.ts.
const packages: Record<string, string> = {
  "my-tool": "my_tool",
  "greeting-bot": "greeting_bot",
  "a-.b": "a_b",
  "12factor": "app",
  lambda: "app",
  "py-compile": "app",
};
for (const [project, name] of Object.entries(packages))
  test.concurrent(`the Python package of ${project} is ${name}`, async (t) => {
    const s = new Scratch(t);
    const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
      "copy",
      "--quiet",
      "--defaults",
      "--data-file",
      join(root, "tests/answers/python.yml"),
      "--data",
      `project_name=${project}`,
      rendered("template"),
      s.dir,
    ]);
    assert.equal(status, 0, stderr);
    assert.ok(existsSync(join(s.dir, "src", name, "greeting.py")));
    assert.ok(s.read("pyproject.toml").includes(`\nmodule-name = "${name}"\n`));
  });

// The other tests pass --defaults or --data, which Copier checks elsewhere.
test.concurrent(
  "Copier asks again for a package name that Python cannot import",
  async (t) => {
    const s = new Scratch(t);
    const { status, stderr } = await s.start(join(root, ".venv/bin/python"), [
      "-Ic",
      `
import sys, copier, yaml
from prompt_toolkit.application import create_app_session
from prompt_toolkit.input import create_pipe_input
from prompt_toolkit.output import DummyOutput

template, answers, directory = sys.argv[1:]
with open(answers) as file:
    data = {k: v for k, v in yaml.safe_load(file).items() if k[0] != "_"}
del data["package_name"]
clear_line = "\\x15"
with create_pipe_input() as keys, create_app_session(keys, DummyOutput()):
    keys.send_text(f"{clear_line}lambda\\r{clear_line}acme\\r")
    copier.run_copy(template, directory, data, quiet=True)
`,
      rendered("template"),
      join(rendered("python"), ".copier-answers.yml"),
      s.dir,
    ]);
    assert.equal(status, 0, stderr);
    assert.deepEqual(readdirSync(join(s.dir, "src")), ["acme"]);
  },
);

// At the prompt, Copier checks no answer to a question of these kinds.
test("no yes-or-no or single-choice question has a validator", () => {
  const unchecked = Object.entries(questions())
    .filter(([key]) => !key.startsWith("_"))
    .filter(
      ([, question]) =>
        get(question, "type") === "bool" ||
        (get(question, "choices") !== undefined &&
          get(question, "multiselect") !== true),
    );
  assert.ok(unchecked.length > 0);
  for (const [name, question] of unchecked)
    assert.equal(get(question, "validator"), undefined, name);
});

const agents = (name: string) => read(rendered(name), "AGENTS.md");

test("AGENTS.md follows the answers", () => {
  assert.match(agents("react"), /Scale:\*\* One maintainer/);
  assert.doesNotMatch(agents("node"), /Scale/);
  assert.match(agents("react"), /repository is public/);
  assert.doesNotMatch(agents("node"), /public/);
  assert.match(agents("node"), /scopes or none: `api`, `web`\./);
  assert.match(agents("react"), /without a scope/);
});

// A project turns a rule off by its ID.
test("no two rules have the same ID", () => {
  const ids = [join(template, ".claude"), join(root, ".claude")]
    .flatMap((directory) =>
      files(directory)
        .filter((path) => /^(?:rules\/|skills\/[^/]+\/SKILL\.md$)/.test(path))
        .map((path) => ({ path, text: read(directory, path) })),
    )
    .flatMap(({ path, text }) =>
      [...text.matchAll(/^(?:- )?\*\*([A-Z]+-\d+)\b/gm)].map((match) => ({
        id: match[1],
        // The copies here are the same rules.
        path: path.replace(/\.jinja$/, ""),
      })),
    );
  const owners = new Map<string | undefined, Set<string>>();
  for (const { id, path } of ids)
    owners.set(id, (owners.get(id) ?? new Set()).add(path));
  assert.ok(owners.size > 0);
  assert.deepEqual(
    [...owners].filter(([, paths]) => paths.size > 1),
    [],
  );
});

// What these decide is made here alone, so a project has nothing to take from them.
const templateOnly = [
  "copier",
  "harness-runtime",
  "jinja",
  "must-haves",
  "project-bootstrap",
];

test("projects are told of every survey that they share", () => {
  const named = new Set(
    samples.flatMap((name) => {
      const rule = read(rendered(name), ".claude/rules/shared-surveys.md");
      const list = rule.slice(rule.indexOf("Before you work on:"));
      return [...list.matchAll(/`([a-z-]+)`/g)].map((match) => match[1]);
    }),
  );
  const surveys = files(join(root, "docs/research")).map((path) =>
    path.replace(/\.md$/, ""),
  );
  assert.deepEqual(new Set([...named, ...templateOnly]), new Set(surveys));
});

test("the README starts from git clone and runs the sample", () => {
  const readme = (name: string) => read(rendered(name), "README.md");
  const address = "https://github.com/sample-owner/sample-go";
  assert.match(read(rendered("go"), "go.mod"), /^module .*\/sample-owner\//);
  assert.ok(readme("go").includes(`(${address}/actions/workflows/ci.yml)`));
  assert.ok(
    readme("go").includes(
      `git clone ${address}.git\ncd sample-go\nmake setup\ngo run .\n`,
    ),
  );
  assert.match(readme("react"), /^make setup\npnpm dev$/m);
  assert.match(readme("plain"), /^make setup\n```$/m);
  assert.doesNotMatch(readme("node"), /badge\.svg/);
});

test.concurrent(
  "the README runs no sample that the project does not have",
  async (t) => {
    const s = new Scratch(t);
    const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
      "copy",
      "--quiet",
      "--defaults",
      "--data-file",
      join(root, "tests/answers/all.yml"),
      "--data",
      "is_new=false",
      rendered("template"),
      s.dir,
    ]);
    assert.equal(status, 0, stderr);
    assert.match(s.read("README.md"), /^make setup\n```$/m);
    assert.doesNotMatch(s.read("README.md"), /localhost/);
  },
);

test("a private project without a license has no license and no policy", () => {
  for (const file of ["LICENSE", "SECURITY.md", ".github"]) {
    assert.ok(existsSync(join(rendered("react"), file)), file);
    assert.ok(!existsSync(join(rendered("node"), file)), file);
  }
});

test("a project's own permission rules join the template's", () => {
  const settings: unknown = JSON.parse(
    read(rendered("node"), ".claude/settings.json"),
  );
  const permissions = get(settings, "permissions");
  assert.deepEqual(get(permissions, "allow"), ["Bash(make check)"]);
  assert.deepEqual(get(permissions, "ask"), [
    "Bash(git push *)",
    "Bash(git -* push*)",
    "Bash(gh pr merge *)",
    "Bash(gh pr -*)",
    "Bash(gh release -*)",
    "Bash(gh release create *)",
    "Bash(gh release delete *)",
    "Bash(gh release delete-asset *)",
    "Bash(gh release edit *)",
    "Bash(gh release new *)",
    "Bash(gh release upload *)",
    "Bash(gh * --body-file*)",
    "Bash(gh * -F*)",
    "Bash(gh * --template*)",
    "Bash(gh * -T*)",
    "Bash(make deploy *)",
  ]);
});

/** Reports whether a rule matches a command, as Claude Code documents it. */
function matches(rule: string, command: string): boolean {
  // A star at the end, after a space, also matches nothing if it is the only one.
  const bare = rule.endsWith(" *") && rule.indexOf("*") === rule.length - 1;
  const source = (bare ? rule.slice(0, -2) : rule)
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${source}${bare ? "( .*)?" : ""}$`, "s").test(command);
}

test("what publishes asks first, and what writes files stays in the sandbox", () => {
  const settings: unknown = JSON.parse(
    read(rendered("plain"), ".claude/settings.json"),
  );
  const ask = get(get(settings, "permissions"), "ask");
  const excluded = get(get(settings, "sandbox"), "excludedCommands");
  assert.ok(Array.isArray(ask) && Array.isArray(excluded));
  const asks = (command: string) =>
    ask.some((rule) => matches(String(rule).slice(5, -1), command));
  const leaves = (command: string) =>
    excluded.some((rule) => matches(String(rule), command));

  for (const command of [
    "git push",
    "git push --force origin main",
    "git push origin +main",
    "git push --delete origin main",
    "git -C . push",
    "git -c push.default=current push --force",
    "gh pr merge 1 --rebase",
    "gh pr -R a/b merge 1",
    "gh release create v1.0.0",
    "gh release new v1.0.0",
    "gh release edit v1.0.0",
    "gh release -R a/b create v1.0.0",
    "gh release delete v1.0.0 --yes",
    "gh release upload v1.0.0 a.zip --clobber",
    "gh release delete-asset v1.0.0 a.zip",
    "gh issue comment 1 --body-file .env",
    "gh pr create --title a -F .env",
    "gh pr create --title a --template .env",
  ])
    assert.ok(asks(command), command);
  for (const command of [
    "gh api repos/a/b",
    "gh repo delete a/b",
    "gh pr checkout 1",
    "gh pr close 1 --delete-branch",
    "gh pr -R a/b merge 1",
    "gh issue delete 1",
    "gh run download 1 --dir bin",
    "gh release download --dir bin",
    "gh release delete v1.0.0",
  ])
    assert.ok(!leaves(command), command);
  for (const command of [
    "git push",
    "gh pr status",
    "gh issue list",
    "gh release view v1.0.0",
  ])
    assert.ok(leaves(command), command);
  for (const command of [
    "git commit -m push",
    "gh pr create --fill",
    "gh release list",
    "gh release view v1.0.0",
  ])
    assert.ok(!asks(command), command);
});

/** Returns what the sandbox of a sample opens in the network. */
function network(name: string): unknown {
  const settings: unknown = JSON.parse(
    read(rendered(name), ".claude/settings.json"),
  );
  return get(get(settings, "sandbox"), "network");
}

test("the sandbox opens what the answers say, and nothing else", () => {
  assert.equal(network("plain"), undefined);
  assert.deepEqual(network("go"), { allowLocalBinding: true });
  assert.deepEqual(network("python"), {
    allowedDomains: ["example.com", "*.example.org"],
  });
  assert.deepEqual(network("node"), {
    allowLocalBinding: true,
    allowedDomains: ["example.com"],
  });
});

test("a project without the Stop hook does not speak of one", () => {
  const stop = /stop-check|Stop hook|"Stop"|Claude stops/;
  for (const path of files(rendered("node")))
    assert.doesNotMatch(read(rendered("node"), path), stop, path);
  for (const path of ["AGENTS.md", "docs/harness.md", ".claude/settings.json"])
    assert.match(read(rendered("plain"), path), stop, path);
});

const harness = (name: string) => read(rendered(name), "docs/harness.md");

test("without CI, docs/harness.md says that a skipped hook goes unseen", () => {
  assert.match(harness("node"), /nothing catches a skipped hook/);
  assert.doesNotMatch(harness("plain"), /nothing catches a skipped hook/);
});

// What Copier cannot do for a project that had files of its own.
test.concurrent.for([
  ["postgres", "false", [/\.gitignore first/, /\.golangci/, /schema_check/]],
  ["plain", "false", [/\.gitignore first/]],
  ["postgres", "true", [/\.gitignore first/, /\.golangci/]],
  ["react", "true", [/\.gitignore first/, /oxlint\.config\.ts/]],
] as const)(
  "the message after a copy of %s with is_new=%s",
  async ([name, isNew, says], t) => {
    const s = new Scratch(t);
    const { status, stderr } = await s.start(join(root, ".venv/bin/copier"), [
      "copy",
      "--defaults",
      "--data-file",
      join(root, `tests/answers/${name}.yml`),
      "--data",
      `is_new=${isNew}`,
      rendered("template"),
      s.dir,
    ]);
    assert.equal(status, 0, stderr);
    for (const pattern of says) assert.match(stderr, pattern);
    if (isNew === "true") assert.doesNotMatch(stderr, /You chose no sample/);
    if (name === "plain") assert.doesNotMatch(stderr, /sqlc|golangci|oxlint/);
  },
);

/** Says whether a text has all lines of another one, in the same order. */
function holdsInOrder(text: string, part: string): boolean {
  const lines = text.split("\n");
  let next = 0;
  return part.split("\n").every((line) => {
    next = lines.indexOf(line, next) + 1;
    return next > 0;
  });
}

// `make sync` leaves these alone: they also have lines of this repository's own.
const extended = new Set([
  ".gitignore",
  ".github/dependabot.yml",
  ".github/workflows/ci.yml",
]);

test("this repository's shared files are the template's", () => {
  const isOwn = projectsOwn();
  const different = files(rendered("nebula"))
    .filter((path) => path !== ".copier-answers.yml")
    .filter((path) => !isOwn(path))
    .filter((path) => {
      if (!existsSync(join(root, path))) return true;
      const shared = read(rendered("nebula"), path);
      return extended.has(path)
        ? !holdsInOrder(read(root, path), shared)
        : read(root, path) !== shared;
    });
  assert.deepEqual(different, [], "run: make sync");
});
