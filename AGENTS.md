# AGENTS.md

This file is a map. Detail lives in the files it names, and what the project is
in `README.md`.

## Boundaries

- Ask before you commit, push, publish, deploy, pay for anything, turn on a metered
  service or run an eval, which is paid for from the plan: say what it costs.
- This repository is public. No secret, personal detail or private name goes in
  it, commit messages included. A private project may show how something is done;
  its code, text and names stay out.
- Add only what a project already uses.

## Commands

- `make check`: the definition of done. Fast and offline; it also runs each time
  Claude stops.
- `make fmt`: formats and fixes everything in place.
- `make sync`: takes the shared harness from `template/` into this repository. The
  user runs it.
- `make database-test`: the sample's tests that need PostgreSQL. The user runs it.
- `make setup`: installs the pinned tools and the git hook. The user runs it.
- `make help`: the rest.

Run `make check` before every commit. If a tool is missing, say so rather than
installing it.

## Where things are

This repository follows its own template. Everything in `.claude/` except the skill
`name-project` and the rule `surveys.md`, `scripts/harness/`, `.githooks/` and most
files at the root are copies: change them in `template/`, then ask for `make sync`,
which overwrites them. `.gitignore`, `dependabot.yml` and `ci.yml` also have lines of their
own: change both, and a test says when the shared part differs.

- `copier.yml`: the questions, and which files a project gets once, on every
  update, or not at all.
- `docs/research/`: why things are as they are. Each survey names the files it decides,
  under `decides`.
- `tests/`: `render.ts` makes a project from each file in `tests/answers/`. An answer
  that changes a file needs a sample.

## Read first

Claude Code loads a rule by itself when it opens a file that the rule is about. A
command such as `pnpm add` opens none, and other agents load no rule. So read the file
yourself before you:

- change a file that a survey decides: `.claude/rules/surveys.md`, which says how to
  find it
- release a version, or write its notes: `.claude/skills/release/SKILL.md`, then
  `docs/research/release-notes.md` for what this template adds
- change the description, topics or website on GitHub: `docs/research/github-about.md`
- add a file, a rule, a check or a question: `docs/research/right-sizing.md`, section 5
- add or update a package, tool, action, skill or plugin: `.claude/rules/dependencies.md`.
  A version in `template/` and the same one here change together
- make an exception to a check: `.claude/rules/exceptions.md`
- write Jinja: `docs/research/jinja.md`, the rules at the top
- decide something again, which needs a new survey: `.claude/rules/research.md`
- write a README: `.claude/rules/readme.md`
- write a skill: `.claude/rules/skills.md`
- write any other file through a shell command: its rule in `.claude/rules/`
- change a hook, a permission or another control: `docs/harness.md`

## Working

- Before calling a change finished, use the `review-change` skill. Also important in
  this project: `copier.yml` and what decides which files an update replaces, since a
  mistake there overwrites a project's own work.
- Your sandbox cannot write some tracked files, such as those in `.claude/` and
  `scripts/harness/`: `docs/harness.md` names them. Ask the user to run a `git switch` or
  `git rebase` that changes one: it leaves the old file there, which you never commit.
- Every claim in a commit message, a release or a document is literally true. Open its
  source; if you find none, say so.
- Conventional Commits, without a scope: `fix: correct a link`. The hook checks the
  form. A body says why, when the title and the diff do not show it.
- No line credits an AI or a co-author: whoever commits a change answers for it.
- Held versions: none.

## Departures

Rules of the template that do not apply here, by ID and with the reason. This
list wins.

- None yet.
