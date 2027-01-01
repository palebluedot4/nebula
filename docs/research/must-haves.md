---
checked: 2027-01-01
decides:
  - copier.yml
  - template/LICENSE
  - template/SECURITY.md
---

# What a new repository needs from day one

Surveyed 2027-01-01, for a public Copier template that generates small Go, TypeScript, Python and Terraform projects, mostly written by coding agents and maintained by one person.

- "In use" counts five existing repositories of the maintainer, read on the same day: two Go, two TypeScript, two Python (one repository is both Go and Python). None is Terraform.
- The public templates are five maintained Copier templates, all for Python, read at the commits in the Sources section. No Go or TypeScript template with a measured lead in use was found, so the counts describe Python practice.
- Quotes are exact. A statement marked **Inference** is this survey's judgment. UNVERIFIED means that no primary source was read for it.

## Short answer

1. **Missing from the plan:** a LICENSE, a way to report a vulnerability, dependency updates with a cooldown, reachable-vulnerability scanning for Go, one passing test per generated project, and a short list of GitHub settings that no file can carry.
2. **Weakest parts of the plan:** the commit-message hook, markdownlint and Prettier outside TypeScript, `docs/agents/` in every project, and an `AGENTS.md` that describes the repository. The one-line `CLAUDE.md` is no longer needed.
3. **Size:** three independent sources (section 4) report that projects drift from their template. Ship what a tool enforces or a standard requires; leave the rest to a trigger.

## 1. Every candidate item

Strength: **must** (a requirement in a standard), **strong** (a direct recommendation), **some** (named as an option, or one source), **none** (nothing found in the sources read). Letters refer to the evidence list under the tables.

### Files for people and GitHub

| Item                             | Who, how strongly                                                                  | Failure it prevents                               | Cost                   | In use | Verdict                                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------- | ------ | -------------------------------------------------------------------------------------------- |
| README                           | must: Badge; strong: GitHub [a]                                                    | Nobody knows what it is or how to run it          | One page               | 4 of 5 | **Day one**, generated once                                                                  |
| LICENSE                          | must: OpenSSF Baseline level 1, Badge; strong: GitHub [b]                          | Nobody may legally reuse public code              | None after choosing    | 2 of 5 | **Day one** when public; a Copier question that allows "none"                                |
| SECURITY.md                      | must: Baseline level 1 asks for contacts; some: GitHub ("might also consider") [c] | A vulnerability reported in public, or not at all | One short file         | 1 of 5 | **Day one** when public, or once for the whole account [c]                                   |
| CONTRIBUTING                     | must, but one sentence satisfies it [d]                                            | Unwanted pull requests                            | A page that goes stale | 0      | **Leave out the file**; one README sentence. Later: the first outside contribution is wanted |
| CODEOWNERS                       | some: GitHub [e]                                                                   | A change that skips the right reviewer            | One line               | 1 of 5 | **Later**: a second person can approve                                                       |
| Issue and pull request templates | some: GitHub's community checklist [f]                                             | Reports without the facts                         | Up to five files       | 0      | **Later**: two reports arrive without what was needed                                        |
| Code of conduct                  | some: GitHub's checklist [f]                                                       | Unclear conduct rules                             | One file               | 0      | **Later**: a community exists                                                                |
| Changelog                        | must at Baseline level 2, only "when an official release is created" [g]           | Users cannot tell what changed                    | Every change           | 0      | **Later**: the first release that someone else uses                                          |
| ADR folder                       | some: 1 of 5 public templates                                                      | A decision argued again                           | One file per decision  | 3 of 5 | **Later**: the first decision that is hard to reverse. Do not ship an empty folder [h]       |
| GLOSSARY                         | none                                                                               | Two names for one concept                         | Upkeep                 | 1 of 5 | **Later**: a term is misunderstood, by a person or an agent                                  |

### Security and supply chain

