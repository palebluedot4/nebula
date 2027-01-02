---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - template/AGENTS.md.jinja
  - template/docs/harness.md.jinja
  - template/.claude/hooks
  - template/.claude/rules/dependencies.md.jinja
watches: claude-code
---

# AI harness: what holds for any repository

Which controls on how coding agents work are worth having, what can enforce them, how do third-party skills come in, and where do hard rules belong?

First surveyed 2026-12-31 for one repository. Every external source was opened again on 2027-01-01, the corrections were applied, and only what holds for any repository was kept. What this file says of `AGENTS.md` was checked again on 2027-01-02. A local test carries its own date. Claude Code was at 2.1.358 (2026-12-24). **UNVERIFIED** marks what was not confirmed.

## Answer

- **Whether the gate can be enforced on GitHub depends on visibility.** A public repository on the free plan can protect `main`; a private one cannot.
- **Third-party skills come in per project, and only where they are used.** One that shapes what the agent writes is a committed copy at a release tag, so each update arrives as a diff to read. A service's guide to itself is its plugin, turned on locally in the projects that use the service. Which of the two a skill is, is this survey's judgment. The template has none: `review-change` uses a plugin if the user has it. The rule is DEP-9.
- **Hard rules belong in `AGENTS.md`**, one plain sentence each, and are enforced elsewhere wherever a tool can do it. How to do a kind of work is not a hard rule: it belongs in a rule file or a skill, which `AGENTS.md` names (added 2027-01-02; section 4).
- **Each control says why it exists, how we know it works and what it misses**, in `docs/harness.md`.

## 1. Facts about Claude Code that a template rests on

- **It reads `AGENTS.md` by itself** since 2.1.277 when there is no `CLAUDE.md`. Ship no `CLAUDE.md`: a setup tool that finds one may write there instead of in `AGENTS.md`. This survey said that the page tells you to remove one that holds only the import. It is milder: "you can leave it", and remove it "if it contains nothing else", unless some sessions cannot load `AGENTS.md` by themselves. Two limits: a `CLAUDE.md` or `CLAUDE.local.md` in the project or a directory above it switches `AGENTS.md` off, unless a user sets "Project instructions" to read both, which a project cannot do for them; and versions before 2.1.277 do not read it. <https://code.claude.com/docs/en/memory#agents-md>
- **Turn attribution off with the object form**, `commit: ""`, `pr: ""` and `sessionUrl: false`. The short form, `"attribution": false`, exists since 2.1.281, and older versions skip the whole settings file that holds it, deny rules included. <https://code.claude.com/docs/en/changelog>, <https://code.claude.com/docs/en/settings-reference#attribution>
- **No commit credits an AI**, as a decision and not only a setting: the engineer answers for the change. Kubernetes forbids it in writing, both "Listing AI tooling as a co-author" and trailers such as `assisted-by` and `co-developed` (read 2027-01-01). It also asks for AI use to be disclosed in the pull request, so check the rules of a project before contributing to it. Google's patching page and Go's contribution guide say nothing about AI (read the same day). <https://www.kubernetes.dev/docs/guide/contributing/>, <https://opensource.google/documentation/reference/patching>, <https://go.dev/doc/contribute>
- **`onFailure: "block"`** (2.1.295) makes a crashed or timed-out hook block. It has no effect on `Stop`, so a broken Stop hook always lets Claude finish. After an edit it reports the failure and undoes nothing. The default timeout of a command hook is 600 seconds. <https://code.claude.com/docs/en/hooks#block-the-action-when-a-hook-fails>
- **A `Read` deny rule also blocks Edit and Write** on that path, but not NotebookEdit, nor `grep -r` from the parent folder, nor a script that opens the file. <https://code.claude.com/docs/en/permissions#read-and-edit>
- **An allow rule is applied before auto mode's classifier**, except very broad ones such as `Bash(python*)`. <https://code.claude.com/docs/en/permission-modes>
- **`ask` on `git push` prompts even in auto mode**, but `git -C . push` gets past a rule for `git push *`, so the template has one for each. Permission rules match text. <https://code.claude.com/docs/en/permissions>
- **The sandbox** limits accidents and "isn't a security boundary"; hooks run outside it. <https://code.claude.com/docs/en/sandboxing> Since 2.1.341 sandboxed commands cannot read saved SSH and cloud logins by default. Anthropic's example leaves `autoAllowBashIfSandboxed` off (2026-12-16); auto mode ignores the setting since 2.1.345. <https://claude.dev/blog/rethinking-claude-code-best-practices/>, <https://code.claude.com/docs/en/sandbox-setup>
- **`/doctor prompt-audit`** (2.1.283) finds instructions that are outdated, contradict each other or name missing files. Anthropic advises a rerun at each new model (2026-12-16). <https://claude.dev/blog/rethinking-claude-code-best-practices/>
- **Extra verification costs.** In a support-desk benchmark a reviewer on every tool call raised cost by about 89% with no gain in accuracy (2026-12-08). <https://claude.dev/blog/unhobbling-agent-harnesses/>
- **A stale instruction is followed.** In 320 runs on 40 purpose-built Python projects, 90.1% of the agents' choices followed a stale file over the code. One sentence giving the existing code precedence raised the choices that follow the code from 4.2% to 91.4%. That sentence stood in the user's own file, not the project's. Claude Code with Sonnet 5.5 and Codex with GPT-6 Sol; the figures were checked in the full text on 2027-01-02. <https://arxiv.org/abs/2610.30571>

