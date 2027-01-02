# nebula

Copier template that sets up checks, CI and Claude Code for small Go, TypeScript,
Python and Terraform projects.

[![CI](https://github.com/palebluedot4/nebula/actions/workflows/ci.yml/badge.svg)](https://github.com/palebluedot4/nebula/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/palebluedot4/nebula)](https://github.com/palebluedot4/nebula/releases)

Built for my own projects, which I write with Claude Code. Fork it if it helps;
issues are welcome, pull requests are not expected.

```mermaid
flowchart LR
  nebula["nebula: one template"] -- "copier copy" --> new["a new project"]
  nebula -- "copier copy, into it" --> old["a project that exists"]
  nebula -- "make template-update" --> new & old
  new & old -. "what one project learns" .-> nebula
```

## Create a project

You need [uv](https://docs.astral.sh/uv/), [pnpm](https://pnpm.io/installation),
Make and Git, on macOS or Linux.

```sh
uvx copier@9.19.3 copy gh:palebluedot4/nebula my-project
cd my-project
git init
make setup
make check
```

Claude Code runs there only in its sandbox, which needs `bubblewrap` and `socat` on
Linux and WSL2.

## What you get

- **One definition of done.** `make check` runs formatting, lint, types, tests and
  a check of the harness itself. It is offline, and every tool is pinned.
- **Work that is checked while it is written.** Hooks format each file that Claude
  writes, run `make check` before Claude stops unless you say no to that, and check
  commit messages.
- **Accidents by an agent are less likely.** Most of Claude's commands run in a sandbox,
  which stops writes to your other projects and hides `.env` files, and a push asks
  first. It does not contain hostile code:
  [docs/harness.md](docs/harness.md#sandbox-in-claudesettingsjson) says what gets past it.
- **Rules with reasons.** The rules for agents hold only what no tool can check,
  and each comes from a [survey](docs/research/) with its sources.
- **Improvements that arrive later.** A project takes them with
  `make template-update`, and keeps its own edits.

Everything is committed in the project. Nothing depends on this repository, or on
your machine's settings, until you update.

### What checks what

Choose one language or several.

- **Go:** gofmt and goimports, golangci-lint, and `go test` with the race detector.
- **Python:** ruff for format and lint, pyright in strict mode, pytest.
- **TypeScript:** Prettier, oxlint with type-aware rules, tsc, Vitest. As a React
  site, also a Vite build.
- **Terraform:** `terraform fmt`, `validate` and `test`, with no network and no
  credentials.
- **PostgreSQL,** in a Go project: sqlc's `diff` and `vet`, and tests against a real
  server, one of which looks for unindexed foreign keys and types to avoid.

Every project also has Prettier and markdownlint for its documents, ShellCheck and
shfmt for its scripts and, with CI, actionlint and zizmor for its workflows.

### What a project looks like

A new Go project, without the smaller files:

```text
my-project/
├── AGENTS.md            what an agent must know: yours to edit
├── README.md
├── Makefile             make check, make fmt, make help
├── project.mk           your own targets
├── main.go              a sample, until the first real code
├── internal/
├── docs/harness.md      why each control exists, and what gets past it
├── .golangci.yml
├── .claude/
│   ├── settings.json    sandbox, permissions and hooks
│   ├── rules/           one file per subject; most load only with their files
│   └── skills/          review-change, for a finished change, and release
├── .githooks/           the commit message check
├── .github/             CI and Dependabot
└── scripts/harness/     what the hooks and the Makefile run
```

## Add it to an existing project

Run `copier copy` in it with `.` instead of `my-project`, on a clean working tree.
Copier asks before it overwrites a file, and never touches those that are the project's
own.

Answer no to the small sample program if the project has code where `make check`
looks for it; Copier's last message names the places. If one is missing, such as
`infra/` for Terraform, answer yes, and delete what you do not need. An `AGENTS.md` or
`package.json` that the project already had stays as it is: add what the template's has.

> [!WARNING]
> Where Copier overwrites a file of yours, your own lines are gone, those in `.gitignore`
> first of all. Put them back from `git diff`, where the file's comments say that the
> project's go, and read `git status` before the first commit: a private file may no
> longer be ignored. The same holds for `.prettierignore` and, for Go, `.golangci.yml`.

The format hook reads Prettier's options only from `.prettierrc.yaml`: move them there
from any other file, such as `.prettierrc` or `package.json`, as its comments say, and
delete them where they were. It runs no configuration that is code, so move an
`oxlint.config.ts` to `.oxlintrc.json`, and a `.markdownlint.cjs` or `.mjs` to
`.markdownlint.jsonc`.

With PostgreSQL, a `sqlc.yaml` that was already there lacks the template's rules, and
`make check` does not say so: copy them, and take `internal/postgres/schema_check.sql`
with its test.

## Update a project

Read "When you update" in the [notes](https://github.com/palebluedot4/nebula/releases)
of each version since yours: a step may come before the update. Then, on a branch with a
clean working tree:

```sh
make template-update
```

Read the diff, and commit it.

> [!IMPORTANT]
> Do not run `copier update` yourself: it succeeds even when it leaves a conflict or
> drops an edit, and `make template-update` looks for both. Never edit
> `.copier-answers.yml` by hand.

To change an answer, such as to add a language, pass it on:

```sh
node_modules/.bin/node scripts/harness/template-update.ts \
  --data 'languages=[go, python]' --data is_new=true
```

`is_new=true` also adds the sample code of a new language. Either way, the command adds
the files that the project then owns, and keeps those it has. For these, such as
`package.json`, `go.mod` or `tsconfig.json`, it prints what changed in the template's: take
what the project needs, then run `make setup` and `make check`.

## Who owns what

- **The project:** `README.md`, `AGENTS.md`, `docs/`, `package.json`,
  `project.mk`, the source, and every file it adds. An update leaves them alone.
- **The template:** the `Makefile`, `scripts/harness/`, `.claude/`, `.githooks/`,
  CI and the shared configuration. An update changes them. Send a fix here.

`copier.yml` has the exact list.

A project can turn off a check that does not fit it, and an update keeps that. Its
`.claude/rules/exceptions.md` says in which file.

## Documentation

- [docs/research/](docs/research/): why things are as they are. One survey per
  question, with sources and a date.
- [docs/harness.md](docs/harness.md): each control on an agent's work, the failure
  that it prevents, and what gets past it.
- [copier.yml](copier.yml): every question, and which files an update replaces.
- [AGENTS.md](AGENTS.md): the conventions of this repository.

## Development

`make setup`, then `make check`. The tests make a project from each file in
[tests/answers/](tests/answers/), run its `make check`, and then plant one mistake
at a time, which the check must catch.

## About the name

Some [nebulae](https://spaceplace.nasa.gov/nebula/en/) are clouds of dust and gas where
new stars form. Projects begin here in the same way, all from one template. Unlike a
star, a project still gets what the template learns later: `make template-update`.

## License

[Apache-2.0](LICENSE). A project made from the template chooses its own.
