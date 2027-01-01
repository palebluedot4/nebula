---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/dependencies.md.jinja
  - template/.github
  - template/pnpm-workspace.yaml
watches: dependabot, pnpm, uv
---

# Keeping packages, tools and actions up to date

**Question.** How should a template and the small Go, TypeScript, Python, Terraform and SQL projects made from it stay current, so that Claude Code does not ask the same questions at every update, new releases wait, security fixes do not, and one maintainer spends little time? Where does that policy live?

Surveyed 2027-01-01; every source was opened that day. **[T]** = run that day in a scratch folder: pnpm 12.14.0 and 12.30.1, uv 0.14.0, Go 1.27.5. **[J]** = judgment. **UNVERIFIED** = not confirmed.

## Answer

- **One number: 7 days**, for every kind of release. A security fix is the only exception, and it is taken at once: one with a published advisory, or one that only the project's own release notes name, as pnpm 12.31.0 had, if the flaw matters here.
- **Configuration enforces it** where the tool can: pnpm and uv. Go and Terraform have no such setting, so there the rule asks Claude to check the date.
- **`.claude/rules/dependencies.md` says what Claude decides alone.** Three lines in `AGENTS.md` point to it, because a rule file does not load when Claude only runs a command.
- **Two read-only Make targets:** `make outdated` and `make audit`. No `make update`, no skill, no new tool.
- **Dependabot alerts on in every project,** with or without CI. They need no workflow.
- **No auto-merge.** One pull request a month is cheap to read.
- **Questions are collected.** Claude finishes everything routine, then asks once, about what is left. A "no" is written down, so it is not asked again.

## 1. What the industry does

### The numbers

| Source                                               | Wait                        | Exact words                                                                                            |
| ---------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------ |
| [GitHub, Dependabot default][gh-default], 2026-07-14 | 3 days                      | "Security updates still open immediately, so critical fixes are never delayed."                        |
| [OpenSSF concise guide][ossf]                        | about 3 days                | "Apply a **cooldown** delay (typically ~3 days) for updating components without known vulnerabilities" |
| [CISA on axios][cisa-axios], 2026-04-20              | 7 days                      | "Set `min-release-age=7` in the `.npmrc` configuration file"                                           |
| [CISA on Nx Console][cisa-nx], 2026-05-28            | 3 hours                     | "Wait at least three hours before pulling a new package."                                              |
| [Google Threat Intelligence][google]                 | 1 day                       | "at least 24 hours (1440 minutes)" for npm and pnpm                                                    |
| [pnpm][pnpm-sec]                                     | 1 day, its default          | "delaying updates by 24 hours will most likely prevent you from installing a bad version"              |
| [PyPI][pypi]                                         | 3 days in its example       | "Dependency cooldowns should be paired with a vulnerability scanning strategy"                         |
| [zizmor][zizmor]                                     | 7 days                      | "recommends a cooldown of seven days by default"                                                       |
| [Renovate][ren-bp]                                   | 14 days **if auto-merging** | "Wait two weeks before automerging third-party dependencies"                                           |
| npm, uv                                              | no default                  | [`min-release-age`][npm-cfg] in days; [`exclude-newer`][uv-res]                                        |

NIST gives no number for package age. Its patching guide says "A routine patch does not necessitate immediate installation", but also that delay "makes emergency patching more difficult" ([SP 800-40r4][nist], section 3.5). It treats emergencies as the same procedure "with a highly accelerated schedule". That is the shape used here: one routine, one fast lane.

### How fast bad releases were caught

| Release                                 | Live for                     | Source                         |
| --------------------------------------- | ---------------------------- | ------------------------------ |
| chalk, debug (npm, 2025-09)             | about 2 hours                | [GitHub][gh-case]              |
| Nx (npm, 2025-08)                       | about 4 hours                | [Datadog][datadog]             |
| tj-actions (action, 2025-03)            | 3 days                       | [Woodruff][yoss]               |
| Trivy binary; trivy-action (2026-03-19) | about 3; about 12 hours      | [advisory][trivy]              |
| litellm (PyPI, 2026-03-24)              | 2 h 32 min                   | [PyPI][pypi]                   |
| telnyx (PyPI, 2026-03-27)               | 3 h 42 min                   | [PyPI][pypi]                   |
| axios (npm, 2026-03-31)                 | 2 h 54 min                   | [post-mortem][axios]           |
| keyv worm (npm, 2026-08)                | about 4 hours                | [cooldowns.dev][cd], secondary |
| Kong Ingress Controller; xz-utils       | about 10 days; about 5 weeks | [Woodruff][yoss]               |
| boltdb look-alike (Go, 2021-11)         | over 3 years                 | [Socket][socket-go]            |

