---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - template/.claude/rules/scope.md
  - template/AGENTS.md.jinja
watches: claude-code
---

# Where shared research, shared rules and project decisions live

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** One Copier template serves many Go, TypeScript and Python projects. Where do the evidence behind a
choice, the rules an agent follows while it writes code, and the decisions of one project live, so that each
project works alone and nothing goes stale unnoticed?

**Answer.** The proposal holds, with four changes. Surveys stay in the template. A rule becomes a lint setting or
a test first, and prose only for what is left. The prose goes in `.claude/rules/<topic>.md`, owned by the
template, with an ID per rule, and its reason in the same line. `AGENTS.md`
points at the _directory_, says that its own "Departures" list wins, and is never updated by the template. The
chain from survey to project is watched by hand: section 4 has checks for it that are not built.

**Method.** Pages were read on 2027-01-01, most as raw Markdown. **Ran** means executed that day in a scratch
folder: Copier 9.19.3, oxlint 1.99.0 with type-aware rules, ShellCheck 0.12.0, shfmt 3.15.0, Bash 3.2.57.
**UNVERIFIED** means not confirmed. **Inference** marks this survey's own reasoning. The React and shell
surveys named below are the ones this repository starts from. No agent session was run, so how agents load files comes from the
documentation only.

## 1. What the sources say

- Diátaxis: explanation "tends to absorb other things", such as instruction, which "interferes with the
  explanation itself, and removes them from view in the correct place" (<https://diataxis.fr/explanation/>). A
  rule inside a survey is that case.
