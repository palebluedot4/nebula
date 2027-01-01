---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.github
  - .github/workflows/ci.yml
watches: github-actions, zizmor, actionlint
---

# CI for generated projects and for the template (surveyed 2027-01-01)

**Recommendation.** One workflow, `ci.yml`, with one Linux job named `check` that installs the pinned tools with `make tools` and runs `make check`. Jinja includes a setup step per language. Actions are pinned to a SHA with the tag beside it. No macOS, in projects or in the template (the maintainer's decision): every Stop hook already tests it there.

Marks: [J] = my judgment. [T] = run on the survey date. UNVERIFIED = not confirmed.

## 1. The minimal workflow

| Choice                                                              | Reason and source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `push` to main and `pull_request`                                   | Covers direct pushes and pull requests once each. Never `pull_request_target`: GitHub says "Avoid using the `pull_request_target` workflow trigger if it's not necessary" ([secure use](https://docs.github.com/en/actions/reference/security/secure-use)). No schedule: a run on unchanged code costs minutes [J].                                                                                                                                                                                                                                                                                                                                                                   |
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
- Do not filter a required workflow by path: its checks "stay in a "Pending" state and block merging". A job that depends on a failed job "is skipped and may not block merging", so a job that waits for others needs `always()` ([troubleshooting](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks)).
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
- **Second:** `ubuntu-latest` changed the operating system under every project two months ago, while everything else here is pinned. If one unexplained red run costs more than a label bump every few years, use a fixed label.