GitHub reviewed "21 widely reported supply chain incidents between 2018 and 2026" and chose 3 days as "past the window where most of these attacks live". Woodruff's ten cases: 7 days stops eight, 14 days stops nine.

### Is 7 right?

**Yes, though 3 would do nearly as well [J].** Between 3 and 7 days the tables show only tj-actions, at the edge. But with a monthly routine the extra four days cost nothing, security fixes skip the wait, and zizmor's default passes without configuration.

**One number for every kind [J]:**

- **Patch or minor.** An attacker chooses the version number, and most cases above were patch releases.
- **Major.** Waiting longer does not answer the real question, which is whether to migrate. So it is a question, not a longer wait.
- **Development tools.** They run on the maintainer's machine, beside its credentials. No discount.
- **Runtimes.** The same 7 days. Their security releases count as fixes.
- **Actions.** Pinned by commit, so a moved tag cannot reach them; the wait applies to the bump.
- **Go.** Needs it least: after a bad release "no one will be affected until they explicitly update that dependency" ([Go][go-sc]). The Go danger is a look-alike name, which no wait catches.

**Why fixes cannot wait.** The React flaw CVE-2025-55182 was published on 2025-12-03 and was on CISA's list of exploited vulnerabilities on 2025-12-05 ([Rapid7][r7]). A 7-day wait would have been the wrong side of that.

## 2. Enforcement, tool by tool

**pnpm: strong.** `minimumReleaseAge` counts in minutes and covers transitive packages.

- Asked for a version 3 days old, it refused and changed nothing. A plain `pnpm add` took the newest version old enough [T].
- `pnpm outdated` and `pnpm update --latest` only offer versions old enough [T].
- The same setting governs Node in `devEngines`, pnpm in `packageManager`, and actions with `--include-github-actions`, which writes the commit and the tag. An action with releases of 0, 5 and 7 days got the 7-day one [T].
- `pnpm install --frozen-lockfile` also fails when the lockfile holds a version that is too young, so CI catches a bypass [T].
- **Early fix:** `minimumReleaseAgeExclude` takes an exact version, such as `semver@7.8.6`. `pnpm audit --fix=update` adds that line itself; `pnpm update --latest <name>` then moves the exact pin [T].
- **Do not set `minimumReleaseAgeExcludePrune`.** It removed the new line again before the pin had moved [T]. An old line names one version, so it is harmless.
- `trustPolicy: no-downgrade` fails "if a package's trust level has decreased compared to previous releases" ([docs][pnpm-res]). That is a changed publisher, noticed by a tool. The template's packages and eleven other common ones pass [T].
- An unapproved install script fails the install, exit 1 [T].

**uv: strong, with one trap.** `exclude-newer = "7 days"` is relative and also covers `uv tree --outdated` [T].

- A blocked version gives a hint with its publication date [T].
- **Early fix:** `exclude-newer-package = { name = "2026-12-31T00:00:00Z" }`. A date admits the fix and nothing later; `false` would admit everything after it. A young dependency of the fix needs its own entry [T].
- **The trap:** an exemption given only on the command line makes the next `uv lock --check` fail. It must stay in `pyproject.toml` until the release is 7 days old [T].

**Go: nothing built in.** The [proposal][go-hold] is on hold. `@latest` returned a release less than a day old [T]. `go list -m -u` prints each update's date, so checking costs one command [T].

**Terraform: nothing found.** The registry returns `published_at` for a provider [T]. Pin exactly and commit the lock file.

**Dependabot.** `cooldown` is "only available for _version_ updates, not _security_ updates" ([options][db-opt]). With pnpm the two disagree: a security update can [fail][db-16915] because the fix is too young for `minimumReleaseAge`, or [ignore it][db-17110]. Both are open. Claude applies such a fix by hand.

**Tools pinned by digest, and vendored skills.** The digest stops a changed file. The age must be read from the release page.

## 3. How a security problem is noticed