- OpenAI: the repository's `docs/` is "the system of record" and `AGENTS.md`, "roughly 100 lines", is "a map". One
  big file "rots instantly" and is "hard to verify" (<https://openai.com/index/harness-engineering/>).
- Nygard: "Large documents are never kept up to date." A reversed decision stays, marked as superseded
  (<https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions>). MADR has a "Confirmation"
  section for how compliance is checked, and "More Information" for evidence and "if/when it should be re-visited"
  (<https://raw.githubusercontent.com/adr/madr/develop/template/adr-template.md>).

**A template is an accepted way to ship instructions.** The Radar (_Adopt_ in April 2026, not on the November 2026 edition): "the template becomes a
powerful distribution mechanism for AI guidance"
(<https://www.thoughtworks.com/radar/techniques/curated-shared-instructions-for-software-teams>). Section 8 has
its entry that pulls the other way.

**Real organizations.**

| Who, at which commit                                                                                                                                                                         | What is shared, and how                                                                                                                                                                                                                                                     | What it shows                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [Azure SDK tools](https://github.com/Azure/azure-sdk-tools/blob/7ddf2a51c95b5c16bc374c2221bfb93c8242925d/.github/skills/README.md) `7ddf2a51`                                                | Skills with the prefix `azsdk-common-` are synced to the language repositories. One compared `SKILL.md` was the same blob in [the Python repository](https://github.com/Azure/azure-sdk-for-python/tree/1439291c6a80ea2a2b022f7283eb36ee48e5268e/.github/skills) `1439291c` | Copies are committed. A name prefix marks the owner; local skills sit beside them                            |
| [Azure SDK, `eng/common`](https://github.com/Azure/azure-sdk-tools/blob/7ddf2a51c95b5c16bc374c2221bfb93c8242925d/doc/common/common_engsys.md)                                                | A sync PR "will blindly replace all contents"                                                                                                                                                                                                                               | Never edit a shared file. Differences go in a local file, `Language-Settings.ps1`, that the shared one calls |
| [.NET Arcade](https://github.com/dotnet/arcade/blob/12cc5c359b6fdff42d0df483027fd00ba55fe39c/eng/common/AGENTS.md) `12cc5c35`                                                                | `eng/common/AGENTS.md`: "Edits in `eng/common` will be overwritten by automation"                                                                                                                                                                                           | The owner is stated where an agent will read it                                                              |
| [Diamond Light Source](https://github.com/DiamondLightSource/python-copier-template/tree/473a7126cb7c8221e2914c04fde5494b89064091/docs/explanations/decisions) `473a7126`, a Copier template | The reasons for ruff, pyright, uv and the rest are ADRs in the template. A project gets two ADRs of its own, one saying it adopted the template, which "will use a fixed set of tools as developed in" it                                                                   | The proposal's split, in use with Copier                                                                     |
| [Scientific Python](https://github.com/scientific-python/cookie/blob/11a8d7d043878c466c0039f2e1776c179490f2bc/src/sp_repo_review/checks/__init__.py) `11a8d7d0`, a Copier template           | Each check has an ID (`RF101`) and a URL built from it into the guide. Projects list ignored IDs in `pyproject.toml`                                                                                                                                                        | Rule, evidence and exception are joined by one ID                                                            |
| [Cloudflare](https://blog.cloudflare.com/engineering-standards-enforcement/), 2026-08-04, no public commit                                                                                   | Short statements are extracted from long RFCs, each with "a stable slug identifier" and an `href` to its section. What "can be verified mechanically" ships as linter packages, oxlint first                                                                                | The same three layers, but read from a central service                                                       |

**What studies measured.**

- Instructions are followed, but do not raise success. "instructions in the context files are well followed", yet
  files do "not generally improve task success rates" and raise cost "by over 20% on average". They are "useful
  for specifying non-standard coding practices" (<https://arxiv.org/abs/2602.11988>, v3).
- **A stale instruction beats the code.** In 320 runs, "90.1% of the agents' choices followed the stale file". One
  sentence giving the code precedence raised choices that follow the code "from 4.2% to 91.4%"
  (<https://arxiv.org/abs/2610.30571>). So an explicit order of precedence works, at least in that setting.
- Of 184 dependency rules in context files, 18% "were confirmed broken on the day they were written"
  (<https://arxiv.org/abs/2611.29916>).
- In one repository, "drift persists and still needs mechanical checks" (<https://arxiv.org/abs/2610.32578>;
  exploratory, by its own account).
- File size, position, architecture and conflicts in adjacent files made no detectable difference to following one
  trivial rule in 1,650 sessions (<https://arxiv.org/abs/2605.10039>). So choose a location for ownership and
  freshness, not in the hope of better obedience.

## 2. The six options

|                                                | Who reads it, and when                                                                   | Context cost                                                   | Offline | How it updates                                                                      | A project disagrees with one rule              |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- | ---------------------------------------------- |
| **A.** `.claude/rules/*.md` with `paths`       | Claude Code, by itself, on Read, Write or Edit of a match. Others only through a pointer | Only when a file matches                                       | Yes     | Copier, whole file                                                                  | A line under "Departures" (section 3)          |
| **B.** `docs/rules/*.md`, named in `AGENTS.md` | Any agent, if it decides to open the file                                                | The pointer, then the file                                     | Yes     | Copier, but a new file needs a new pointer in a file the template no longer touches | As A                                           |
| **C.** Skill with references                   | Agents with skills, if the model picks it                                                | A name, or name and description, each session; the body on use | Yes     | Copier                                                                              | As A, or a second skill                        |
| **D.** Synced block in `AGENTS.md`             | Every agent, always                                                                      | Every request, relevant or not                                 | Yes     | Needs a merge into a project-owned file                                             | Edits meet in one file                         |
| **E.** Link to the template                    | Whoever has network and chooses to follow it                                             | Nothing until fetched                                          | **No**  | At once, for every project                                                          | Nothing local to depart from                   |
| **F.** Lint rule or test, no prose             | No one needs to; the gate reports it                                                     | None until it fails                                            | Yes     | Copier, as configuration                                                            | An override in the project's own configuration |

**A.** <https://code.claude.com/docs/en/memory> gives its limits:

- "If Claude changes a matching file with a shell command such as `sed -i`, the path-scoped rule doesn't load."
- After compaction these rules come back only "on demand", when a matching file is touched again
  (<https://code.claude.com/docs/en/context-window>).
- Codex looks only for `AGENTS.override.md`, `AGENTS.md` and configured fallback names
  (<https://developers.openai.com/codex/guides/agents-md>). Copilot scopes by `applyTo` in `.github/instructions/`
  (<https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions>), and
  Cursor by `globs` in `.cursor/rules/*.mdc`.
- Cursor's rules page now redirects to <https://docs.grok.com/build/agents-window/rules.md>. That product's
  terminal version does read `.claude/rules/*.md`, in full in every session, ignoring front matter and subfolders
  (<https://docs.grok.com/build/features/project-rules.md>). So keep the folder flat and the files short.
- Sharing by symlink to a folder outside the project needs approval, and then "only the ones without a `paths`
  field load". It also breaks the rule that a project stands alone.

**B** works everywhere, but Claude sees a file named in words "only if it decides to open the file" (memory page).

**C** suits procedures. The docs call skills best for "Reference material, repeatable workflows", and rules for
"Language-specific or directory-specific guidelines" (<https://code.claude.com/docs/en/features-overview>). Since
0.176.0 the Codex CLI leaves descriptions out of its list by default
(<https://developers.openai.com/codex/skills>), so a style skill is found by name alone. Codex reads
`.agents/skills` and Claude Code `.claude/skills`, so a skill needs two paths.

**D** contradicts "generated once" (ran: excluded on update, `AGENTS.md` did not get version 2). Tools that sync a
block add markers and a hash (<https://julian-pani.github.io/agconf/AGENTS.html>). **E** fails the offline
requirement, so it can only name evidence, never carry a rule.

**F** comes first. Claude Code's best practices move a rule that cannot have exceptions out of prose
(<https://code.claude.com/docs/en/best-practices>); OpenAI writes lint messages "to inject remediation
instructions into agent context"; the Cursor page says of whole style guides, "Use a linter instead".

**Verdict.** F, then A with one pointer from `AGENTS.md`, which gives other agents what B would. The pointer names
the directory, not the files: `AGENTS.md` is never updated, so a list of files there would go stale with the first
new rule file. C stays for procedures.

Size before the move: the two rule sections were about 1.8 KB inside surveys of 33.9 KB, and an agent was sent to
both. Moving them cuts what is read by about 95%.

## 3. Overriding a shared rule

Contradicting files are not enough. Claude Code: "if two instructions contradict each other, Claude may pick one
arbitrarily". The shared file must give way in its own words.

1. **Lint or test:** override it in the project's configuration, which extends the shared one. Ran: a project
   `.oxlintrc.json` with `extends` and one `overrides` entry allowed `react/no-danger` in one file, and it still
   failed in another.
2. **Prose:** each rule has an ID that is never reused (`SH-5`). The shared file opens: "A rule listed under
   Departures in `AGENTS.md` does not apply here." The project adds a line there: "`SH-1`: Python past 50 lines,
   because …". `AGENTS.md` is in context from the start and survives compaction, so the departure is known before
   the rule loads. That one sentence is enough is **inference** from the 4.2% to 91.4% result. If the departure is
   hard to reverse, the line links to an ADR.
3. **A whole file does not fit:** delete it. Copier's docs say deleted paths are "automatically excluded from
   updates", and ran: it stayed deleted. An answer in `copier.yml` is better when the reason is the project's
   type.
4. **Two projects depart from the same rule:** the rule is wrong. Fix it in the template.

**Editing the shared file is the wrong way, and fails quietly.** Ran: when the project had edited line 5 and the
template line 2, both survived. When both edited one line, the file got conflict markers, status `UU`, and **exit
code 0**. `git diff --check` then exited 2, but it is not a reliable gate: it misses markers once they are staged
and fails on a Markdown `=======` line. Search for Copier's exact labels instead; see [copier.md](copier.md),
section 1, which also covers edits that are lost with no marker at all.

## 4. Evidence and staleness

**The link is kept on the survey's side.** A project has none of these surveys, so a rule that names its survey would
hold a broken path. The survey lists the files it decides instead; the header is described in
[research-lifecycle.md](research-lifecycle.md).

- A rule file's front matter holds only `paths`, "the only field Claude Code reads" (memory page). YAML that does
  not parse makes the rule load everywhere, so check it.
- `.copier-answers.yml` already records `_src_path` and `_commit` (ran), so the template version behind a rule is
  known without a link.
- **Each rule states its reason in a clause**, because the survey may be unreadable at work: "Never
  `for x in $(cmd)`: a `cmd` that fails leaves nothing to check, and the gate passes."

**The chain, and what could notice each break.** Only the first and, with `make outdated`, the fourth are in use, both by
hand. The others wait for a break that did harm.

| Break                                        | Check                                                                                                                            | Where                       |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| A tool changed since the survey              | The survey names the tool under `watches`; a major version prompts a look                                                        | By hand, at the upgrade     |
| A tool can now do what the prose does        | An _expected miss_: a broken snippet that the linter must still pass. When it is caught, the test fails and the prose is deleted | Template tests              |
| The survey names a rule that is gone         | Every path under `decides` exists                                                                                                | Template gate               |
| The template changed and the project did not | `copier check-update --quiet` exits 2 when a new version exists. Without `--quiet` it exits 0 (both ran)                         | Scheduled CI in the project |
| A departure outlived its rule                | Every ID under "Departures" exists in `.claude/rules/`                                                                           | Project gate, offline       |

- The expected miss is **inference**; no source was found that uses it. It works for four shell rules: a script
  with `mapfile`, a bare `[[ ]]`, `for x in $(false)` and `rm "$1"` passes ShellCheck with every optional check on
  (ran).
- **No date that fails a check.** `look_by` only says when to look. The reference practice found that a dated survey "does not go stale", but "a decision
  resting on it" does, and rechecks on events (pulsar's `docs/research/research-lifecycle.md`).
  With one maintainer that still holds.
- **The hole that stays:** a change in a source with no version, such as a page of react.dev, is noticed only when
  someone reopens the rule.

**This is not hypothetical.** Rule 4 of the React survey (`satisfies never`) is listed under "Rules no tool fully
checks", dated 2026-12-31. The `.oxlintrc.json` of the project it was written for already enabled `typescript/switch-exhaustiveness-check`,
which reports the missing case (ran). The prose was out of date within a day.

## 5. Does this research belong to the project or the template?

A test an agent can apply, in order. Stop at the first yes.

1. **Does it hold anything private, or facts about this product, its users or its data?** Project. The template is
   public.
2. **Name the file that the conclusion changes. Does the template own it?** Template. It does if the path is in
   its `template/` and `copier.yml` does not exclude it on update. If it is found while working in a project, open
   an issue in the template and use a departure until the next release.
3. **Would the answer be the same if the project had another name and domain, and does a second project need it
   now?** Template: move it, and leave no copy.
4. **Otherwise:** project, in its `docs/research/`, cited by its ADR.

| Subject                                              | Test                          | Home                                             |
| ---------------------------------------------------- | ----------------------------- | ------------------------------------------------ |
| Which React lint rules to enable                     | 2                             | Template                                         |
| Which signing algorithms an identity provider offers | 4                             | Project                                          |
| Whether this site needs a CSS linter now             | 4: it hangs on its stylesheet | Project                                          |
| pnpm or Bun as the default                           | 2                             | Template; one project's "not yet" is a departure |

## 6. The rules in the two surveys

"Ran" here means that the tool reported a planted mistake. "Script" means a small check in the gate; shfmt prints
a syntax tree with `--to-json`, so none needs a new tool.

**React and TypeScript** (`docs/research/react-style.md`, section 6)

| Rule                                                        | Can a tool enforce it?                                                                                                                  | General?                     | Goes to                                |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------- |
| 1. Effects only synchronize                                 | **Partly.** `react/set-state-in-effect`, `react/no-deriving-state-in-effects` (ran; the second must be named)                           | Any React                    | Lint; the rest in `react.md`           |
| 2. A fetching effect ignores a stale response               | No rule found in oxlint's list                                                                                                          | Any React                    | `react.md`                             |
| 3. Array props are `readonly`                               | **Yes, with noise.** `typescript/prefer-readonly-parameter-types` (ran) also flagged parameters that are not arrays                     | Any TypeScript               | `typescript.md`                        |
| 4. `switch` over a union ends with `satisfies never`        | **Yes.** `typescript/switch-exhaustiveness-check` (ran)                                                                                 | Any TypeScript               | Lint. **Delete the prose**             |
| 5. An assertion or disable comment states its reason        | **Mostly.** `typescript/no-unsafe-type-assertion` (ran) turns a risky assertion into a disable comment; a script asks each for a reason | Any TypeScript               | Lint and script                        |
| 6. HTML element before a role; APG pattern before inventing | **First half.** `jsx-a11y/prefer-tag-over-role` (ran)                                                                                   | Any web UI                   | Lint; APG in `react.md`                |
| 7. Keyboard, visible focus, reduced motion                  | **Partly.** `jsx-a11y` covers handlers; focus and motion need a CSS linter or a browser test                                            | Any web UI                   | `react.md`                             |
| 8. Raw HTML enters at one place                             | **Yes.** `react/no-danger` with one override (ran)                                                                                      | The rule is; the file is not | Lint; override in the project          |
| 9. Tests find by role and name                              | No Testing Library rules in oxlint 1.99.0's list                                                                                        | Any UI tests                 | `react.md`, with test files in `paths` |

**Shell** (`docs/research/shell-style.md`, Conclusion (b))

| Rule                                              | Can a tool enforce it?                                                                                                                  | General?                                      | Goes to                                  |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ---------------------------------------- |
| 1. Only call programs; past 100 lines, TypeScript | **Length:** script. "To parse data": no                                                                                                 | Yes, but the language is the project's        | `shell.md`, language filled in by Copier |
| 2. Open with purpose, callers, exit statuses      | **Presence:** script. Truth: no                                                                                                         | Yes                                           | `shell.md`                               |
| 3. Bash 3.2 only                                  | **Partly.** ShellCheck and `/bin/bash -n` both passed `mapfile` (ran); a word list catches the known ones, a test run on macOS the rest | Where macOS runs it                           | Script; `shell.md`                       |
| 4. `${a[@]+"${a[@]}"}`                            | Poorly: a script cannot know which arrays may be empty                                                                                  | Goes with rule 3                              | `shell.md`                               |
| 5. No bare `[[ ]]` or `(( ))`                     | **Yes.** ShellCheck is silent; about ten lines over shfmt's tree caught a bare `[[ ]]` (ran; `(( ))` was not planted)                   | Yes                                           | Script. Delete the prose once it exists  |
| 6. No `for x in $(cmd)`                           | **Yes.** The same script (ran)                                                                                                          | Yes                                           | Script. As rule 5                        |
| 7. `set -euo pipefail`, without `-e` in reporters | **Presence:** script. Which kind a script is: no                                                                                        | Yes                                           | `shell.md`                               |
| 8. A hook that cannot check exits 2               | Only by each hook's test                                                                                                                | Claude Code hooks, in any language            | `harness.md`                             |
| 9. `--` before a relative file name               | ShellCheck passed `rm "$1"` (ran)                                                                                                       | Yes                                           | `shell.md`                               |
| 10. Functions, then `main "$@"` last              | **Yes:** script                                                                                                                         | Yes                                           | `shell.md` until written; low value      |
| 11. A recipe line is one command                  | **Mostly:** script over the Makefile                                                                                                    | Yes                                           | `harness.md`, with `Makefile` in `paths` |
| 12. Every script has a test for each failure      | **That a test exists:** script. Each failure: no                                                                                        | Yes, but the test's language is the project's | `harness.md`                             |

Of 21 rules, two need no prose now (React 4 and 8) and three more would lose it to small changes (React 5; Shell 5
and 6). The other 16 keep some. All are general; what differs by project is a value: a language, a file, a
platform.

## 7. Recommendation

**Lint first; then short, template-owned `.claude/rules/*.md` with IDs and reasons; surveys only in the template;
departures only in the project's `AGENTS.md`.**

```text
template repository
├── AGENTS.md                      # for work on the template itself
├── copier.yml                     # excludes AGENTS.md on update
├── docs/research/                 # dated surveys: evidence, no rules
├── tests/                         # a project per answer set, with planted mistakes
└── template/
    ├── AGENTS.md.jinja            # skeleton: map, pointers, empty "Departures"
    ├── .oxlintrc.base.json.jinja  # by language
    └── .claude/rules/             # scope, comments, shell; by answer: the languages

generated project                                        owner
├── .copier-answers.yml            # template version    Copier
├── AGENTS.md                      # map, Departures     project
├── .oxlintrc.json                 # extends the base    project
├── .oxlintrc.base.json                                  template
├── .claude/rules/shell-style.md, react-style.md, …      template
├── .claude/rules/<topic>.md       # own rules, own IDs  project
└── docs/adr/, docs/research/      # own decisions, if any: project
```

The pointer in the skeleton, which must stay true for years without an update:

```markdown
`.claude/rules/` holds rules for one kind of file each. Claude Code loads them by itself; any other agent, and
anyone writing through a shell command, reads the matching file first. Files that say so in
their first line belong to the template: do not edit them. To depart from a rule, list its ID and the reason under Departures, which wins.
```

A second pointer, under "Research", names the folder of surveys by its address on GitHub, and says where research of
the project's own goes. Work on a rule needs neither. Without them, though, no file that an agent reads for
every task says that a question may be answered here.

## 8. The best argument against it

**Copies rot, and a rotten rule is worse than none.** Every project holds a frozen copy, fresh only if someone
runs `copier update`. A project left alone for a year still obeys its old rules, and agents follow a stale file
nine times in ten. The Radar has moved this way: to fight "application template decay", agents should "query
centralized, up-to-date information sources" at run time and not have rules hardcoded "into static templates"
(<https://www.thoughtworks.com/radar/techniques/anchoring-coding-agents-to-a-reference-application>). Cloudflare's
standards also live in one place. And since context files do not measurably raise success, one could ship the lint
settings and no prose at all.

**Why it does not win here.** A central source needs network, which the sandbox often lacks, and a project must
work from its own files. Old rules also match old pins: a project that has not updated its rules has not updated
its linter either, unless it bumped the tool on its own. The part to accept is the last: each rule must keep
earning its place.

**What would change this:** projects regularly more than a few releases behind; a network that agents can rely on;
a second main agent that does not read `.claude/rules/`, which would make `docs/rules/` the better home; or a rule
file longer than a page, which means the linter's work is being done in prose.

## 9. Not confirmed

- **UNVERIFIED:** that one precedence sentence settles a departure. An eval would show it.
- **UNVERIFIED:** whether a path-scoped rule arrives before the first Write of a new file, and whether `**/*.sh`
  matches inside dot folders. The example in section 4 names them.
- Rule formats for Go and Python were not surveyed. oxlint's rule list was searched by keyword, so "no rule found"
  is not proof that none exists.
