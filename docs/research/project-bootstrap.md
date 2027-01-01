---
checked: 2027-01-01
decides:
  - copier.yml
watches: copier
---

# Where shared project setup lives

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Several small projects need the same agent harness, tools and rules. Where is that defined, so that a new project starts with it and an old one can still receive changes?

**Answer.** In one public Copier template repository. Every generated file is committed in the project, so it works in CI, in a cloud session and on another machine. The surveys and decisions behind it stay in the template repository. How to build and update the template safely is in [copier.md](copier.md).

**The simpler fallback** is a GitHub template repository. Creating a project is as fast, but nothing can be updated afterwards. It is the better choice when there are few projects or the template hardly changes.

**Method.** Official documentation, release notes and papers, opened on the survey date. "Ran" means a local test. **UNVERIFIED** marks what was not confirmed.

## 1. What goes in which layer

| Layer                             | Holds                                                                 | How it changes                      | Seen by CI and cloud sessions                                                                                                        |
| --------------------------------- | --------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Copier template**               | Make targets, linter settings, CI, hooks, `.claude/`, first-time docs | `copier update`, then a diff review | Yes, the files are in the repository                                                                                                 |
| User level (`~/.claude/`)         | One person's preferences and general skills                           | Once per machine                    | No ([cloud environments][cloud])                                                                                                     |
| Dependabot                        | Each project's own packages and actions                               | Pull requests                       | Not relevant                                                                                                                         |
| Claude Code plugin                | Not in version one                                                    | Marketplace                         | A cloud session does not add a marketplace the repository declares, but since 2.1.335 it loads plugins committed in `.claude/skills` |
| Reusable workflow, config package | Not in version one                                                    | A changed reference or version      | Yes                                                                                                                                  |

The test for user level or repository: **what CI or a cloud session must also follow belongs in the repository.**

## 2. Template tools

| Tool                    | Updates an existing project                                              | On a conflict                            | Files per language           | Latest, and state                                     |
| ----------------------- | ------------------------------------------------------------------------ | ---------------------------------------- | ---------------------------- | ----------------------------------------------------- |
| **Copier**              | **Yes**, `copier update`, by Git tag ([docs][cup])                       | Inline markers (default) or `.rej` files | Jinja in file names and text | 9.19.3, 2026-12-27, active                            |
| Cookiecutter            | Not by itself ([comparison][ccmp], written by Copier)                    | None                                     | Jinja in file names          | 2.7.1, 2026-03-04                                     |
| Cookiecutter with cruft | Yes, `cruft update`, a three-way merge ([README][cruft])                 | Markers or rejected hunks                | As Cookiecutter              | 2.17.0, 2026-12-27; the one before is from 2024-12-25 |
| GitHub template         | **No**: one first commit and [unrelated histories][ghtpl]                | None                                     | No, it copies everything     | Built in                                              |
| projen                  | Yes: configuration is a program that writes the files ([README][projen]) | Generated files are not edited           | In the program               | Active, still 0.x                                     |

Copier is the one that updates existing projects, keeps their edits, picks files by a question and is actively released. Renovate has a [Copier manager][ren] that opens a pull request for a new template tag; whether the hosted app can run Copier is UNVERIFIED.

## 3. Sharing by reference instead of copying

- **Reusable workflows** work for a personal account. A public one can be called by anyone; a private one only by private repositories of the same owner ([settings][gha]). A commit SHA is the safest reference ([reuse][reuse]). The cost is that a project no longer works on its own.
- **golangci-lint** has no `extends` in its v2 [schema][gcl]. **Prettier** shares through an npm package ([docs][pshare]). **oxlint**'s `extends` takes file paths ([docs][oxc]). **markdownlint**'s takes a path or an installed package ([README][mdl]).
- **Renovate** can extend a preset from another repository ([docs][rpre]); Dependabot's [options][dopt] have nothing like it.

For a few lines of settings, copying costs less than publishing a package.

## 4. Git hooks

| Way                           | What each clone needs                  | Note                                                                              |
| ----------------------------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| **`core.hooksPath`** (chosen) | One `git config`, done by `make setup` | The hook is committed in the project. Set globally, it disables each `.git/hooks` |
| Hook in `~/.gitconfig`        | Nothing                                | Since Git 2.54 ([git-hook][ghook]). It runs beside a `core.hooksPath` hook (ran)  |
| lefthook, pre-commit          | An install                             | A second tool that pins tools                                                     |
| husky                         | Node.js                                | Last release 2024-11                                                              |