| Item                                          | Who, how strongly                                               | Failure it prevents                                   | Cost                                                     | In use                        | Verdict                                                                        |
| --------------------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------ |
| Secret scanning and push protection on GitHub | must: Baseline level 1; strong: GitHub ("At a minimum") [i]     | A key in public history                               | Free when public; a setting                              | Not visible in files          | **Day one** as a setting to check, not a file                                  |
| A local secret scanner                        | some: OpenSSF guide; 1 of 5 public templates ships gitleaks     | The same, before the push and in private repositories | A pinned binary, false alarms                            | 0                             | **Later**: the first credential in a private repository                        |
| Dependabot alerts                             | strong: GitHub ("At a minimum") [i]                             | A known hole nobody hears of                          | None; a setting                                          | At least 1                    | **Day one** as a setting                                                       |
| Dependency update pull requests               | strong: Scorecard risk "High"; 3 of 5 public templates [j]      | Updates too large to take                             | Review time every month                                  | 2 of 5                        | **Day one with CI**: monthly, grouped, with a cooldown                         |
| Lockfiles, and actions pinned by commit       | strong: GitHub, Scorecard [k]                                   | A changed release or tag runs in CI                   | Update noise, which grouping reduces                     | 5 of 5 lock; both with CI pin | **Day one**                                                                    |
| Workflow linters (zizmor, actionlint)         | some: GitHub names Scorecard for the same risk                  | Injection and over-wide tokens in workflows           | Two pinned binaries                                      | 2 of 5                        | **Day one with CI**, since both repositories with CI run them                  |
| Protected main branch                         | must: Baseline level 1; strong: GitHub [l]                      | A red or forced push on main                          | A setting; not on private repositories on the free plan  | 1 of 5 documented             | **Day one** as a setting when public                                           |
| Scorecard workflow, Best Practices badge      | some: OpenSSF guide                                             | Gaps nobody looks for                                 | A workflow; several checks need more than one person [m] | 1 of 5                        | **Later**: others depend on the project                                        |
| SBOM                                          | must only at Baseline level 3, for released compiled assets [n] | Consumers cannot tell what is inside                  | Release tooling                                          | 0                             | **Later**: the first binary or image release that others run                   |
| Provenance (attestations)                     | some: GitHub, with a warning [n]                                | A swapped release file                                | Release workflow                                         | 0                             | **Later**: same trigger                                                        |
| Code scanning (CodeQL)                        | strong: GitHub ("At a minimum") [i]                             | Known bug patterns                                    | Slow; overlaps the linters                               | 0                             | **Later**: the first network-facing service. Not in use, so not in version one |

### Tools and checks

| Item                             | Who, how strongly                                             | Failure it prevents                                      | Cost                                | In use                 | Verdict                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| One check command (`make check`) | strong: Anthropic, OpenAI [o]                                 | Work called done that is not                             | Must stay fast                      | 5 of 5                 | **Day one**                                                                                                                   |
| Make as the task runner          | some: 2 of 5 public templates                                 | Commands kept in someone's head                          | Old Make on macOS                   | 5 of 5                 | **Day one**. just and Task: leave out, no gain found                                                                          |
| CI that runs the same command    | must: Baseline level 2; 5 of 5 public templates [p]           | "Works on my machine"                                    | Minutes, pins                       | 2 of 5                 | **Day one**                                                                                                                   |
| Automated tests                  | must: Badge; strong: OpenSSF [p]                              | A regression, and an agent with nothing to check against | Normal work                         | 5 of 5                 | **Day one**: one real, passing test                                                                                           |
| Type checking                    | strong: Vite, TypeScript, public templates                    | Wrong shapes found at run time                           | Seconds                             | 4 of 4                 | **Day one** (TypeScript, Python)                                                                                              |
| Coverage                         | mixed: Google gives levels, Fowler warns against a target [q] | Untested code nobody notices                             | A number to chase                   | 0                      | **Later**, as a report: tests exist and a bug slipped through. A gate: leave out                                              |
| pre-commit framework             | some: 3 of 5 public templates                                 | Errors found after the commit                            | A second tool installer beside Make | 0 (2 use a plain hook) | **Leave out**: it duplicates `make check` and pins tools a second time                                                        |
| Version manager (mise)           | none in the standards read                                    | Different tool versions per machine                      | A tool everyone must install        | 0                      | **Leave out**: Go, uv and pnpm each fetch their own runtime. Later: two languages in one repository cannot be pinned that way |
| Dev container                    | some: Anthropic; 2 of 5 public templates [r]                  | An unlike machine; an agent with too much reach          | Docker, image updates               | 0                      | **Later**: unattended agent runs, or a second contributor                                                                     |
| .editorconfig                    | none; 0 of 5 public templates                                 | Mixed indentation; shfmt also reads it                   | One file                            | 4 of 5                 | **Day one**: cheap and in use                                                                                                 |
| .gitattributes                   | some: GitHub [s]                                              | CRLF files from Windows; noisy generated diffs           | One line                            | 0                      | **Later**: a Windows contributor, or generated files in diffs                                                                 |

### For agents