| Check             | Covers                                                    | Needs                     | Gap                                                   |
| ----------------- | --------------------------------------------------------- | ------------------------- | ----------------------------------------------------- |
| Dependabot alerts | npm, Go, Python                                           | A setting; no CI, no file | Actions pinned by commit; Terraform; release binaries |
| `pnpm audit`      | npm, transitive too                                       | Network                   | Runs only when asked                                  |
| `uv audit`        | `uv.lock`, transitive too                                 | Network                   | "experimental", says its own warning [T]              |
| govulncheck       | Go modules and standard library, only what the code calls | Network                   | Go only                                               |
| zizmor, online    | Actions with an advisory, also by commit                  | Token, CI                 | Actions only                                          |
| osv-scanner       | Several lockfiles                                         | **A new tool**            | Adds nothing needed here                              |

- **Alerts are enough as the bell [J].** They are "available for organization-owned and user-owned repositories" ([source][gh-gate]), and mail whoever watches the repository. They are the only check that works while nobody touches a project.
- **After a year without activity GitHub turns alerts off;** "Any push to the repository automatically turns Dependabot alerts back on" ([changelog][gh-pause]).
- **Terraform providers and release binaries have no bell.** The [advisory database][gh-adv] has no Terraform ecosystem. The monthly routine is their only check.
- **Python is less certain.** GitHub's [dependency graph table][gh-graph] does not list `uv.lock`, though [security updates for uv][gh-eco] are listed and a [request to scan it][db-11913] is closed. Whether alerts cover its transitive packages is **UNVERIFIED**, so `make audit` matters more there.
- **The Go standard library:** whether alerts cover it is **UNVERIFIED**; govulncheck does.
- **Turn on malware alerts too.** They are [separate][gh-mal], and cover npm, Go and pip.

**By project.** With CI: alerts, plus zizmor and govulncheck in CI, and Dependabot opens the fix. Without CI, public or private: alerts, and Claude makes the fix. Not on GitHub: only `make audit`.

Do not put `pnpm audit` or `uv audit` in the gate. The gate runs offline, and a new advisory would block unrelated work.

## 4. What Claude does alone, and when it stops

| Situation                                                  | Claude                                                     |
| ---------------------------------------------------------- | ---------------------------------------------------------- |
| Patch or minor, 7 days old, gate green                     | Does it                                                    |
| Newest release is too young                                | Takes the newest one old enough; does not ask              |
| Fix for a published advisory, same major                   | Does it at once, with an exact exemption                   |
| Fix exists only in a new major                             | Stops: explains the risk and the migration                 |
| No fix exists                                              | Reports whether the code is reached; no override by guess  |
| Major version, or a minor of a `0.x` package               | Leaves it, lists it                                        |
| Changed license, new install script, `trustPolicy` failure | Leaves it, lists it. Never adds an approval                |
| Gate red after an update                                   | Finds the package, puts it back, keeps the rest, lists it  |
| New package that the task names                            | Adds it, exact version, 7 days old                         |
| New package nobody named                                   | Standard library or present packages first; else asks once |
| A pin the template owns                                    | Does not touch it; says so                                 |

**"Update the packages".** Claude runs `make outdated` and `make audit`, does every row marked "does it", runs `make check`, then reports. It does not ask first, and it does not commit unless asked.

**A new package during other work** is the riskier case. Google reports that malicious packages "have also tricked AI coding agents" ([source][google]). A wait does not stop a look-alike name; a second look at the name does.

**The question has one form:** package, what changes, Claude's recommendation. All held items go in one message, at the end. A refusal goes under "Held versions" in `AGENTS.md` with its reason, which is read in every session.

## 5. Where each part lives

| Part                                     | Place                                                     | Why                            |
| ---------------------------------------- | --------------------------------------------------------- | ------------------------------ |
| The 7 days, exact pins, trust, scripts   | `pnpm-workspace.yaml`, `pyproject.toml`, `dependabot.yml` | Holds whoever runs the command |
| What to decide, stop conditions, recipes | `.claude/rules/dependencies.md`                           | Needed only during this work   |
| "Read that rule first"; held versions    | `AGENTS.md`                                               | Always in context              |
| What is old, what is vulnerable          | `make outdated`, `make audit`                             | One name in every language     |

**When the rule loads.** A path-scoped rule loads when Claude uses "the Read, Write, or Edit tool on a matching file", or views one with a command such as `cat` ([memory][cc-mem]); the [list][cc-tools] also has `grep`, `head` and `rg`, on one file without a pipe. If Claude changes a file with a shell command, "the path-scoped rule doesn't load". So `pnpm add zod` or `go get` alone loads nothing (inference from that text; no session was run). Hence the lines in `AGENTS.md`.

**Rejected [J]:**

- **A rule without `paths`:** about 30 lines in every session, for work done once a month.
- **A skill:** it would repeat the rule, and would not cover a package added during other work.
- **`make update`:** `pnpm update --latest` also crosses major versions [T], so a blind target breaks the policy.
- **A hook on `pnpm add` and `go get`:** pnpm and uv already refuse. Reconsider if Claude adds a young Go module twice.

## 6. Two levels, no double work

**The template owns** the pins of tools installed by digest, `ci.yml` and its action commits, and the rule file. **A project owns** `package.json`, `pyproject.toml`, `go.mod`, `*.tf` and their lockfiles.

- `package.json` is not updated by Copier after the first copy, so its versions in the template are only starting values.
- `pnpm-workspace.yaml` has both: policy at the top from the template, exemptions and overrides at the end from the project. Edits in different places merged cleanly in this repository's earlier Copier tests; this file was not tried.
- An action bumped by both sides conflicts on one line: take the newer.
- **Monthly order:** the template first, then its release, then in each project `copier update`, then the project's own packages.

**A security fix in a shared tool:** a pull request in the template, merged the same day; a patch release whose notes have "Security" as their first section; then `copier update` in each project, on a branch. `make outdated` reports a newer template, so a project that was missed shows it next time. If a project cannot wait, it changes the pin itself, and the next update meets the same value.

## 7. Auto-merge: no

- **For it.** Renovate's maintainers "recommend you enable automerge for any dependency update where you would select "merge" anyway", with a 14-day wait. GOV.UK [auto-merges][govuk] some updates and says human review "may not offer significant security benefits".
- **Against it.** GitHub lists "reviewing updates before they merge" among the steps to add to a cooldown ([case for a cooldown][gh-case]), and its [example][gh-auto] is safe only with required status checks. Private repositories on the Free plan have neither those nor auto-merge ([source][gh-am]). It would also need a workflow with write access.
- **For one maintainer [J]:** it saves one click a month, and small projects have few tests, so a green gate proves little. Reconsider when a project has good tests, required checks and more than about four such pull requests a month; then wait 14 days.

GitHub describes this same rhythm, grouped and monthly: "If the whole batch is green, you merge once and you're done" ([article][gh-tame]).

## 8. Ready to paste

### `.claude/rules/dependencies.md`

```markdown
---
paths:
  - "**/package.json"
  - "**/pnpm-workspace.yaml"
  - "**/pyproject.toml"
  - "**/go.mod"
  - "**/terraform.tf"
  - "**/.terraform.lock.hcl"
  - ".github/dependabot.yml"
  - ".github/workflows/*.yml"
---

# Dependencies

This file belongs to the template: do not edit it. A rule listed under
Departures in `AGENTS.md` does not apply here.

- **DEP-1. Wait 7 days.** Take the newest release that is at least 7 days old,
  without asking: most bad releases are caught within days. pnpm and uv enforce
  it. For Go, Terraform and actions, read the publication date first.
- **DEP-2. Take a security fix at once**, if the major version stays and an
  advisory names it. Some fixes have no advisory: one that only the release
  notes in the project's own repository name counts if the flaw matters here.
  Exempt that one version, never the whole package, and put the advisory ID or
  the link beside it. Before you hold a version back for its age, read its
  release notes for such a fix.
- **DEP-3. Pin exactly, and commit the lockfile.** Never edit a lockfile by hand.
- **DEP-4. Update in this order:** `make audit`, `make outdated`, fixes, then
  patch and minor versions together, then `make check`. If it fails, put back
  the package that broke it and keep the rest.
- **DEP-5. Leave these, and ask about all of them in one message at the end:** a
  major version, a minor of a `0.x` package, a changed license, a new install
  script, a `trustPolicy` failure, a package that broke the gate. Never approve
  a script or loosen a policy to get past an error.
- **DEP-6. A new package needs a reason.** Use the standard library or a package
  already here: each one has to be kept up to date. If the task does not name the package, ask once: name, purpose,
  license, alternative. Check the exact name at its registry; look-alikes exist.
- **DEP-7. Do not bump what the template owns:** tools pinned by
  digest. Say that the template needs the bump.
- **DEP-8. Report** each package with old and new version, every advisory fixed,
  every exemption added, and what was held back and why.

## Taking a fix before it is 7 days old

- **pnpm:** `pnpm audit --fix=update`, then `pnpm update --latest <name>` for a
  direct dependency. If a transitive one remains, `pnpm audit --fix`, then
  `pnpm install --no-frozen-lockfile`.
- **uv:** under `[tool.uv]` add the line below, dated the day after the release;
  change the pin; run `uv lock`.
  `exclude-newer-package = { <name> = "YYYY-MM-DDT00:00:00Z" }`
- **Go:** `go get <module>@<version>`, then `go mod tidy`.
- Remove exemptions older than 7 days at the next update.
```

