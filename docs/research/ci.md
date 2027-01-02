---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.github
  - .github/workflows/ci.yml
watches: github-actions, zizmor, actionlint
---

# CI for generated projects and for the template (surveyed 2027-01-01, sections 9 to 11 on 2027-01-02)

**Recommendation.** One workflow, `ci.yml`, with one Linux job named `check` that installs the pinned tools with `make tools` and runs `make check`. Jinja includes a setup step per language. Actions are pinned to a SHA with the tag beside it. No macOS, in projects or in the template (the maintainer's decision): every Stop hook already tests it there.

Agreed on 2027-01-02:

- **Changes of documents only.** Generated projects: no skip. This repository: a skip inside the job is safe, on pull requests only, but it would have helped 3 of the first 26 commits. So not for now: the tests were made faster instead. The YAML is in section 9, for the day it pays.
- **The second run, on main:** keep it, in full. Most projects read do the same. It gives the landed commit a result of its own, and it is the only run whose cache every pull request can read (section 10).
- **The Go cache of this repository** is kept between runs (section 11). What it saves on GitHub is not measured yet.

**What this corrects.** The survey said only that a required workflow must not be filtered by path, which left out the two safe ways to skip. It said that main and pull requests are covered "once each", without saying that a merged change is then tested twice, or why. For sections 9 to 11, and the second bullet of section 4, every source was opened on 2027-01-02. The others were not, so `checked` keeps its date.

Marks: [J] = my judgment. [T] = run on the survey date. UNVERIFIED = not confirmed.

## 1. The minimal workflow

| Choice                                                              | Reason and source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `push` to main and `pull_request`                                   | A merged change is tested twice, on purpose: see section 10. Never `pull_request_target`: GitHub says "Avoid using the `pull_request_target` workflow trigger if it's not necessary" ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)). No schedule: a run on unchanged code costs minutes [J].                                                                                                                                                                                                                                                                                                                                                        |
| `permissions: {}`, then `contents: read` on the job                 | "If you specify the access for any of these permissions, all of those that are not specified are set to `none`" ([syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions)). An empty top level makes each new job ask. Scorecard also accepts a top-level `contents: read` ([checks](https://github.com/ossf/scorecard/blob/main/docs/checks.md#token-permissions)).                                                                                                                                                                                                                                                                  |
| Concurrency: cancel on a pull request, one group per commit on main | By default "any existing `pending` job or workflow in the same concurrency group will be canceled" ([concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)). If nothing can block main, each commit there needs its own result [J].                                                                                                                                                                                                                                                                                                                                                                         |
| `timeout-minutes: 15`                                               | The default is 360 minutes ([syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#jobsjob_idtimeout-minutes)).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `ubuntu-latest`                                                     | See below.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Checkout: `persist-credentials: false`, `fetch-depth: 0`            | "The auth token is persisted in the local git config" unless opted out; one commit is fetched by default ([checkout v7.0.1](https://github.com/actions/checkout/blob/v7.0.1/README.md)). Full history is only for the commit-message check.                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Full SHA, tag in a comment                                          | "Pin actions to a full-length commit SHA" is GitHub's advice for repositories that cannot adopt a lockfile ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)). zizmor warns that with a stale comment "tools like Dependabot may silently ignore it" ([audit](https://docs.zizmor.sh/audits/#ref-version-mismatch)).                                                                                                                                                                                                                                                                                                                                    |
| Cache through the setup actions only                                | setup-go caches by default, keyed on `go.mod`, so `cache-dependency-path` must name `go.sum` ([v7.1.0](https://github.com/actions/setup-go/blob/v7.1.0/README.md)). setup-node caches pnpm only when `cache` is set ([v7.2.0](https://github.com/actions/setup-node/blob/v7.2.0/README.md)). setup-uv caches on GitHub-hosted runners by default ([v10.4.2](https://github.com/astral-sh/setup-uv/blob/v10.4.2/README.md)). A pull request's cache "can only be restored by re-runs of the pull request" ([caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)). Do not cache `bin/`: the downloads are small and verified by digest [J]. |
| Setup actions for runtimes, `make tools` for the rest               | One definition of the toolchain, the same as locally.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Runner label.** `ubuntu-latest` moved to Ubuntu 26.04 between 2026-10-19 and 2026-11-19 ([announcement](https://github.com/actions/runner-images/issues/14748)), and a Docker build broke during the rollout ([#15233](https://github.com/actions/runner-images/issues/15233), open). GitHub's advice is "To avoid unwanted migration, users can specify a specific OS version", but it supports only the "latest 2 versions of an OS" ([README](https://github.com/actions/runner-images/blob/main/README.md)).

- I still choose `ubuntu-latest` [J]. The gate's tools are pinned in the repository, so the image supplies little, and a dormant project never needs a commit to keep its CI alive.
- A fixed `ubuntu-26.04` is not free today: actionlint 1.7.12, the newest release and the one pinned, rejects it as an unknown label [T]. `ubuntu-24.04` passes.
- Pin the label in a job that depends on the image itself: apt libraries for a browser, or Docker.

**Lockfiles now beat SHA pins.** Workflow lockfiles (`.github/workflows/actions.lock`) became generally available on 2026-10-28, on Free plans too ([changelog](https://github.blog/changelog/2026-10-28-github-actions-workflow-lockfiles-are-generally-available/)). GitHub calls them "the strongest protection available, and supersedes SHA pinning for repositories that adopt it" ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)). Not in version 1 [J]:

- They need a new tool, the `gh actions-lock` extension ([how-to](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies)).
- zizmor's support "is currently **experimental**" ([usage](https://docs.zizmor.sh/usage/#workflow-lockfiles)).
- The main gain is transitive actions, and all five actions below are plain `node24` actions with none (each `action.yml`, read at its pinned tag).
- Trigger to adopt: zizmor drops "experimental", or a composite action is added. zizmor's own repository already has one ([f5ced1a](https://github.com/zizmorcore/zizmor/tree/f5ced1a65273421fd535a4d5ff03e963f16b0747/.github/workflows)).

## 2. One job; no matrix in projects

- **One job** [J]. `make check` is one fast command that a person runs too. "GitHub rounds the minutes and partial minutes each job uses up to the nearest whole minute" ([pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing)), so six 20-second jobs cost six minutes. One job also gives one check name to require everywhere.
- **Split when** a part needs another environment (Docker, a browser, a database) or takes over about 10 minutes. Put it in its own workflow file.
- Large projects do split: [uv at 26bb5c7](https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/.github/workflows/ci.yml) has a job per check behind a planning job. That pays off for many contributors, not for one.
- **macOS** costs $0.062 a minute against $0.006 for Linux, about ten times ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). The maintainer's machine already tests macOS on every Stop hook; CI adds the Linux half.
- macOS in CI is worth it when a project ships something for macOS, or when a public repository, where it is free, has contributors on both. The template's scripts run on both, but its one maintainer works on macOS, so its CI runs on Linux only.

## 3. Several languages in one template

| Option                                                    | For                                                         | Against                                                                                                                                                                                                                  |
| --------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **A conditional block per language in one file** (chosen) | The project sees only what it uses; one job, one check name | GitHub's `${{ }}` clashes with Jinja                                                                                                                                                                                     |
| A file per language                                       | No Jinja inside a file                                      | `make check` covers all languages, so it would run once per file                                                                                                                                                         |
| A reusable workflow in the template repository            | Fix once, everywhere                                        | The project depends on another repository, which breaks the "works on its own" rule. Lockfiles do not cover such calls ([lockfiles](https://docs.github.com/en/actions/concepts/security/workflow-dependency-lockfiles)) |
| One static file with `if: hashFiles('go.mod') != ''`      | No Jinja                                                    | Every project carries, and updates, actions it never runs                                                                                                                                                                |

- **Jinja clash.** The workflow below fails to parse as a template without escaping. With `{% raw %}` around the text and `{% if %}` between, it rendered for TypeScript, Go, Python, Terraform and all four, and each result passed actionlint and zizmor [T]. Do not change the delimiters globally to `[[ ]]`: Bash uses `[[ ]]` [J].
- **Ownership** [J]. `ci.yml` belongs to the template. Project-specific jobs go in other files, so `copier update` rarely conflicts.
- Node.js is unconditional because Prettier and markdownlint run in every project.

### Terraform

- **Install by digest in `make tools`, not with an action** [J]. `hashicorp/setup-terraform` v4.0.1 defaults to `latest`, and I found no checksum step in its source ([source](https://github.com/hashicorp/setup-terraform/blob/v4.0.1/lib/setup-terraform.js)). It also wraps the `terraform` binary unless told not to ([README](https://github.com/hashicorp/setup-terraform#readme)). The runner's image list does not include Terraform ([26.04](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md)). HashiCorp publishes digests per platform ([1.17.3](https://releases.hashicorp.com/terraform/1.17.3/terraform_1.17.3_SHA256SUMS)): linux_amd64 `c020da3e2b9e6ab1484119034bfe4233aa2b1669fc10e2455edded020ccd0510`, darwin_arm64 `1ec818694f4905a016f34daf131ea6e8a058d1c8fb031eca3b63a19d1f22d184`.
- **Providers are downloads, so they belong in `make tools`:** `terraform init -backend=false -input=false -lockfile=readonly` in each root. `-backend=false` is the documented way to prepare for validation "without accessing any configured backend" ([validate](https://developer.hashicorp.com/terraform/cli/commands/validate)). `readonly` means "suppress the lockfile changes, but verify checksums against the information already recorded" ([init](https://developer.hashicorp.com/terraform/cli/commands/init)); with a wrong hash it failed [T].
- **Commit `.terraform.lock.hcl` with both platforms:** `terraform providers lock -platform=darwin_arm64 -platform=linux_amd64` ([docs](https://developer.hashicorp.com/terraform/cli/commands/providers/lock)). A lock made from a mirror held only this Mac's hash [T], which would fail on Linux.
- **Without credentials or network, after `init`** [T: Terraform 1.17.3, AWS provider 6.75.0, an `s3` backend, a dead proxy]: `terraform fmt -check -recursive`, `terraform validate` and `terraform test` with `mock_provider` pass, the test in 0.9 s. Without the mock, `terraform test` fails: "No valid credential sources found". Mocks need Terraform 1.7 or later and work "without creating infrastructure or requiring credentials" ([mocking](https://developer.hashicorp.com/terraform/language/tests/mocking)).
- **Danger outside CI.** `terraform test` "can create real infrastructure" ([test](https://developer.hashicorp.com/terraform/cli/commands/test)). CI has no credentials, but the maintainer's shell may, and the Stop hook runs the gate. `make check` should clear cloud credentials and require mocks [J].
- **The Claude Code sandbox breaks `validate` and `test`.** Providers talk to Terraform over a Unix socket, which the macOS sandbox blocks: both commands failed inside and passed outside [T]. The setting that opens it is in [sandbox.md](sandbox.md), section 4.
- **Provider cache: not yet** [J]. The AWS provider is a 160 MB archive and 745 MB unpacked [T]. `TF_PLUGIN_CACHE_DIR` avoids repeats, but is "not guaranteed to be concurrency safe" ([config](https://developer.hashicorp.com/terraform/cli/config/config-file)), so run `init` one root at a time. Set it inside `make tools` when there are several roots. Add `actions/cache`, keyed on the lock files, when `init` takes over a minute.
- **`plan` is not part of this gate.** It needs credentials and state. Later option: a separate workflow with OIDC, when a project first deploys from CI.

## 4. Required checks and merging

- **Public:** a ruleset on main that requires `check`. On GitHub Free, rulesets exist for public repositories only; private ones need Pro or Team ([source text](https://github.com/github/docs/blob/main/data/reusables/gated-features/repo-rules.md)). Classic protected branches have the same limit ([source](https://github.com/github/docs/blob/main/data/reusables/gated-features/protected-branches.md)).
- Do not filter a required workflow by path: its checks "stay in a "Pending" state and block merging". A job skipped by `if:` "reports "Success"". A job that depends on a failed job "is skipped and may not block merging", so a job that waits for others needs `always()` ([troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)). What follows from that is in section 9.
- **Private on Free: nothing on GitHub stops a red commit reaching main.** Auto-merge is missing there too ([source](https://github.com/github/docs/blob/main/data/reusables/gated-features/auto-merge.md)). What still holds [J]:
  1. The Stop hook, which runs `make check`. It can be bypassed.
  2. `needs: check` before any deploy or release job. This is the one real barrier.
  3. A result for every commit on main, so the first bad one is obvious. Rule: red main is fixed or reverted before other work.
  4. To get a real block: make the repository public, or pay for Pro (price UNVERIFIED).

## 5. Commit messages

- One script checks a range, as a step in `check`: `base.sha..head.sha` for a pull request, `before..sha` for a push. GitHub defines `before` as "The SHA of the most recent commit on ref before the push" ([webhooks](https://docs.github.com/en/webhooks/webhook-events-and-payloads#push)). The script must handle an all-zero `before` (first push) and one that no longer exists (force push), by checking HEAD alone [J].
- A step, not a job: a separate job costs at least one more billed minute.
- On a direct push CI only reports; the `commit-msg` hook is what prevents.
- **Title.** The default squash message "can include the pull request title" ([merges](https://docs.github.com/en/pull-requests/reference/pull-request-merges)). If a project squash-merges, add a separate `commits.yml` that checks the title and also runs on `edited`, because a rerun replays the old title. If not, turn squash merging off and skip it. `ubuntu-slim` ($0.002 a minute) suits that job.
- Rulesets can also control commit messages, but the rule is documented for Enterprise Cloud ([rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)).

## 6. Dependency updates

**Dependabot, monthly, one grouped pull request, seven-day cooldown**. It is native, needs no token, and its own runs are free ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).

- **Cooldown.** Dependabot now waits 3 days by default, for version updates only, never security updates ([options](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#cooldown-)). zizmor's default minimum is 7 ([audit](https://docs.zizmor.sh/audits/#dependabot-cooldown)), so keep `default-days: 7`.
- **pnpm 12.** Listed as supported (v7 to v12), including the two-document lockfile ([ecosystems](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories#pnpm)). A proxy fix merged on 2026-09-15 ([#16170](https://github.com/dependabot/dependabot-core/pull/16170)). But [#17187](https://github.com/dependabot/dependabot-core/issues/17187), opened 2026-12-09 and still open, reports that every npm job, security updates included, fails when `packageManager` pins a pnpm 12 other than the one in Dependabot's image. **So generate no npm entry yet**; bump by hand. Trigger to add it: #17187 closes and one run succeeds.
- **Go, uv, Terraform.** All supported. The table lists uv `v0.11` and Terraform `<= 1.15.x` ([ecosystems](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories)), behind today's Terraform 1.17.3; whether newer versions fail is UNVERIFIED. An old report that it recorded hashes for one platform only is closed as completed ([#4042](https://github.com/dependabot/dependabot-core/issues/4042)); check the first pull request.
- **Actions in the template.** For actions Dependabot reads `/.github/workflows` and a root `action.yml` only ([options](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference#directories-or-directory--)), so it cannot see `ci.yml.jinja`. The template's own workflow uses the same actions; a test in its `make check` fails when the SHAs differ, and the fix is to copy them across [J].
- **Actions in projects** [J]. Keep the entry, so a project works without the template. When both bump an action to different versions, `copier update` conflicts on that line; take the newer.
- **Binaries pinned by digest.** Dependabot cannot see them. Renovate can, with a custom regex manager that captures `currentDigest` ([docs](https://docs.renovatebot.com/modules/manager/regex/)), but it means a third-party app or a personal access token ([running](https://docs.renovatebot.com/getting-started/running/)). Better: bump them once in the template with the scheduled job of section 7, and let `copier update` carry them [J]. Trigger for Renovate: digest bumps are forgotten for three months, or pnpm stays broken in Dependabot.

## 7. The template's own CI

**Generate and check.** Public templates do this: [copier-uv at 7579782](https://github.com/pawamoy/copier-uv/blob/7579782b6f5bd98fc55459fb00c3ac080280b273/.github/workflows/ci.yml) generates a project and runs its make targets; [substrate at ad9b9f6](https://github.com/superlinear-ai/substrate/blob/ad9b9f61cd4c895a71f98994ab5547b461772eeb/.github/workflows/test.yml) runs a matrix of answers. [python-copier-template at 473a712](https://github.com/DiamondLightSource/python-copier-template/blob/473a7126cb7c8221e2914c04fde5494b89064091/tests/test_example.py) also runs `copier update --vcs-ref=HEAD` in its tests. I found no update test in the first two.

- Each language alone, and all together. Pairs are not worth their time until one breaks [J]. `tests/answers/` also has a set for what those leave out, such as a database or no language. They all run inside `make check`, so CI needs no matrix.
- Copy with `--vcs-ref=HEAD`: by default Copier takes the latest tag ([updating](https://copier.readthedocs.io/en/stable/updating/)). Copier itself comes from the template's `uv.lock`.

**Update from the previous tag.** Generate at the last tag, commit, make a project edit, commit, `copier update --defaults --vcs-ref=HEAD`. Then fail if `git ls-files --unmerged` prints anything, a `.rej` file or a conflict marker exists, or the edit is gone; then run `make tools check`. Do not trust the exit code: Copier leaves conflicts as markers and says "_you should review those manually_ before committing" (same page). Not built: `tests/template-update.test.ts` updates between two versions that it makes itself, conflicts and dropped edits included. Updating from the last real tag waits for the first tag.

**A newer vendored skill.** Not in use: the template vendors none. For the day it does, a scheduled job could open the pull request. GitHub changed the rule on 2026-06-11 ([changelog](https://github.blog/changelog/2026-06-11-bot-created-pull-requests-can-run-workflows-if-approved/)). A pull request made with `GITHUB_TOKEN` now "creates workflow runs in an **approval-required** state", which someone with write access starts from the pull request ([GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)).

| Token                                                                      | CI runs         | Cost in trust                                                                                                       |
| -------------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------- |
| **`GITHUB_TOKEN`** with `contents: write`, `pull-requests: write` (chosen) | After one click | No stored secret; ends with the job                                                                                 |
| GitHub App token, same two permissions, one repository                     | At once         | A private key stored as a secret; zizmor audits its scope ([github-app](https://docs.zizmor.sh/audits/#github-app)) |
| Personal access token                                                      | At once         | Acts as the maintainer; long-lived                                                                                  |

- The click costs nothing here, because the maintainer reads the diff anyway. Unapproved runs expire after 30 days ([approving](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/approve-runs-from-forks)). Trigger for the App: updates often enough that the click annoys.
- **One setting is needed:** "Allow GitHub Actions to create and approve pull requests". It is off by default in a new personal repository ([settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests)). It applies to every workflow there, so all others must stay read-only.
- Use `gh pr create`; zizmor lists `peter-evans/create-pull-request` as superfluous ([audit](https://docs.zizmor.sh/audits/#superfluous-actions)). The GitHub CLI's own repository does the same with `GITHUB_TOKEN` ([bump-go.yml at fea3a83](https://github.com/cli/cli/blob/fea3a83c6647560cbab9245ac8c3056a7c78e646/.github/workflows/bump-go.yml)).
- The job must not execute what it downloads, and must not run `make check` while it holds a write token. A skill is instructions to an agent, so the diff review is the control [J].
- "In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days" ([schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)). Check the Actions tab after a quiet period.
- Later option: Dependabot has updated skills declared in `apm.yml` since 2026-11-03 ([changelog](https://github.blog/changelog/2026-11-03-dependabot-version-updates-support-agent-package-manager/)). Trigger: more than about five vendored skills.

## 8. Cost

- **Public:** standard runners are free, macOS included ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)).
- **Private on Free:** the documentation now gives $12 of compute a month, not minutes, plus 500 MB of artifacts and 10 GB of cache per repository (same page). At $0.006 that is 2,000 Linux minutes, which is how the [pricing page](https://github.com/pricing) still puts it; on macOS it is about 193. It is shared by all of the owner's private repositories.
- Example: a 4-minute `check` costs $0.024, so about 500 runs a month. With no payment method, "usage is blocked once you consume the included compute usage": no surprise bill, but CI stops.
- Scorecard is free for public repositories; private ones need GitHub Advanced Security ([README](https://github.com/ossf/scorecard-action/blob/v2.6.0/README.md)). Offer it only to public projects.

## 9. Skipping when only documents change

### What GitHub does with a required check

| What is skipped                                         | Result for the required check                                                                                                                                                                                                                                                  | Safe?                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| The workflow, by `paths`, `paths-ignore` or `[skip ci]` | "Associated checks stay in a "Pending" state and block merging" ([troubleshooting](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks))                                                                     | No                                           |
| The job, by `if:`                                       | "A job that is skipped will report its status as "Success". It will not prevent a pull request from merging, even if it is a required check" ([conditions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-jobs-with-conditions)) | Yes, but a green `check` then tested nothing |
| The job, because one it needs failed                    | "The dependent job is skipped and may not block merging" (troubleshooting, above)                                                                                                                                                                                              | No, without `always()`                       |
| Steps, by `if:`, in a job that runs                     | The job reports its own result, from the steps that ran [J]                                                                                                                                                                                                                    | Yes                                          |

Steps are the best fit here [J]: one job, one name, no change to the ruleset, and the cheap checks still run. A step's `if` also stops when an earlier step failed: "A default status check of `success()` is applied unless you include one of these functions" ([expressions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#status-check-functions)).

### How to compute the change

- **Pull request.** `HEAD` is GitHub's merge of the pull request, and `HEAD^1` is the commit of main that it was merged into. uv and ruff compare with `HEAD^1`. uv says why: "The event's base SHA can be older, causing changes already in the target branch (including earlier stack layers) to appear in the diff" ([plan.yml at 26bb5c7](https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/.github/workflows/plan.yml)).
- **An error must mean "run everything".** uv again, on a failed `git diff` whose status is lost: it "would hide the exit status, allowing required jobs to be skipped" (same file). `if git diff --quiet …` is right by itself: it exits 1 for a change and 128 for an error, and both lead to the full run [T].
- **A moved file.** `git diff --name-only` follows renames and prints only the new name, so a test moved into `docs/` looks like a document. `git diff --quiet` with excluded paths sees the old one disappear [T].
- **Push.** Do not compute it: run everything. That avoids `before`, which is all zeros on a first push and can be gone after a force push (section 5).
- GitHub's own filter uses "two-dot diffs for pushes and three-dot diffs for pull requests". If the diff has over 3,000 files and the matching ones are not among the first 3,000, "the workflow will **not** run" ([syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#git-diff-comparisons)).
- **Forks.** The comparison needs no token and no network, so it works the same for a fork [J].
- **No third-party action.** `tj-actions/changed-files` was compromised on 2025-03-14 and 15, "impacting over 23,000 repositories", by moving version tags ([CVE-2025-30066](https://github.com/advisories/GHSA-mrrh-fwg8-r2c3)). Before that, a changed file's name could inject a command ([CVE-2023-51664](https://github.com/advisories/GHSA-mcph-m25j-8j63)). Vite and Vitest still use it, pinned to a SHA. `dorny/paths-filter` has no advisory in GitHub's database, but on a pull request it "Uses GitHub REST API" and needs `pull-requests: read` ([README](https://github.com/dorny/paths-filter/blob/master/README.md)). Git does this in one line.

### What others do

Read on 2027-01-02 at the commit named. A deny-list names what may be skipped; an allow-list names what starts the run.

| Repository                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Path rule                                                                                     | On a push to main                                                                                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [uv 26bb5c7](https://github.com/astral-sh/uv/blob/26bb5c78b06c26b55bf29f766eeb5ab703ad0f1d/.github/workflows/plan.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Deny-list for the tests: `docs/`, any `.md` and more. Allow-lists for special jobs            | Tests always run                                                                                                                                               |
| [ruff 77fde8a](https://github.com/astral-sh/ruff/blob/77fde8a7b75657f4f406f9576d02bc00b9391637/.github/workflows/ci.yaml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Deny-list for the tests: `docs/**`, `assets/**`. Allow-lists per part                         | Tests always run                                                                                                                                               |
| [CPython a12aaa0](https://github.com/python/cpython/blob/a12aaa0643277d7d952f8d2c22b20412e44f9a05/Tools/build/compute-changes.py)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Deny-list in a script: `Doc`, `Misc`, `.rst`, `.md`. One `always()` job is the required check | "Getting changed files only makes sense on a pull request": the tests always run                                                                               |
| [React 599f5cd](https://github.com/facebook/react/blob/599f5cd016e136d27f191af4312be13d20284397/.github/workflows/runtime_build_and_test.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `paths-ignore` for another part, on pull requests only                                        | No path rule                                                                                                                                                   |
| [Biome e2e4c25](https://github.com/biomejs/biome/blob/e2e4c2520f0921fb015bb5a38fbd474dab653ffb/.github/workflows/pull_request.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Allow-list, `paths` on the workflow                                                           | [A workflow of its own](https://github.com/biomejs/biome/blob/e2e4c2520f0921fb015bb5a38fbd474dab653ffb/.github/workflows/main.yml), no path rule, more systems |
| [Vite 744c1c3](https://github.com/vitejs/vite/blob/744c1c3c6a98234674b51a081467c4c17e16337f/.github/workflows/ci.yml), [Vitest 6d97ff3](https://github.com/vitest-dev/vitest/blob/6d97ff3ac50fc00a3887efaf8387c33e9a27b44e/.github/workflows/ci.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Deny-list: `docs/**`, `**.md`, most of `.github/**`                                           | Runs, with the same skip                                                                                                                                       |
| [pnpm 12bbd6a](https://github.com/pnpm/pnpm/blob/12bbd6a4770e425159e09711fedb2cd9cb808301/.github/workflows/ci.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Allow-list, and an `always()` job as the required check. The merge queue runs everything      | "re-checked post-merge here"                                                                                                                                   |
| [Flask 49943b5](https://github.com/pallets/flask/blob/49943b5a94413a530761350f04e896f76e8d620e/.github/workflows/tests.yaml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `paths-ignore: ['docs/**', 'README.md']`                                                      | Runs, with the same filter                                                                                                                                     |
| [GitHub CLI dfdeb21](https://github.com/cli/cli/blob/dfdeb21ac541c614fa420a4ebff074904793255e/.github/workflows/go.yml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | None for the tests; `paths` for the linter                                                    | Runs                                                                                                                                                           |
| [Kubernetes, test-infra 68fbc37](https://github.com/kubernetes/test-infra/blob/68fbc37917bc0f543e0b44ebbc2f20f717227e99/config/jobs/kubernetes/sig-testing/integration.yaml)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | None for its integration and verify jobs: `always_run: true`                                  | Periodic jobs                                                                                                                                                  |
| [Copier 33cb975](https://github.com/copier-org/copier/blob/33cb975e0471a5a9ed38de079d5ec0bda8565a4b/.github/workflows/ci.yml), [TypeScript 89f3317](https://github.com/microsoft/TypeScript/blob/89f33179f4362995cc4a9d523e49493f52127b31/.github/workflows/ci.yml), [Prettier 395fd18](https://github.com/prettier/prettier/blob/395fd1869d7207d88155f2176247fb44aced48e1/.github/workflows/dev-test.yml), [golangci-lint 94982d6](https://github.com/golangci/golangci-lint/blob/94982d6468c79d5e3c6ab4099dbb7ba05c99635d/.github/workflows/pr-tests.yml), [zizmor f5ced1a](https://github.com/zizmorcore/zizmor/blob/f5ced1a65273421fd535a4d5ff03e963f16b0747/.github/workflows/ci.yml), [pre-commit 60e3452](https://github.com/pre-commit/pre-commit/blob/60e3452a00754579c1ccc60af5880fd4ec7586f4/.github/workflows/main.yml) | None                                                                                          | Runs                                                                                                                                                           |

- Skipping is common where a full run takes many machines. Small projects, and the two tools nearest to this one, Copier and [copier-uv](https://github.com/pawamoy/copier-uv/blob/7579782b6f5bd98fc55459fb00c3ac080280b273/.github/workflows/ci.yml), do not skip.
- For the tests, a deny-list is the safer kind: a new directory runs everything until somebody lists it. With an allow-list, a forgotten entry skips in silence [J].
- Even "every Markdown file" is too wide. ruff: "Do not exclude all Markdown files here […] because tests for 'ty' are written in Markdown".

### Which files no test reads here

Found by reading `tests/`, `scripts/harness/self-check.ts` and `copier.yml` at 86eb1cc, not by an experiment:

| Files                                                                                        | Read by                                                                                                                                                                  | `test` may be skipped     |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------- |
| `docs/` at the root, `README.md`, `AGENTS.md`, `LICENSE`, `SECURITY.md`                      | Format, Markdown and harness checks; no test. The comparison with the template leaves out what `_skip_if_exists` lists, and that has the last four and `docs/harness.md` | Yes                       |
| `.claude/skills/name-project/`                                                               | Format check                                                                                                                                                             | Yes, but too rare to list |
| The rest of `.claude/`, `.githooks/`, `Makefile`, `scripts/harness/` and the root's settings | Compared with a rendered project                                                                                                                                         | No                        |
| `template/`, its Markdown included, `includes/`, `copier.yml`, `tests/`                      | Rendered and tested                                                                                                                                                      | No                        |
| `package.json`, `pyproject.toml`, `.python-version`, `.github/workflows/ci.yml`              | Versions compared with the template                                                                                                                                      | No                        |

`harness-check` reads `AGENTS.md` and `docs/harness.md` and fails on a path that is gone, so a deleted survey can break it. It must therefore always run. No check looks at the headers of the surveys or at the links between them.

### This repository: safe, small, second

- **Gain.** In run 53238368540 (times from the maintainer, not reopened) `make check` took 3 min 21 s and `make database-test` 40 s. At most that is saved, on 3 of the first 26 commits; the oldest of the three came before there was a CI. Four other commits of type `docs` also changed files that tests read, so they need the tests. A faster `make check` helps all 26.
- **For it:** a survey that is done again is exactly such a change, and the maintainer waits for it.
- **If wanted, only in this form** [J]: pull requests only, `test` and `database-test` only. All else runs, and main always runs everything, so that a wrong list shows there and before any release. That is what uv, ruff and CPython do for their tests.

```yaml
# This repository's own: no test reads these files, so a pull request that
# changes nothing else skips the tests. main always runs them.
- name: See whether only documents changed
  id: documents
  if: github.event_name == 'pull_request'
  # HEAD is the pull request merged into HEAD^1. An error means "no".
  run: |
    if git diff --quiet HEAD^1 HEAD -- . ':!/docs' ':!/README.md' \
      ':!/AGENTS.md' ':!/LICENSE' ':!/SECURITY.md'; then
      echo "only=true" >> "$GITHUB_OUTPUT"
    fi

- run: make tools
- run: make check
  if: steps.documents.outputs.only != 'true'
- run: make check -o test
  if: steps.documents.outputs.only == 'true'

# This repository's own: `make check` skips what needs PostgreSQL.
- run: make database-test
  if: steps.documents.outputs.only != 'true'
```

- `-o test` treats the target as done: "its rules are ignored" ([GNU Make](https://www.gnu.org/software/make/manual/html_node/Options-Summary.html)). So the list of checks stays in one place. A dry run with Make 3.81 and 4.4.1 left out Vitest and nothing else [T].
- In a scratch repository the step said "documents" for `docs/` and `README.md`. It said "everything" for `template/docs/`, `template/README.md`, a new file, a mixed change, a test moved into `docs/`, and a commit that does not exist [T]. The workflow with these steps passed actionlint and zizmor offline [T]. It has not run on GitHub.
- **What would go wrong:** a later test reads a document, nobody changes the list, and the pull request is green while main turns red. If that happens once, remove the skip.

### Generated projects: no skip

- The template cannot know what a project's tests read. Go can embed `README.md`, Python can run the examples in it, and a check in `project.mk` can read anything [J]. ruff's remark above is the same trap in a real project.
- `ci.yml` belongs to the template, so a list of paths in it would be a guess for everyone, and a conflict at each update for whoever corrects it [J].
- The gain is small: a new project's `make check` is meant to be fast, and the minutes of a private project are rounded up per job (section 2).
- **Instead** [J]: a project whose tests grow slow moves the slow ones to a workflow file of its own, with a path rule that it writes itself, and does not require that check.

Rejected:

- `paths-ignore` on `ci.yml`: a pull request with only documents stays blocked.
- A second workflow with a job of the same name that always passes: two files must agree, and a mixed change reports both.
- A job that detects and a second job with `if:`: one more runner, and then a third, `always()` job to require.
- `[skip ci]` in the message: the required check stays pending.

## 10. The second run, on main

**Keep it, in full.** Of the 17 repositories in the table, 16 run CI on a push to their main branch. For Kubernetes I read only the jobs named, which run on main on a schedule.

**Why it is not the same run again:**

- **The code can differ.** A pull request tests the "PR merge branch `refs/pull/PULL_REQUEST_NUMBER/merge`" ([events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)). If main moved after that run, what lands was never tested: with loose checks, "Status checks may fail after you merge your branch if there are incompatible changes with the base branch" ([protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging)).
- **The commit differs.** A merge, a squash and a rebase each make a new one. GitHub's rebase "Always updates the committer information and creates new commit SHAs" ([merges](https://docs.github.com/en/pull-requests/reference/pull-request-merges)). Without a run on main, the commit that a release tags has no result of its own.
- **The message can differ.** The text of a squash commit is written at the merge, so only the run on main can check it.
- **The cache.** A pull request's cache "can only be restored by re-runs of the pull request", while runs "can restore caches created in either the current branch or the default branch" ([caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching)). GitHub advises "a CI build triggered by a `push` to the default branch" to keep the cache fresh (same page). So a cache is a real reason, but not the first one: a small job could fill it as well.

**Ways to avoid it:**

| Way                                                                                                                                                                                                                                                      | Fits here?                                                                                                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Merge queue (`merge_group`): test the exact result, then land it                                                                                                                                                                                         | No. Only for "any public repository owned by an organization", or Enterprise Cloud ([source](https://github.com/github/docs/blob/main/data/reusables/gated-features/merge-queue.md)). TypeScript and pnpm run on `merge_group` and still on main too |
| A bot that tests the merge commit and fast-forwards main to it, as [Rust](https://github.com/rust-lang/rust/blob/45db38490b51c5c063087e67dcb1ad35cbd4561f/src/doc/rustc-dev-guide/src/tests/ci.md) does: "`main` is fast-forwarded to that merge commit" | No. The only approach read that really drops main's run, and it needs a service                                                                                                                                                                      |
| Strict: "The branch **must** be up to date with the base branch before merging"                                                                                                                                                                          | It makes the files the same: for a branch on top of main, merge, squash and rebase gave one tree and three commits [T]. It does not replace the run: the commit, its message and the cache remain. Cheap for one maintainer, but not needed          |
| Compare trees, and skip if that tree passed                                                                                                                                                                                                              | See below                                                                                                                                                                                                                                            |

**Skipping by tree is an accepted way, but a rare one.** Git's own CI looks for a "Successful run for the tree" through the API and then skips its jobs ([main.yml at b8df996](https://github.com/git/git/blob/b8df996a24bc06948c56486b388fbc1434fcb18b/.github/workflows/main.yml)). `fkirc/skip-duplicate-actions` does it as an action: with "the same tree hash, then we have identified a duplicate workflow run" ([README at 68d9818](https://github.com/fkirc/skip-duplicate-actions/blob/68d9818f695f5790eaca026a4c1531c4985ccc4b/README.md)). Its risks [J]:

- It is about 40 lines of script, or a third-party action, with a token that reads runs.
- "Passed" must mean "passed in full". Together with section 9 it would take a run without tests as proof, and no run at all would ever have tested that tree.
- The same files do not give the same result: the online audits and `govulncheck` depend on the day, and the commit message is not in the tree.
- No run on main means no cache that other pull requests can read.

**The release rule** ("only a main commit whose CI passed") holds as it is with this recommendation: main's run is complete, also if section 9 is adopted. With a skip by tree it would have to say "whose files passed CI in a pull request", which a person cannot see at the commit.

**The best case against.** With one maintainer, one pull request at a time and strict checks, the second run nearly always tests the same files again, and Git itself skips it. My answer: nobody waits for this run except before a release, it costs nothing in a public repository ([billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)), and the script that avoids it is more to maintain than the run. In a private project it does cost: 4 minutes are $0.024 (section 8).

**What would change this:** merge queues for personal accounts, or a private project that reaches its monthly limit.

## 11. A Go build cache between runs

setup-go v7.1.0 saves the module and build caches under one exact key, without `restore-keys`, and on a hit: "not saving cache" ([restore](https://github.com/actions/setup-go/blob/v7.1.0/src/cache-restore.ts), [save](https://github.com/actions/setup-go/blob/v7.1.0/src/cache-save.ts)). GitHub's rules for it, all from [caching](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching):

- **Size.** "By default, the limit is 10 GB per repository". Over it, GitHub deletes "in order of last access date, from oldest to most recent". More than 10 GB is billed, and only on request.
- **Age.** Entries "not been accessed in over 7 days" are removed. So after a quiet week the first run is slow again.
- **Scope.** A run reads the caches of its own branch, its base branch and the default branch, never those of a sibling. A pull request writes only to its own merge ref. So a key must first be saved by a run on main.
- **Security.** "Cache contents are not signed or verified", and "Anyone who can open a pull request against your repository can read the contents of caches in the base branch". So no secret goes in one. A pull request, from a fork too, cannot write to main's scope. Events such as `pull_request_target` only read there, unless `cache-mode` says otherwise; this workflow uses neither.
- **Releases.** zizmor advises to "avoid using previously cached CI state within workflows intended to publish build artifacts" ([audit](https://docs.zizmor.sh/audits/#cache-poisoning)). This workflow publishes nothing. One that does should set `cache-mode: none`.
- **Here,** the tests use `.cache/go-build` and `.cache/go-mod` (`tests/support.ts`), not the default directories. `cache: true` alone would save the wrong ones; so the job sets `GOCACHE` and `GOMODCACHE` to these two [J].

## Proposed files

SHAs were read with `git ls-remote` today; each is the newest release and over seven days old. Every file below passed the pinned actionlint 1.7.12 (with ShellCheck 0.12.0) and zizmor 1.33.1 offline [T]. **None has run on GitHub**, and the online audits were not run. The files in the repository have moved on since; they are the ones that count.

### Generated project: `.github/workflows/ci.yml` (all languages shown)

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

permissions: {}

# A new push to a pull request replaces its older run. Each commit on main
# has a group of its own, so none is canceled or left unchecked.
concurrency:
  group: ${{ github.workflow }}-${{ github.event.pull_request.number || github.sha }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  check:
    name: check
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      # The whole history, for the commit messages.
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
          persist-credentials: false

      # Untrusted text goes through the environment, never into the shell.
      - name: Check commit messages
        env:
          BASE_SHA: ${{ github.event.pull_request.base.sha || github.event.before }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha || github.sha }}
        run: scripts/check-commits.sh

      # Every project: Prettier and markdownlint need Node.js.
      - uses: pnpm/action-setup@73e46992e05b19abd31f2f3c20e0e7370d762115 # v6.1.1
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version-file: package.json
          cache: pnpm

      # Go only
      - uses: actions/setup-go@d8cbb8045d7f43706b9177cceb36c1f91a6644d5 # v7.1.0
        with:
          go-version-file: go.mod
          cache-dependency-path: "**/go.sum"

      # Python only; uv's version is required-version in pyproject.toml
      - uses: astral-sh/setup-uv@36300bab3f61b84e19f32b6bd26b7897f3c7e951 # v10.4.2

      # Terraform needs no action: make tools installs it by digest and
      # downloads the providers that .terraform.lock.hcl names.
      - run: make tools
      - run: make check

      # The audits that query GitHub. Only this step sees the token.
      - run: make workflow-lint
        env:
          ZIZMOR_GITHUB_TOKEN: ${{ github.token }}
```

`workflow-lint` must go online only when `ZIZMOR_GITHUB_TOKEN` is set. This step can turn red when an advisory appears, with no change in the project; that is its purpose.

### Generated project: `.github/dependabot.yml`

```yaml
version: 2

multi-ecosystem-groups:
  dependencies:
    schedule:
      interval: monthly
    commit-message:
      prefix: build

updates:
  - package-ecosystem: github-actions
    directory: /
    patterns: ["*"]
    multi-ecosystem-group: dependencies
    cooldown:
      default-days: 7

  - package-ecosystem: gomod # uv, terraform or npm likewise
    directory: /
    patterns: ["*"]
    multi-ecosystem-group: dependencies
    cooldown:
      default-days: 7
```

### Template: `.github/workflows/ci.yml`

The workflow of a project, with three parts of the template's own, which are marked in the file: setup steps for Go
and uv, because the samples need them and GitHub's Ubuntu image
[lists no uv](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md), and
`make database-test`, because `make check` skips the tests that need PostgreSQL. `tests/template.test.ts` fails when the
rest differs from what a project gets, or when an action has another commit than in `template/`.

## What is judgment, and the case against it

- **Judgment:** everything marked [J]; above all one job, `ubuntu-latest`, one group per commit on main, SHA pins before lockfiles, and binaries bumped only in the template.
- **Strongest argument against:** GitHub itself now says that a lockfile supersedes SHA pinning, so a template built today on SHA pins starts on the older method, and each project will need a migration later. My answer: the pins are safe for these five actions, the linters are not ready, and `copier update` is the way to deliver that migration.
- **Against no skip in projects:** in a private project every run costs money, and a change of its README tests nothing. My answer: a wrong skip costs more than a short run, and only the project knows what its tests read.
- **Against the second run on main:** see section 10.
- **Second:** `ubuntu-latest` changed the operating system under every project two months ago, while everything else here is pinned. If one unexplained red run costs more than a label bump every few years, use a fixed label.