| Item                        | Who, how strongly                                       | Failure it prevents                       | Cost                              | In use       | Verdict                                                                                                                  |
| --------------------------- | ------------------------------------------------------- | ----------------------------------------- | --------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| AGENTS.md                   | strong: OpenAI, Anthropic; evidence mixed [t]           | An agent guessing commands and exceptions | Read on every task                | 5 of 5       | **Day one**, very short                                                                                                  |
| `CLAUDE.md` with one import | optional since Claude Code v2.1.277 [u]                 | AGENTS.md ignored on older versions       | One line                          | 5 of 5       | **Leave out**: every version in use reads AGENTS.md directly                                                             |
| Permission rules            | strong: Anthropic [v]                                   | A secret read, a forced push              | Rules match text, not intent      | 5 of 5       | **Day one**, few                                                                                                         |
| Sandbox                     | strong: Thoughtworks (Adopt), Anthropic [v]             | A command that reaches too far            | Setup on Linux; no native Windows | 4 of 5       | **Day one**                                                                                                              |
| Format hook, Stop hook      | strong: Anthropic; Thoughtworks (Trial, April 2026) [o] | Drift, and finishing on a red gate        | Runs on every edit and stop       | 5 and 4 of 5 | **Day one**                                                                                                              |
| `docs/harness.md`           | none by name; some for the idea [w]                     | A control nobody can justify or remove    | Goes stale                        | 3 of 5       | **Day one**, one short entry per control                                                                                 |
| Evals                       | strong: Anthropic, for agents and skills [x]            | A skill that makes work worse             | Model cost, upkeep                | 3 of 5       | **Later in projects**: the first skill written there. In the template repository, test the generated output from day one |

### Evidence

- **[a]** "we recommend that you create a README file for every repository" (<https://docs.github.com/en/repositories/creating-and-managing-repositories/best-practices-for-repositories>)
- **[b]** Baseline OSPS-LE-03.01: "The license for the source code MUST be maintained in the corresponding repository's LICENSE file, COPYING file, LICENSES/ directory, or LICENSE/ directory." (<https://baseline.openssf.org/versions/2026-08-28.html>). GitHub: "without a license, the default copyright laws apply" (<https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository>)
- **[c]** OSPS-VM-02.01: "The project documentation MUST contain security contacts." (same Baseline page). One public `.github` repository can supply SECURITY.md, CONTRIBUTING.md and issue templates to every repository of an account, but "You cannot create a default license file" and the files "are not included in their clones" (<https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/creating-a-default-community-health-file>). Private vulnerability reporting is a separate setting, for public repositories
- **[d]** OSPS-GV-03.01: documentation "MUST include an explanation of the contribution process, or clearly state that public contributions are not accepted" (Baseline)
- **[e]** "Code owners are automatically requested for review when someone opens a pull request that modifies code that they own" (<https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners>). **Inference:** with one maintainer it asks the author to review
- **[f]** <https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/about-community-profiles-for-public-repositories>
- **[g]** OSPS-BR-04.01 (Baseline). The Badge adds that release notes "MUST NOT be the raw output of a version control log" (<https://www.bestpractices.dev/en/criteria/0>)
- **[h]** The template study lists "Empty templates and missing documentation" as a pitfall (<https://arxiv.org/html/2606.14616>, P5)
- **[i]** OSPS-BR-07.01 (Baseline). GitHub: "At a minimum, you should enable the following features, which are available for free for public repositories", then Dependabot alerts, secret scanning, push protection and code scanning (page in [a]). "Public repositories: Secret scanning runs automatically for free"; private repositories owned by a user are covered only on enterprise plans (<https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning>)
- **[j]** Scorecard, Dependency-Update-Tool, risk "High" (<https://github.com/ossf/scorecard/blob/main/docs/checks.md>). Cooldown: "typically ~3 days", because "cooldowns counter the vast majority of malicious package releases" (<https://best.openssf.org/Concise-Guide-for-Developing-More-Secure-Software>). Dependabot now applies 3 days by default, and not to security updates (<https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference>)
- **[k]** GitHub now prefers a workflow lockfile, which "supersedes SHA pinning for repositories that adopt it" (<https://docs.github.com/en/actions/reference/security/secure-use>). None of the five repositories uses one, so version one pins by commit; revisit with the CI survey
- **[l]** OSPS-AC-03.01 (Baseline). Rulesets on private repositories need a paid plan (<https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets>)
- **[m]** Scorecard on Code-Review: "Requiring reviews for all changes is infeasible for some projects, such as those with only one active participant" (page in [j])
- **[n]** OSPS-QA-02.02 (Baseline, level 3). GitHub: "Generating attestations alone doesn't provide any security benefit, the attestations must be verified", and you should not sign "Frequent builds that are just for automated testing" (<https://docs.github.com/en/actions/concepts/security/artifact-attestations>)
- **[o]** Anthropic: "Give Claude something it can run that comes back pass or fail"; the page shows the formatter as a `PostToolUse` hook and the check as a `Stop` hook, which is overridden after eight blocks in a row (<https://code.claude.com/docs/en/best-practices>). Thoughtworks: <https://www.thoughtworks.com/radar/techniques/feedback-sensors-for-coding-agents>
- **[p]** OSPS-QA-06.01 (Baseline, level 2): pipelines "MUST run at least one automated test suite". The Badge requires at least one automated test suite (page in [g])
- **[q]** Google: "There is no 'ideal code coverage number'", with 60% "acceptable" (<https://testing.googleblog.com/2020/08/code-coverage-best-practices.html>). Fowler: "If you make a certain level of coverage a target, people will try to attain it" (<https://martinfowler.com/bliki/TestCoverage.html>)
- **[r]** Even in one, with permission prompts skipped, containers "do not prevent a malicious project from exfiltrating anything accessible inside the container" (<https://code.claude.com/docs/en/devcontainer>)
- **[s]** It "overrides the `core.autocrlf` setting for all repository contributors" (<https://docs.github.com/en/get-started/git-basics/configuring-git-to-handle-line-endings>)
- **[t]** OpenAI: "A short, accurate AGENTS.md is more useful than a long file full of vague rules" (<https://developers.openai.com/codex/learn/best-practices>). A study of coding agents: context files do "not generally improve task success rates, while increasing inference cost by over 20% on average"; "repository overviews ... are not helpful"; the files "are useful for specifying non-standard coding practices" (<https://arxiv.org/abs/2602.11988>)
- **[u]** Of a `CLAUDE.md` that holds only the import: "you can leave it. Remove the `CLAUDE.md` if it contains nothing else" (<https://code.claude.com/docs/en/memory>). Any `CLAUDE.md` in a parent directory stops Claude reading AGENTS.md directly
- **[v]** "keep the enforced set small" (page in [o]). Thoughtworks calls agent sandboxing "a sensible default for all agents" (<https://www.thoughtworks.com/radar/techniques>). Limit: "Bash sandboxing isn't a security boundary" (<https://code.claude.com/docs/en/sandboxing>)
- **[w]** OpenAI keeps "a structured `docs/` directory treated as the system of record" (<https://openai.com/index/harness-engineering/>). Thoughtworks lists "Harness quality evaluation" and warns that controls help "only if they actually work" (page in [v])
- **[x]** "20-50 simple tasks drawn from real failures is a great start" (<https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents>). **Inference:** a new project has no failures yet, so shipped eval cases would test nothing

### Different for a Terraform repository

Only these shared items change. Terraform's own tools and layout are another survey.

- **.gitignore: a different block, day one.** State is "a plaintext file, which includes any secret values you defined"; exclude it from Git (<https://developer.hashicorp.com/terraform/language/manage-sensitive-data>). GitHub's template ignores `.terraform/`, `*.tfstate*` and `*.tfvars`, but leaves saved plans as a comment (<https://github.com/github/gitignore/blob/main/Terraform.gitignore>). Plans hold the same secrets, so ignore them too
- **Lockfile: same verdict, and not to be ignored.** "You should include this file in your version control repository", of `.terraform.lock.hcl` (<https://developer.hashicorp.com/terraform/language/files/dependency-lock>)
- **Local secret scanner: earlier.** The trigger moves from the first credential to the first `apply`, because an apply writes the secrets down (**Inference**)
- **Permission rules: more, day one.** Deny reading state and `*.tfvars`; ask or deny `terraform apply`, `destroy` and `state` (**Inference** from [v])
- **CI: checks without credentials.** A plan on a pull request gives untrusted code cloud access, which OSPS-BR-01.03 forbids. Trigger for a plan job: remote state with short-lived credentials
- **Dependabot: same verdict**, ecosystem `terraform`, for providers and modules (<https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories>)
- **Coverage, SBOM, provenance: leave out**, since nothing is compiled or released

Every other row keeps its verdict.

## 2. What each language adds on day one

### Go

- **`go.mod`:** one `go` line with the full patch version. It is "a mandatory requirement", while a `toolchain` line "only has an effect when the module is the main module and the default toolchain's version is less than the suggested toolchain's version" (<https://go.dev/ref/mod>). So a program needs no `toolchain` line. A library that others import does: a low `go` line, and the newer toolchain beside it. In use: 2 of 2 have only the `go` line
- **golangci-lint:** the released binary, pinned. Its authors say "We don't recommend using `go tool`" and that such builds "aren't guaranteed to work" (<https://golangci-lint.run/docs/welcome/install/local/>). In use: 2 of 2
- **govulncheck:** "a low-noise tool" (<https://go.dev/doc/tutorial/govulncheck>), named first in Go's security practices (<https://go.dev/doc/security/best-practices>). It needs the network, so it belongs in CI and not in the offline check. In use: 1 of 2
- **`go test -race`:** in the same security practices. In use: 2 of 2
- **Layout:** start with `go.mod`, `main.go` and a test in the root. Supporting packages go in `internal/`; a server puts commands in `cmd/` (<https://go.dev/doc/modules/layout>). Do not generate `pkg/` or empty folders. Go's own template tool, `gonew`, is still described as experimental (<https://go.dev/blog/gonew>)

### TypeScript

- **`tsc`:** `strict` is the default since TypeScript 6.0 (<https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html>). `tsc --init` also writes `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` and `moduleDetection: "force"` (<https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html>; that 7.x writes the same is UNVERIFIED). One of the two repositories has all of them; use its shared base file
- **Linter:** oxlint is what Vite's React template ships (<https://github.com/vitejs/vite/blob/main/packages/create-vite/template-react-ts/package.json>). In use: 2 of 2
- **Test runner:** Vite's templates ship none. Vitest for bundled code; Node's own runner, stable since Node 20 (<https://nodejs.org/api/test.html>), for scripts. Both are in use
- **pnpm:** the lockfile and a release-age wait, which pnpm sets to one day by default (<https://pnpm.io/supply-chain-security>); the repositories use seven days
- **Layout:** `src/` and the config files. Vite splits the app's tsconfig from the one for its own config. The React site and a plain Node project need different files, so make that a question

### Python

- **uv:** `uv init` now defines a build system and `src/<package>/` for applications too; "Prior to v0.12, uv did not" (<https://docs.astral.sh/uv/concepts/projects/init/>). Commit `.python-version` and `uv.lock` (<https://docs.astral.sh/uv/concepts/projects/layout/>). In use: 2 of 2
- **ruff:** lint and format, with an explicit `lint.select`, as its guide advises, and not `ALL` (<https://docs.astral.sh/ruff/linter/>). Rule categories are still a preview: leave out. In use: 2 of 2
- **Type checker:** pyright, strict, because 2 of 2 use it. ty reached 1.0 on 2026-12-01 and its authors "recommend ty for production use to all users" (<https://github.com/astral-sh/ty/blob/main/CHANGELOG.md>). **Later**, trigger: a trial on one repository finds the same planted errors. Two of the five public templates use ty
- **pytest:** 5 of 5 public templates; in use where there is Python to test (1 of 2)
- **Layout:** `src/` "helps prevent accidental usage of the in-development copy of the code" (<https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/>)

## 3. Planned items with weak or no support

1. **A description of the repository in AGENTS.md: advised against.** See [t]. Anthropic's test: "Could it find this by reading the code?" and "Would it actually go and look? If both are yes, leave it out." (page in [o]). Generate commands, exceptions and limits only, far below the 200 lines Anthropic gives as a ceiling. Thoughtworks lists "Agent instruction bloat" under Caution (<https://www.thoughtworks.com/radar/techniques/agent-instruction-bloat>)
2. **Commit-message hook: no support found** in the platform, security or agent sources; one of five public templates offers it as an option. It is a preference, cheap, and in use in 5 of 5. Keep it as that, and do not call it a best practice
3. **Prettier and markdownlint in Go, Python and Terraform projects: no support found.** The cost is Node.js and pnpm in every project. OpenAI does lint its docs, but for being "up to date, cross-linked, and structured correctly", which markdownlint does not check. Keep them, since 5 of 5 use them and the maintainer accepted Node; they are the first to go if a project must live without Node
4. **`docs/agents/`: no support found as a default.** It serves one skill collection, and 2 of 5 repositories have it. So the template does not have it, not even as a question. Thoughtworks lists importing skill libraries wholesale under Caution (page in [v])
5. **`docs/harness.md`: support for the idea only.** Generate entries for the controls that ship, and test that each still exists. Research and history stay in the template repository
6. **Several languages in one template repository: advised against.** The template study lists "Multiple templates in a single repository" as a pitfall, because it "can negatively impact discoverability, maintenance, and reuse", and suggests a family with a common core (<https://arxiv.org/html/2606.14616>, P3 and G5). **Inference:** one Copier template with conditions is that common core as long as most files are shared, and it is what lets one change reach every project. Split when a change for one language keeps breaking another
7. **`failIfUnavailable` for the sandbox in a public template:** Claude Code then does not start where the sandbox is unsupported, native Windows included (<https://code.claude.com/docs/en/settings-reference>). Right for one maintainer; say so in the README

Well supported and unchanged: the check command, format and Stop hooks, permission rules, the sandbox, pinned tools, a linter per language, CI, README, .gitignore. ShellCheck and shfmt have no source here beyond use (5 of 5), and are needed because the hooks are shell.

## 4. Large templates, and the size of this one

What the sources say:

- **Drift starts at once.** "As soon as teams instantiate them, they start fall out of sync with upstream improvements. Harness templates would face the same versioning and contribution problems, maybe even worse" (<https://martinfowler.com/articles/harness-engineering.html>)
- **Thoughtworks names it "application template decay"** and advises "separating lean, structural scaffolding templates from evolving platform configuration rules" (Trial, November 2026: <https://www.thoughtworks.com/radar/techniques/anchoring-coding-agents-to-a-reference-application>)
- **Red Hat:** "As the drift becomes wider, it gets increasingly harder to take updates", and it "hurts the early adopters of the platform more" (<https://www.redhat.com/en/blog/designing-golden-paths>)
- **Google Cloud:** "in a small organization with few services ... the cost of building a Golden Path may exceed the benefits"; build one "if you have several services that look similar" (<https://cloud.google.com/blog/products/application-development/golden-paths-for-engineering-execution-consistency>)
- **CNCF:** "Seek to build the thinnest viable platform layer" (<https://tag-app-delivery.cncf.io/whitepapers/platforms/>)
- **Microsoft** asks for templates that "start right and stay right", so updating is part of the design (<https://learn.microsoft.com/en-us/platform-engineering/engineering-systems>)
- **The other side:** in the template study, the best-scoring repositories "consistently adopted established software engineering practices", linting, tests and CI among them (G1). So small does not mean bare

What is not known: no study was found that measures how fast generated projects drift, or that relates a template's file count to its upkeep. The template study measures code issues, not drift. The claim that large templates decay faster rests on expert opinion.

What follows (**Inference**):

1. **Aim for few generated files.** A project in one language has about 40. The public templates hold 19, 26, 42, 49 and 60 files, optional ones included. The two smallest still have CI, tests, a linter and a type checker
2. **A file earns its place** if a tool enforces it, a standard requires it, or three of the five repositories already have it. Everything else gets a trigger
3. **Split by who changes a file later.** Files the template keeps updating hold no project text; files the project edits are generated once. Each file that both sides edit is a future conflict
4. **Put versions in few places**, so an update touches few lines
5. **Release the template with version tags and notes** (G6 in the study)
6. **Remove as well as add.** Thoughtworks says of harness rules: "The flywheel needs to remove as well as add" (page in [v]). At each release, ask of each file what broke without it

## Only fashionable

Common in templates or posts, but no failure here calls for them: mise, just or Task, the pre-commit framework beside Make, a dev container for one machine, badges other than the two that [writing-readmes.md](writing-readmes.md) keeps, SBOM and attestations without releases, a coverage gate, empty `docs/adr/` folders, a code of conduct with no community, issue forms for one person, large imported skill collections, and AI-written repository overviews.

## Sources not linked above, and limits

- Public templates, at the commits read: `pawamoy/copier-uv` 7579782, `scientific-python/cookie` 11a8d7d, `jlevy/simple-modern-uv` f5532a5, `superlinear-ai/substrate` ad9b9f6, `DiamondLightSource/python-copier-template` 473a712. The last commits are from December 2026, except substrate's, from August
- Spotify: a Golden Path is "the 'opinionated and supported' path to 'build something'" (<https://engineering.atspotify.com/2020/08/how-we-use-golden-paths-to-solve-fragmentation-in-our-software-ecosystem>). It gives no list of files
- UNVERIFIED: AWS's golden-path guidance, which could not be fetched; how widely any of these templates is used; and whether GitHub's settings above are on in the existing repositories, since only files were read
- Scorecard, the Vite template and the ty changelog were read on their main branches, which move