### `AGENTS.md`

```markdown
## Dependencies

- Before adding or updating a package, tool or action, read
  `.claude/rules/dependencies.md`. It does not load by itself for a command.
- Routine updates need no question. Commit only when asked.
- Held versions: none. <!-- `name` stays on 4: reason -->
```

### `pnpm-workspace.yaml`

```yaml
# A release waits 7 days (in minutes) before pnpm takes it. To take a security
# fix sooner, list its exact version under minimumReleaseAgeExclude.
minimumReleaseAge: 10080
# Fail when a package is published with weaker proof of origin than before.
trustPolicy: no-downgrade
savePrefix: ""
verifyDepsBeforeRun: error
```

### `pyproject.toml`

```toml
[tool.uv]
exclude-newer = "7 days"
add-bounds = "exact"
```

A bare `uv add` then wrote an exact pin, one that was old enough [T].

### `Makefile`, each language's lines only where used

```make
outdated: ## List updates that have waited 7 days; for Go, their dates (network)
	@pnpm outdated --long --include-github-actions || true
	@uv tree --outdated --depth 1
	@go list -m -u -f '{{if and .Update (not .Indirect)}}{{.Path}} {{.Version}} -> {{.Update.Version}} ({{.Update.Time.Format "2006-01-02"}}){{end}}' all | grep . || true
	@uvx copier@9.19.3 check-update --quiet || echo "The template has a newer version, or could not be read."

audit: ## Fail if a locked package has a known vulnerability (network)
	pnpm audit
	uv audit --locked --preview-features audit-command
	go tool govulncheck ./...
```

In Jinja, wrap the Go line in `{% raw %}`. The pnpm, uv and Go listing lines ran [T]. The Copier and `go tool` lines were not run in this form. `pnpm outdated` leaves out releases that are too young; Go does not.

### `.github/dependabot.yml`