The hook in `~/.gitconfig` is the least work, but it lives on one machine, and each project has to work without that. It can only be an extra. A hook is a reminder in any case; `make check` in CI is the gate.

## 5. Instructions for agents

- **`AGENTS.md` is the one source.** Since 2.1.277 Claude Code reads it when there is no `CLAUDE.md`; one that holds only an import can go. With a `CLAUDE.local.md` present `AGENTS.md` is no longer read by default ([memory][mem]).
- **Short, and only what the code does not show.** Anthropic advises under 200 lines a file ([memory][mem], [best practices][bp]). An import helps order, not context size.
- **`/init` gives a starting point,** to be cut down afterwards.
- **What must happen goes in a hook or in CI.** `CLAUDE.md` is context, not enforcement ([memory][mem]).
- **Plugins** carry skills, hooks and agents, but not a `CLAUDE.md` ([components][pcomp]). Declaring one in settings does not install it: each machine still does that ([loading][pload]). So a skill that a project needs goes in its own `.claude/skills/`.

## 6. Evidence

**For:**

- Spotify's Golden Path exists so that teams stop solving the same setup again ([2020-08-17][spot]).
- CNCF's platform paper calls a project template with documentation a golden path, and asks for the thinnest layer that works ([paper][cncf]).
- Thoughtworks put shared instructions for agents in Adopt in April 2026 and advised placing `AGENTS.md` in the service template. That entry is [not in the current edition][radar1].

**Against, or a warning:**

- **Templates decay.** In November 2026 Thoughtworks moved "anchoring coding agents to a reference application" [to Trial][radar2] for this reason: keep the template lean and keep changing rules where an agent can look them up. This is the strongest argument against the answer above. It is why the template stays small and why `copier update` has to be cheap.
- **Context files may not help.** A study found no significant gain in success and over 20% more cost; overviews of the repository did not help. Files written by people beat generated ones (p = 3.8%), but not having no file at all (+2.4%, p = 21%), and Claude Code was the one agent that did not improve with them ([arXiv 2602.11988 v3][a1]).
- A smaller study, of 10 repositories and 124 pull requests, points the other way: a median run time 28.64% lower and 16.58% fewer output tokens ([arXiv 2601.20404 v2][a2]).

Together: write little, and only what is not standard.

## 7. Where research and decisions go

- **For all projects:** in the template repository. **For one project:** in that project.
- A conclusion becomes a setting or a rule in the template. A project gets that, not the survey, so an agent does not read research to do its work.
- The template repository is public, so a link to a survey opens from anywhere.

## 8. What would change this

- **The same block changes together in three or more projects, and updates are a burden:** a reusable workflow or a config package. The number is a judgment.
- **A skill or hook is wanted by other people:** a plugin.
- **Too many projects to update by hand:** Renovate's Copier manager.
- **Hardly any template changes in a year:** a GitHub template is enough.

[a1]: https://arxiv.org/abs/2602.11988
[a2]: https://arxiv.org/abs/2601.20404
[bp]: https://code.claude.com/docs/en/best-practices
[ccmp]: https://copier.readthedocs.io/en/stable/comparisons/
[cloud]: https://code.claude.com/docs/en/cloud-environments
[cncf]: https://tag-app-delivery.cncf.io/whitepapers/platforms/
[cruft]: https://github.com/cruft/cruft
[cup]: https://copier.readthedocs.io/en/stable/updating/
[dopt]: https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference
[gcl]: https://golangci-lint.run/jsonschema/golangci.jsonschema.json
[gha]: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository
[ghook]: https://git-scm.com/docs/git-hook
[ghtpl]: https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template
[mdl]: https://github.com/DavidAnson/markdownlint
[mem]: https://code.claude.com/docs/en/memory
[oxc]: https://oxc.rs/docs/guide/usage/linter/config.html
[pcomp]: https://code.claude.com/docs/en/plugins/components
[pload]: https://code.claude.com/docs/en/plugins/loading
[projen]: https://github.com/projen/projen
[pshare]: https://prettier.io/docs/sharing-configurations
[radar1]: https://www.thoughtworks.com/radar/techniques/curated-shared-instructions-for-software-teams
[radar2]: https://www.thoughtworks.com/radar/techniques/anchoring-coding-agents-to-a-reference-application
[ren]: https://docs.renovatebot.com/modules/manager/copier/
[reuse]: https://docs.github.com/en/actions/how-tos/reuse-automations/reuse-workflows
[rpre]: https://docs.renovatebot.com/config-presets/
[spot]: https://engineering.atspotify.com/2020/08/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem
