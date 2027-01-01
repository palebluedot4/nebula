# AGENTS.md

This file is a map. Detail lives in the files it names, and what the project is
in `README.md`.

## Boundaries

- Ask before you commit, push, deploy, pay for anything or turn on a metered
  service.
- This repository is public. No secret, personal detail or private name goes in
  it, commit messages included. A private project may show how something is done;
  its code, text and names stay out.
- Add only what a project already uses. The four tests for an addition are in
  `docs/research/right-sizing.md`.

## Commands

- `make check`: the definition of done. Fast and offline; it also runs each time
  Claude stops.
- `make fmt`: formats and fixes everything in place.
- `make sync`: takes the shared harness from `template/` into this repository.
- `make database-test`: the sample's tests that need PostgreSQL. The user runs it, since
  the sandbox cannot reach Docker.
- `make setup`: installs the pinned tools and the git hook. The user runs it.
- `make help`: the rest.

Run `make check` before every commit. If a tool is missing, say so rather than
installing it.

## Where things are

- `copier.yml`: the questions, and which files a project gets once, on every
  update, or not at all.
- `template/`: the files a project gets. A name that ends in `.jinja` is
  rendered. `includes/` holds what several of them share.
- `tests/`: `render.ts` makes a project from each file in `tests/answers/`, and
  the tests plant mistakes in it. An answer that changes a file needs a sample.
- `docs/research/`: why things are as they are, with sources. Each rule in
  `template/.claude/rules/` comes from one of these.

This repository follows its own template. Everything in `.claude/` except the skill
`name-project`, `scripts/harness/`, `.githooks/` and most files at the root are
copies: change them in `template/`, then run `make sync`, which overwrites them. Three
files it leaves alone, since they also have lines of their own: `.gitignore`,
`dependabot.yml` and `ci.yml`. A test says when the shared part differs.

### Departures

Rules of the template that do not apply here, by ID and with the reason. This
list wins.

- None yet.

## Working

- Before calling a change finished, use the `review-change` skill. It picks the
  level, and for a small change that is no review.
  Also important in this project: `copier.yml` and what decides which files an
  update replaces, since a mistake there overwrites a project's own work.
- `docs/harness.md` says why each control on this work exists. Read it before you
  change one.
- Your sandbox cannot write some tracked files, such as those in `.claude/hooks/` and
  `scripts/harness/`: `docs/harness.md` names them. A `git switch` or `git rebase` that
  changes one leaves the old file there, and says "unable to unlink". So ask the user to
  run it, and never commit such a leftover.
- How to write Jinja is in `docs/research/jinja.md`, the rules at the top.
- To decide something again, survey it again. How to write and keep a survey is in
  `.claude/rules/research.md`.
- The cases that test a skill are in `evals/` beside it, with `results.md` as the
  record. A run is paid for from the plan: say what it costs and ask first.

## Dependencies

- Before you add or update a package, tool, action, skill or plugin, read
  `.claude/rules/dependencies.md`. It does not load by itself for a command.
- Routine updates need no question.
- A version in `template/` and the same one here change together.
- Held versions: none.

## Commits

- Conventional Commits, without a scope: `fix: correct a link`.
- A body says why, when the title and the diff do not show it. Otherwise leave it
  out.
- No line credits an AI or a co-author: whoever commits a change answers for it.
- Every claim in a commit message or a document is literally true.
- A release is a tag, `v1.2.0`, on a commit of `main` whose CI passed, and a GitHub
  Release with notes. Their form is in `docs/research/release-notes.md`, under "Ready
  to use".
- A change that a project must react to is a major version, and before 1.0.0 a minor
  one.