As already settled: monthly, one group, `default-days: 7`. Still no npm entry: [#17187][db-17187] is open. With CI, Claude adds the npm updates to Dependabot's pull request.

### Once per repository

In the repository's security settings, turn on Dependabot alerts, malware alerts and security updates. Watch the repository, or no mail arrives.

## 9. The case against, and what would change this

**The best argument against:** two update systems overlap. Dependabot covers Go, Python and actions, while `pnpm update` covers packages, Node, pnpm **and** actions with one setting. Dependabot fails on pinned pnpm 12, lists Terraform only up to 1.15 and uv only as 0.11, and cannot see digests. One could drop its version updates, keep only its alerts, and use the same monthly request to Claude in every project, with or without CI. **Why not yet [J]:** its pull request is also the reminder, and a routine that depends on memory is the first thing one person drops.

### Weak points that stay

- A patient attacker outlasts any wait: xz-utils took five weeks.
- Prose does not enforce the Go and Terraform wait. `go list -m` prints the dates of locked modules offline [T], so a gate check is possible if it is needed.
- After pnpm itself is bumped, install the new version before going on. [js-toolchain.md](js-toolchain.md) records that every pnpm command [hangs][cc-98938] in Claude Code's sandbox when the two differ (not repeated here).

### What would change this

- **3 days instead of 7:** the wait blocks wanted updates more than twice a quarter.
- **Drop Dependabot version updates:** #17187 still open at mid-2027, or its pull request needs repair two months running.
- **pnpm installs the shell tools too:** since 12.26 its [`aqua:` entries][pnpm-tools] lock release binaries with checksums and respect the wait. That would replace hand-kept digests. The trial here failed on GitHub's rate limit, so it is UNVERIFIED, and the feature is weeks old.
- **Go gains a cooldown:** delete the Go half of DEP-1.
- **`uv audit` changes:** drop the preview flag once it is stable.

## Not confirmed, besides the marks above

- That Claude follows the `AGENTS.md` lines before running a bare `pnpm add`. No session was run.
- An early exemption for a Node release in `minimumReleaseAgeExclude`.
- How often `trustPolicy` stops a harmless update over a year; it was only tried on one day's versions.

[axios]: https://github.com/axios/axios/issues/10636
[cc-98938]: https://github.com/anthropics/claude-code/issues/98938
[cc-mem]: https://code.claude.com/docs/en/memory
[cc-tools]: https://code.claude.com/docs/en/tools-reference
[cd]: https://cooldowns.dev/
[cisa-axios]: https://www.cisa.gov/news-events/alerts/2026/04/20/supply-chain-compromise-impacts-axios-node-package-manager
[cisa-nx]: https://www.cisa.gov/news-events/alerts/2026/05/28/supply-chain-compromises-impact-nx-console-and-github-repositories
[datadog]: https://securitylabs.datadoghq.com/articles/dependency-cooldowns/
[db-11913]: https://github.com/dependabot/dependabot-core/issues/11913
[db-16915]: https://github.com/dependabot/dependabot-core/issues/16915
[db-17110]: https://github.com/dependabot/dependabot-core/issues/17110
[db-17187]: https://github.com/dependabot/dependabot-core/issues/17187
[db-opt]: https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#cooldown-
[gh-adv]: https://github.com/github/advisory-database#supported-ecosystems
[gh-am]: https://github.com/github/docs/blob/main/data/reusables/gated-features/auto-merge.md
[gh-auto]: https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions
[gh-case]: https://github.blog/security/supply-chain-security/the-case-for-a-cooldown-why-dependabot-now-waits-before-issuing-version-updates/
[gh-default]: https://github.blog/changelog/2026-07-14-dependabot-version-updates-introduce-default-package-cooldown/
[gh-eco]: https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories
[gh-gate]: https://github.com/github/docs/blob/main/data/reusables/gated-features/dependabot-alerts.md
[gh-graph]: https://docs.github.com/en/code-security/reference/supply-chain-security/dependency-graph-supported-package-ecosystems
[gh-mal]: https://docs.github.com/en/code-security/concepts/supply-chain-security/malware-alerts
[gh-pause]: https://github.blog/changelog/2026-12-08-dependabot-alerts-on-inactive-repos-on-github-com-move-to-cold-storage-ga/
[gh-tame]: https://github.blog/security/supply-chain-security/tame-dependabot-group-your-updates-slow-the-cadence-keep-security-fast/
[go-hold]: https://github.com/golang/go/issues/76485
[go-sc]: https://go.dev/blog/supply-chain
[google]: https://cloud.google.com/blog/topics/threat-intelligence/mitigation-guidance-for-supply-chain-compromise
[govuk]: https://docs.publishing.service.gov.uk/manual/manage-dependencies.html
[nist]: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-40r4.pdf
[npm-cfg]: https://docs.npmjs.com/cli/v11/using-npm/config#min-release-age
[ossf]: https://best.openssf.org/Concise-Guide-for-Developing-More-Secure-Software
[pnpm-res]: https://github.com/pnpm/pnpm.io/blob/main/docs/settings/dependency-resolution.md
[pnpm-sec]: https://github.com/pnpm/pnpm.io/blob/main/docs/supply-chain-security.md
[pnpm-tools]: https://github.com/pnpm/pnpm.io/blob/main/docs/tools.md
[pypi]: https://blog.pypi.org/posts/2026-04-02-incident-report-litellm-telnyx-supply-chain-attack/
[r7]: https://www.rapid7.com/blog/post/etr-react2shell-cve-2025-55182-critical-unauthenticated-rce-affecting-react-server-components/
[ren-bp]: https://github.com/renovatebot/renovate/blob/main/docs/usage/upgrade-best-practices.md
[socket-go]: https://socket.dev/blog/malicious-package-exploits-go-module-proxy-caching-for-persistence
[trivy]: https://github.com/advisories/GHSA-69fq-xp46-6x23
[uv-res]: https://docs.astral.sh/uv/concepts/resolution/#dependency-cooldowns
[yoss]: https://blog.yossarian.net/2025/11/21/We-should-all-be-using-dependency-cooldowns
[zizmor]: https://docs.zizmor.sh/audits/#dependabot-cooldown
