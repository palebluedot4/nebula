---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/scripts/harness
  - template/.claude/hooks
watches: node, claude-code
---

# Harness runtime: which language for shared hooks, and where their tests live

Surveyed 2027-01-01. Question: in one template that generates Go, TypeScript and
Python repositories, which runtime should the shared agent harness (Claude Code
hooks, commit-message check, tool installer) use, and which should its tests use?

**Ran** means executed that day in a scratch directory: macOS 26.5.2 arm64, Bash
3.2.57 and a Bash 5.3.0 built from source, Node 26.15.1, Go 1.27.5, all inside an
OS sandbox, which inflates process start-up. **Nothing ran on Linux.** UNVERIFIED
marks what was not confirmed.

## Answer

1. **Hooks: B, except the Stop hook.** Format hook, commit check and tool installer
   in TypeScript, on a Node.js that pnpm pins and downloads. Stop hook and git-hook
   shims in Bash 3.2.
2. **Tests: in the template only**, on Vitest, which the template pins for its projects anyway, run
   against a generated project of each language: on macOS by hand, on Linux in CI. Projects get a wiring check of a few lines,
   not the suite. So no project is forced into a test language.
3. **A project's own hooks keep the project's language**: Go tests in a Go
   repository, pytest in a Python one. The template neither owns nor sees them.
4. **"Go projects need Node.js" is already true** wherever Prettier and markdownlint
   run. What is missing is a pin.

If `commit-msg` must not depend on `node_modules`, the fallback is A, with the same test
placement. Test placement matters more than hook language.

Scope: Claude Code only. A second agent would need its own hook registration and input
parsing; the git hook, installer and gate would not change.

## 1. The four options

### Comparison

| Point                         | A: Bash, tests in template                           | B: TypeScript + pinned Node                                         | C: each language                              | D: Bash, tests copied                                     |
| ----------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| Go or Python project installs | Bash, `jq`; pnpm and Node anyway for Markdown        | pnpm only; it fetches Node. No `jq`                                 | Its own toolchain, plus pnpm and Node         | As A, plus the test runner                                |
| Runtime missing: format hook  | `jq` missing: exit 2 and a clear message (ran)       | Cannot start; `onFailure: "block"` reports it, less clearly         | Go must compile first; Python needs `python3` | As A                                                      |
| Runtime missing: commit       | Still works                                          | Commit refused, in a clone or worktree without `node_modules` (ran) | Python works; Go waits for a build            | As A                                                      |
| Drift                         | Only if a project edits its copy                     | The same                                                            | Built in: three implementations               | As A, and the tests can drift too                         |
| Cost of one fix               | One edit, one test, then `copier update` per project | The same                                                            | Three edits, three tests, then the updates    | As A, but each project also carries 560 to 820 test lines |
| Start-up                      | 6 to 11 ms                                           | 49 ms, or 26 with the compile cache                                 | Python 21 ms; compiled Go not measured        | As A                                                      |
| Added to each project's gate  | The wiring check                                     | The wiring check                                                    | Its own suite                                 | 7 s (Go) to 14 s (TypeScript)                             |
| Main weakness                 | JSON, paths and character counts in shell            | Couples hooks to `node_modules`                                     | The same bug is fixed three times             | One test language in every project                        |

**D needs Node too.** The only test runner all three kinds already have is `node:test`.

### Measurements (ran, median of 40, or 20 where marked \*)

| Command                                | Time          |
| -------------------------------------- | ------------- |
| Bash script that reads stdin           | 5.1 ms        |
| Bash plus one `jq`                     | 5.8 ms        |
| Two existing commit checks, Bash       | 7.3 / 10.8 ms |
| Python 3.14, reads JSON                | 21.4 ms       |
| Node 26, one `.ts` that reads JSON     | 49.1 ms       |
| The same with `NODE_COMPILE_CACHE` \*  | 26.9 ms       |
| `format.sh` / `format.ts`, file absent | 8.2 / 49.6 ms |
| The commit check, TypeScript           | 56.6 ms       |
| Prettier on one small Markdown file \* | 73.6 ms       |
| markdownlint-cli2 on one small file \* | 141.1 ms      |
| Go tests of 3 scripts, cold / warm     | 11.9 / 6.7 s  |
| A `node:test` harness suite, 65 tests  | 14.0 s        |