## 2. What can enforce the gate on GitHub's free plan

| Feature                               | Private                                                     | Public                  |
| ------------------------------------- | ----------------------------------------------------------- | ----------------------- |
| Rulesets, protected branches          | No                                                          | Yes                     |
| Environments and their secrets [1]    | No                                                          | Yes                     |
| Actions on standard runners [2]       | $12 a month at $0.006 a minute; stops there without payment | Free                    |
| Secret scanning [3]                   | No                                                          | Yes, runs automatically |
| Push protection [4]                   | No                                                          | Yes, by default         |
| Dependabot alerts and updates [4] [5] | Yes; its jobs use no Actions minutes                        | Yes                     |

[1]: https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments
[2]: https://docs.github.com/en/billing/concepts/product-billing/github-actions
[3]: https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning
[4]: https://docs.github.com/en/code-security/getting-started/github-security-features
[5]: https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-on-actions

In a private repository, what is left, strongest first:

1. **A deploy job with `needs: check`.** It cannot keep a bad commit off `main`, but it keeps one from being deployed, as long as nothing deploys from a laptop.
2. **`pre-push` running the gate.** It covers commits made by hand and what the Stop hook let through. `--no-verify` skips it, it checks the working tree and not the commits, and each clone must set `core.hooksPath` once.
3. **The Stop hook.** Claude only, and it lets go on a crash or a timeout.

Dependabot applies a cooldown of 3 days to version updates by default, and none to security updates. <https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference>

## 3. Third-party skills

| Route                              | Version you get                                                                                                               | In git, and in a fresh clone or CI                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Claude Code plugin [6]             | Follows its marketplace. Auto-update is on for most of Anthropic's own and those added from claude.ai, off for most others    | Only settings. Each user installs it                                                       |
| `skills` CLI, v1.13.1 [7]          | Latest commit, or `owner/repo@tag`. Moves on `skills update`                                                                  | A copy in `.agents/skills`, a link in `.claude/skills`, and `skills-lock.json` with a hash |
| `gh skill`, preview [9]            | Latest release, or the default branch if there is none, or `--pin`. `update` asks, except with `--all`, and skips pinned ones | A copy, with its source in the frontmatter                                                 |
| Copy by hand, submodule or subtree | What was copied or linked                                                                                                     | The files, or a link that each clone and CI must fetch                                     |
| Per user                           | As the route used                                                                                                             | Nothing                                                                                    |

[6]: https://code.claude.com/docs/en/plugins/loading#when-auto-update-runs
[7]: https://github.com/vercel-labs/skills/blob/main/docs/commands.md
[9]: https://cli.github.com/manual/gh_skill_update

- The link is needed because Claude Code documents only `.claude/skills`.
- **A lock file is not always a pin.** `skills` records the commit only since 1.9.0. Without it, a restore fetches the latest commit on the ref.
- **A committed copy in `.agents/skills` is common.** Next.js, PostHog, Supabase, Airflow, Astro and OpenAI's Agents SDK for Python keep skills there. How many are third-party was not counted.
- **Anthropic:** "Pin dependencies to specific versions, with automated upgrade pull requests", and "Handle MCP servers, plugins, and skills the same way" (2026-11-23). <https://claude.com/resources/articles/enterprise-guide-to-securing-coding-agents> With auto-update on, "the files you reviewed can change on disk". <https://code.claude.com/docs/en/plugins/security>
- **What has gone wrong.** JFrog reports about 10,000 malicious skills on skills.sh, of which it confirmed 4,628 (2026-12-21, updated 12-24). One repository's skills were clean until a commit added the loader to all 17. Snyk had found 76 malicious payloads in a scan of 3,984 skills. Install counts and audit badges are no proof. <https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/>, <https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/>

**Following the latest, safely:** before the first install, check the owner and the repository's age, and read every file. After that, read the diff of `SKILL.md` and any script before merging an update.