**Speed does not decide.** A Markdown edit costs over 200 ms in the tools
themselves, whatever starts them. The compile cache had no effect at first: this
session's shell had `NODE_DISABLE_COMPILE_CACHE=1`. Whether Claude Code passes that
to hooks is UNVERIFIED, so do not count on 26 ms.

### Evidence that separate copies drift (ran)

Five existing projects had hand-copied hooks. Compared side by side:

- One format hook exits 5 on input it cannot parse, where the other four exit 2. Any
  status but 0 and 2 is a non-blocking error, so Claude is not told ([hooks][cc]).
- One of four Stop hooks prints nothing to stdout. With blank stdout and "No such file"
  on stderr, Claude Code treats exit 2 as non-blocking and lets Claude stop
  ([hooks][cc]). The other three had the fix; this one never got it.
- Three of the four keep a silent `cd ... || exit 0`.
- One project's tests failed against two others' hooks, because they assert that
  project's own layout: **a shared suite needs one hook**.

### Why TypeScript for these, and Bash for Stop

- One Bash commit check has grown to 162 lines, with a locale search only to count
  characters. Another has none, so `${#header}` counts bytes in
  a C locale: both Bash versions gave 12 for four Chinese characters (ran).
- Google's guide says to rewrite shell past 100 lines or with non-straightforward
  control flow (<https://google.github.io/styleguide/shellguide.html>).
- The Stop hook must work when `node_modules` is broken, and `onFailure` "has no
  effect" on `Stop` ([hooks][cc], "Block the action when a hook fails"). A Node Stop
  hook that cannot start lets Claude finish unchecked.
- Node runs `.ts` directly and calls type stripping stable, but "no type checking is
  performed" (<https://github.com/nodejs/node/blob/v26.x/doc/api/typescript.md>). A Go
  project has no `tsc`, so the template must type-check these files itself.
- **A Go or Python project's `package.json` needs `"type": "module"`.** Without it
  the hook works but prints `MODULE_TYPELESS_PACKAGE_JSON` on stderr at every run
  (ran).
- Commit rules differ between projects: some allow a scope, some a fixed list, some none. The shared checker needs a small project-owned
  setting for this, with a template test for each value.

## 2. Where the tests of template-owned files live

### What others do (read at these commits)

| Repository                                    | Shares                                        | Tests                                                                                                                              | In the consumer                                                                                |
| --------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [knative/hack][kn] `562bef6`                  | Bash scripts                                  | Central: Go tests of the Bash, in `test/unit/`                                                                                     | Not copied: `source "$(go run knative.dev/hack/cmd/script ...)"`                               |
| [cert-manager/makefile-modules][cm] `e40a881` | Make modules and Bash, copied                 | Central: `tests/test_e2e.sh` bootstraps a project in a temporary directory and runs targets, on `ubuntu-latest` and `macos-latest` | `make verify` regenerates the copy, fails on a diff (`modules/generate-verify/util/verify.sh`) |
| [istio/common-files][is] `ac33baa`            | Make and Bash, copied, "DO NOT EDIT" header   | No test files found; only linting                                                                                                  | Lints them (`lint-scripts`), records the source commit in `.commonfiles.sha`                   |
| [prometheus/prometheus][pr] `cd2d6af`         | `Makefile.common`, workflows, configuration   | No separate tests looked for                                                                                                       | A script opens a pull request in each repository (`scripts/sync_repo_files.sh`)                |
| [pawamoy/copier-uv][cu] `7579782`             | A Copier template, with its own task scripts  | Central: `tests/test_project.sh` generates a project, formats it, requires no diff, runs every check                               | Tests of its own package only; none of `scripts/make`                                          |
| [scientific-python/cookie][sc] `11a8d7d`      | A template for several build backends         | Central: `noxfile.py` generates a project per backend, then lints and tests it                                                     | Tests of its own package                                                                       |
| [serious-scaffold/ss-python][ss] `9222f04`    | A Copier template that is also its own output | CI re-renders onto itself and requires a clean `git status`                                                                        | Not examined                                                                                   |

**Pattern:** where a test of shared tooling was found, it is central and not copied.
Where copies exist, consumers lint or diff them. No case was found of tests of shared
scripts being shipped to consumers. knative/hack is the closest precedent for testing
hooks of one language in another.

### Recommendation: the template, plus a wiring check in each project

**In the template:** the full suite once; then for each of Go, TypeScript and Python,
generate, `git init`, `make setup`, `make check`, plant one mistake per file type and
expect the hook to exit 2. Run on Linux and macOS.

**In each project's gate:** pass unreadable input to the format hook and expect 2; pass
a bad header to the commit check and expect 1. Tried with the format hook: five runs
took 0.37 s in TypeScript and 0.05 s in Bash, and a missing interpreter was caught. It
needs no test framework. ShellCheck, shfmt and `bash -n` cover the copied shell files.

### What is lost when a project cannot test its copy

- **An agent that changes a copied hook gets no red test.** This is the real loss.
  Answer: a "changes belong in the template" header, as Istio does, and the diff at the
  next update. If a project must fork a hook, it takes ownership and brings a test in
  its own language.
- **Combinations the template never generates**, such as another tool version, and
  proof on this machine that `make check` finishes inside the Stop hook's timeout.

## 3. Can a Go-only project avoid Prettier and markdownlint?

**No, not without a new tool.**

- Go's usual tools cover Go, shell and spelling: golangci-lint, `shfmt` and `misspell`. None formats or lints Markdown, YAML or JSON.
- ruff formats only Python code blocks inside Markdown
  (<https://github.com/astral-sh/ruff/blob/main/docs/formatter.md>).
- Prettier is installed as an npm package
  (<https://github.com/prettier/prettier/blob/main/docs/install.md>); markdownlint-cli2
  from npm or as a Docker image (<https://github.com/DavidAnson/markdownlint-cli2>).

**A Python project needs Node twice:** pyright from PyPI looks for
`node` on `PATH` and otherwise downloads one
(<https://github.com/RobertCraigie/pyright-python>).

**The pin removes the prerequisite.** pnpm 12 "is a native executable and does not
require Node.js after it is installed" (<https://pnpm.io/installation>), and
`devEngines.runtime` with `onFail: "download"` installs the named version
(<https://pnpm.io/package_json#devenginesruntime>). pnpm's shims try
`node_modules/.bin/node` before `PATH` (read in the shims), so
Prettier then uses it too. A Go developer needs pnpm, not Node. Cost: 206 MB in the
pnpm store for Node 26.15.1 (measured).

**Later option: [rumdl](https://github.com/rvben/rumdl)** 0.5.0, one binary that lints and
formats Markdown but not YAML or JSON. **Trigger:** its 1.0, or a Go or Python project
drops Prettier. Node would then remain only for the hooks, and A wins.

## 4. Linux support

### Digests to pin

Each digest below matches what GitHub shows on the release page. The pinned ones were
also compared with the SHA-256 of a download on the survey date. v0.12.0 and v3.15.0
are still the latest releases.

| Asset                                      | SHA-256                                                            |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `shellcheck-v0.12.0.darwin.aarch64.tar.xz` | `4ea9ce683eb2a3350fb87940161b0c2c15e5d98dff3f410860401c9c9664c11a` |
| `shellcheck-v0.12.0.darwin.x86_64.tar.xz`  | `31b90f7479ff233e612e5a30b8120bd16194bc7453e9dfdbec40328ad791850a` |
| `shellcheck-v0.12.0.linux.aarch64.tar.xz`  | `ce1d8583a588c1065afc6808ee2d80746d463228323281e625300b3c5df35491` |
| `shellcheck-v0.12.0.linux.x86_64.tar.xz`   | `28827970d4166f58329182a0593f506ea54b40e34f18414ff43392baff9dc754` |
| `shfmt_v3.15.0_darwin_arm64`               | `f47c095e05b61181986ae2043ff5025b6b7232ac194a75f519ab3f8e364653a9` |
| `shfmt_v3.15.0_linux_amd64`                | `f2492d84c0608cccadabf7b1f94f0b669352f17c5d19ecac5f1418b6835f5e41` |
| `shfmt_v3.15.0_linux_arm64`                | `80d76b688845a088c186a33842ab92678de473535e8c4a52a8777d0c69bd435a` |
| `shfmt_v3.15.0_darwin_amd64`               | `443074cbeda9421d3733e33f2600f918f92a0e3386dfd012379a7c933f06e89d` |

Sources: <https://github.com/koalaman/shellcheck/releases/tag/v0.12.0>,
<https://github.com/mvdan/sh/releases/tag/v3.15.0>.

Do not take them from the PyPI wrappers. PyPI's `shellcheck-py` 0.12.0.1 has no Linux arm64
wheel (<https://pypi.org/project/shellcheck-py/#files>), one more reason for a single
installer.

### What the TypeScript installer needs

Only data: two more keys in `binaries`, with the four Linux rows above. `linux-x64`
takes `linux.x86_64` and `linux_amd64`; `linux-arm64` takes `linux.aarch64` and
`linux_arm64`. `member` stays `shellcheck-v0.12.0/shellcheck`.

**Ran** with a forced platform name: `install` and `check` both exit 0 for each, and
all four files are statically linked ELF binaries for the right CPU. They were not
executed. The script hashes with `node:crypto`, so it needs neither `shasum` nor
`sha256sum`. It calls `tar -xf` on a `.tar.xz`, which on Linux needs `xz`; the runner
image has `xz-utils`, a minimal container may not.

### Bash and paths on GitHub's Ubuntu runners

`ubuntu-latest` is Ubuntu 26.04 (<https://github.com/actions/runner-images>), with Bash
5.3.9, `jq` 1.8.1, Node 24.24.0, Perl 5.40.1 and `xz-utils`
([image list](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md)).

- **Bash 5.3 breaks nothing found.** Two existing hook test suites pass on
  3.2 and on 5.3 (ran, on macOS). GNU and BSD tool differences were not exercised.
- **The risk runs the other way.** Associative arrays, `"${empty[@]}"` under `-u`, and
  `case` inside `$( )` all worked on 5.3 and failed on 3.2 (ran). ShellCheck 0.12.0 and
  3.2's own `bash -n` both accept a script with `declare -A`, `mapfile` and `${x,,}` (ran).
- So **a Linux-only CI loses the 3.2 check**. `make check` has it on the maintainer's Mac, which
  is why there is no macOS job ([ci.md](ci.md)).
- **`#!/bin/bash`** is fixed to 3.2 on macOS and is Bash 5.3 on the runner. `#!/usr/bin/env
bash` picks up a Homebrew Bash. Use `/bin/bash`.
- **`shasum` or `sha256sum`:** `shasum` is a Perl script, and the image lists Perl; that
  Ubuntu's `perl` package ships it is UNVERIFIED (the package site did not load). macOS
  26 also has `/sbin/sha256sum`; older versions UNVERIFIED. cert-manager's `hash.sh`
  picks by `uname`. `tools.ts` avoids the question.

## Open points

1. **A clone or worktree without `node_modules` cannot commit** under B, until
   `make setup` runs there, and `commit-msg` says so. A worktree that Claude Code makes
   has links to the main checkout's tools, through `worktree.symlinkDirectories`
   ([settings](https://code.claude.com/docs/en/settings-reference.md)).
2. TypeScript hooks were run by hand, not in a live Claude Code session.
3. First Linux run: the installed binaries, and `cp -p` and `mktemp` in the Stop hook.

[kn]: https://github.com/knative/hack/tree/562bef61fc20ced38fb9c56a08c404933483b537
[cm]: https://github.com/cert-manager/makefile-modules/tree/e40a881bad62d94992c2149a2cd094ba3aa7d800
[is]: https://github.com/istio/common-files/tree/ac33baa7f740ae245c13790f9be3a25c683e837c
[pr]: https://github.com/prometheus/prometheus/tree/cd2d6af3ef6ac7f206541a03581df807ad6aff1f
[cu]: https://github.com/pawamoy/copier-uv/tree/7579782b6f5bd98fc55459fb00c3ac080280b273
[sc]: https://github.com/scientific-python/cookie/tree/11a8d7d043878c466c0039f2e1776c179490f2bc
[ss]: https://github.com/serious-scaffold/ss-python/tree/9222f049827f9d037d1697ba4e859fea61c309b5
[cc]: https://code.claude.com/docs/en/hooks