**humanizer** (<https://github.com/blader/humanizer>): MIT, English only. The latest release is v5.0.2 (2026-12-19). `main` has moved since, so take the tag. Its folder holds only `SKILL.md`. It had three releases in one week, and 4.0.0 reversed its rule against adding facts, which is why each diff is read.

**A service's guide to itself**, such as [cloudflare/skills](https://github.com/cloudflare/skills) or [google/skills](https://github.com/google/skills), both read 2027-01-01:

- Neither has a release, and a copy of each skill in every project is more to keep up to date than one plugin. Their plugins also bring MCP servers; Cloudflare's reaches the account's API.
- **Local scope, not project or user.** Run 2027-01-01 with Claude Code 2.1.358, in projects made from this template:
  - `--scope project` lays out all of `.claude/settings.json` anew. `make format-check` then fails, and a later template update conflicts in that file. It also brings a fresh clone nothing: the plugin is not downloaded, and without the marketplace the install fails.
  - `--scope local` writes `.claude/settings.local.json`, which git ignores. The checks pass, the plugin is on in a linked worktree of the project, and off in another project.
  - User scope, the default, turns it on in every project, and a plugin adds tokens "to every session where it's enabled". <https://code.claude.com/docs/en/discover-plugins>
- **Pin the marketplace to a commit.** `#<ref>` takes a branch, a tag or, since 2.1.324, a full commit SHA. Without one, an install takes what the marketplace has that day, and replaces the files that other projects on the machine load. <https://code.claude.com/docs/en/plugins/marketplace-reference>
  - Run 2027-01-01 with a marketplace in a local repository that had a newer commit: `marketplace update`, `plugin update` and an install in a second project all stayed at the pinned commit. Adding the marketplace at another commit is refused until it is removed. After that, one install moved both projects, which used the same plugin.
  - The removal uninstalls every plugin of the marketplace in every project on the machine: one that only a second project used was gone there, although its settings still named it. Its output says that it deletes their saved options, secrets and data.
  - Two cases have no such pin: Anthropic's own marketplaces, whose names are reserved, and a plugin whose marketplace entry points to another repository, where that entry decides the version.
- **What this gives up:** the update is no diff in the project's own history. That is enough for advice on a service, and not for a skill that decides how a project's own text reads (judgment).
- **A copied skill is deleted before its update.** Run 2027-01-01 with gh 2.108.0 and a local skill: `gh skill install --force` writes over the old files and leaves those that the new version dropped, so the diff does not show them.
- **Not solved:** a copied skill that holds scripts is read by ShellCheck, shfmt, oxlint and Ruff, and can fail the gate. No project here has one yet, so the template has no exclusion for it.

## 4. Where hard rules belong

OpenAI treats `AGENTS.md` as a map: "roughly 100 lines" that point into `docs/` (2026-02-11, <https://openai.com/index/harness-engineering/>). That is about knowledge and, in Anthropic's words, about procedures: "A real procedure, like a release, fits better in a skill" (2026-12-16, link below). What else goes where, and the evidence, is in [rules-and-research.md](rules-and-research.md), section 8. For rules that must hold, the sources put a short statement in the file:

- **OpenAI** lists "Constraints and do-not rules" among its contents. <https://learn.chatgpt.com/guides/best-practices>
- **Anthropic:** a "never" there "is still up to the model", so what cannot be broken "should be a deny rule, a hook or a CI check"; and "Keep one plain sentence in CLAUDE.md too, because auto mode and Project threads read it" (2026-12-16). <https://claude.dev/blog/rethinking-claude-code-best-practices/>
- **GitHub**, after more than 2,500 files, recommends three groups: always do, ask first, never do (2025-11-19). The post is about Copilot's custom agents, files with one role each, so it supports less about a project's root file than this survey first took it for. <https://blog.github.com/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/>

So: a "Boundaries" section of a few sentences in `AGENTS.md`, with the enforcement in permissions, hooks or the gate. Not only in a linked document, which an agent may not open before it acts.

## 5. How to record a control

There is no standard. The format of `docs/harness.md` is our own, from these parts:

- **The four kinds:** Böckeler's guides and sensors, computational and inferential (2026-04-02). Grouping by kind shows an empty one. <https://martinfowler.com/articles/harness-engineering.html>
- **Why:** "For the rules you keep, say when they apply and why" (Anthropic, 2026-12-08). <https://claude.dev/blog/unhobbling-agent-harnesses/>
- **Proof:** Palantir's format for security detections requires "true positive validation"; MADR, the decision record format, has an optional "Confirmation". <https://github.com/palantir/alerting-detection-strategy-framework/blob/master/ADS-Framework.md>, <https://adr.github.io/madr/>
- **Misses:** Palantir's "Blind Spots and Assumptions".
- **Remove when:** "every component in a harness encodes an assumption about what the model can't do on its own" (Anthropic, 2026-03-24); "The flywheel needs to remove as well as add" (Thoughtworks Radar, 2026-11-04). Writing the condition down is our addition, and optional. <https://www.anthropic.com/research/harness-design-long-running-apps>, <https://www.thoughtworks.com/radar/techniques/feedback-flywheel>

A single "Evidence" field would hold both who advises a control and whether it works here. Split in two, a control with no proof stands out. Owner, status and review date are left out: with one maintainer they only go stale.

## What would change this

- A new default model, or a Claude Code release that changes hooks, permissions or skills: recheck section 1.
- GitHub changing what the free plan includes: recheck section 2.
- A standard for recording controls: reconsider section 5.
