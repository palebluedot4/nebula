---
checked: 2027-01-01
decides:
  - template/.claude/rules/shell-style.md
  - template/.shellcheckrc
  - template/.editorconfig
watches: shellcheck, shfmt
---

# Shell: whose style, which rules, and when not shell

Which sources should agents follow for shell, what can a tool enforce, and where
should shell end? Surveyed 2027-01-01; linked pages were read that day, those on
GitHub as source files. **Run** means executed that day on macOS 26.5.2:
`/bin/bash` 3.2.57, GNU Make 3.81 and 4.4.1, ShellCheck 0.12.0, shfmt 3.15.0,
Node 26.15.1.

**Answer.** Follow Google's Shell Style Guide, under the Bash manual for facts and
ShellCheck for correctness. Write for Bash 3.2 behind `#!/bin/bash`. Treat
`set -euo pipefail` as a net with holes. Use shell only to call other programs;
which hooks should be shell is in [harness-runtime.md](harness-runtime.md).

## 1. The sources, and where they disagree

| Source                                     | State                       | Use here                                                                 |
| ------------------------------------------ | --------------------------- | ------------------------------------------------------------------------ |
| [Bash manual][bash], [change log][changes] | 5.3, 2025-05-18             | Facts, and what 3.2 lacks                                                |
| [ShellCheck][sc]                           | 0.12.0, 2026-12-02          | Correctness, by machine                                                  |
| [Google Shell Style Guide][google]         | Changed 2026-11-03          | Style. [Kubernetes][k8s], [GitLab][gitlab] and [ChromiumOS][cros] use it |
| [BashPitfalls][pit], [FAQ 105][faq]        | Edited 2026-12-06, 11-10    | Why something breaks; a wiki, so opinions vary                           |
| [POSIX.1-2024][posix], [Git's guide][git]  | Current; changed 2026-11-19 | Not followed: they are for portable `sh`                                 |

| Question            | Positions                                                                     | Here                                                             |
| ------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `set -e`            | Google sets no rule but says "always check return values"; FAQ 105 is split   | On, except where a script's job is to read statuses              |
| Indentation, `case` | Google: 2 spaces, arms indented. Git: tabs, arms level                        | Google; it also matches the repository's other files             |
| Long `&&` and pipes | Google: the operator starts the line. Git: it ends the line                   | Google                                                           |
| Tests               | Google: `[[ ]]`. Git: `test`                                                  | `[[ ]]`, and `(( ))` for numbers                                 |
| `local x=$(cmd)`    | Google, ShellCheck: two lines, or the status is lost. Git shows it as correct | Two lines                                                        |
| Functions, `main`   | Google: `function` is optional; `main` once there is another function         | `name() {`, and `main`                                           |
| Shebang             | Google: `#!/bin/bash`. Common elsewhere: `#!/usr/bin/env bash`                | Google. macOS then always runs 3.2, even with a Homebrew Bash    |
| Extension, names    | Google: `.sh` or none; underscores                                            | `.sh`, none in `.githooks/`. **Departure:** hyphens              |
| Errors              | Google: stderr, with a timestamp                                              | **Departure:** stderr, no timestamp; Claude or a person reads it |

## 2. `set -euo pipefail`

The [manual][bash] says `-e` is ignored in conditions, before the last command of
a `&&` or `||` list, after `!`, and **throughout any function called from there**.

| Run on 3.2 with `set -e`                  | Result                                                                                                      |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `[[ -f /nope ]]` or `((i++))` alone       | **Goes on**; both obey `-e` only since 4.1 ([change log][changes]). ShellCheck is silent with all checks on |
| `for x in $(false)`                       | Goes on with nothing to check, so a gate passes. **No warning**, even with SC2312 on                        |
| `if f; then`, where `f` fails halfway     | `f` runs to its end. SC2310, optional                                                                       |
| `x=$(false; echo y)`; `echo "$(false)"`   | Goes on. `inherit_errexit` needs 4.4; SC2312, optional, reports the second                                  |
| `local x=$(false)`                        | Goes on. SC2155, on by default                                                                              |
| `[[ a == b ]] && echo x` as the last line | Exits 1, though nothing failed                                                                              |
| `yes \| head -n1`, with `pipefail`        | Exits 141, though nothing failed. For `grep -q`: SC2337, new in 0.12.0                                      |

**Leave `-e` out** where a script runs a command to report its failure, as a
Stop hook does: use `set -uo pipefail` and handle each status. A stray exit is
costly in a hook: any status but 0 and 2 is a non-blocking error ([hooks][cc]).

## 3. Bash 3.2 and Make 3.81

Requiring a newer Bash is not worth an install step for scripts that only call
other programs. What bites (run):

- `declare -A m; m[a]=1; m[b]=2` prints an error, goes on without `-e`, and
  `${m[a]}` is then **2**: both keys become index 0.
- `"${a[@]}"` on an empty array is "unbound" under `-u` before 4.4.
- `$(case x in a) … esac)` is a syntax error; write `(a)`.
- Missing: `mapfile`, `${x,,}`, `&>>`, `|&`, `coproc`, `[[ -v ]]`, `${a[-1]}`,
  `local -n`, `${x@Q}`, `printf '%(…)T'`, `$EPOCHSECONDS`.
- `<<<` always needs a writable temporary folder. `${#x}` counts bytes in the C
  locale: four Chinese characters give 12.

**ShellCheck cannot catch these:** `--shell` takes a dialect, not a version. It,
shfmt and `bash -n` all accepted `declare -A`, `mapfile`, `${x,,}` and `${a[-1]}`.
No maintained 3.2 linter was found. **Tests that run each script by path on macOS**
do work; `/bin/bash -n` also rejects `&>>`, `|&`, `;&` and `[[ -v ]]`.

**Make 3.81 ignores `.SHELLFLAGS` and `.ONESHELL`** (run). With a newer
Make from Homebrew on the `PATH`, only `/usr/bin/make` tests that. ShellCheck does not read
Makefiles: set `SHELL := /bin/bash` and move logic into scripts.

## 4. ShellCheck and shfmt

Enable nine of the twelve [optional checks][sc].

- **`check-extra-masked-returns`, `check-set-e-suppressed`:** the
  silent failures of section 2. `|| true` marks an intended one.
- **`add-default-case`:** an unknown option or file type gets a decision.
- **Of the other six,** five match Google's rules.

shfmt's [manual][shfmt] gives `-i 2 -ci -bn` as close to Google's style. Put it in
`.editorconfig`; **any formatting flag turns that off**. (c) matches it (run).
Leave out `simplify = true`: it also removes quotes inside `[[ ]]`, which Google's
own examples keep (run).

## 5. Where shell ends

Google: past **100 lines**, or with "non-straightforward control flow logic",
rewrite in a structured language. GitLab: avoid shell "as much as possible".
Parsing JSON or free text is the sign to stop.

Median of 40 starts (run): Bash 2.0 ms, with one `jq` 4.8; Node 26 with a `.ts` file
42.7; Prettier on one small file 61.7.
**Speed does not decide.** Node runs `.ts` directly, a stable feature, but checks no
types ([docs][nodets]), so `tsc` must cover these files.

**The interpreter does.** `node` on the `PATH` may be another version than the pinned
one, and a pinned one in `node_modules/.bin/` is missing before `make setup`. A hook
that calls it then exits 127.
`onFailure: "block"` makes that heard on `PostToolUse`, but has no effect on `Stop`
([hooks][cc]). `/bin/bash` is always there.

## 6. Safety and tests

- **Input is untrusted.** Never `eval` a file name or build a command string from
  it; compare resolved paths. Register hooks in exec form (`command` with `args`),
  which uses no shell.
- **`--` before a file name**, or an absolute path ([BashPitfalls][pit], 3). For a
  temporary file, `mktemp "${TMPDIR:-/tmp}/name.XXXXXX"` and an `EXIT` trap.
- **Git exports its variables to hooks** ([githooks][gh]). In a linked worktree
  `commit-msg` gets `GIT_DIR`, and with it set, `git init` in a scratch folder
  created nothing there (run). Tests need an environment built from nothing.
- **`Stop` ignores exit 2** when stdout is blank and stderr has "No such file" or
  "can't open" ([hooks][cc]). The page now
  recommends JSON on stdout, `decision: "block"` with a `reason`, and exit 0.
- **Test by running each script by path**, for example with `node --test` and
  `spawnSync`. Give it a scratch `HOME`: `bash -c` started from Node, or by Make from Node, reads
  `~/.bashrc` when `SHLVL` is unset (run), taking the socket for a remote shell.
- Not worth adding: [bats-core][bats] 1.14.0, or ShellSpec, last released in 2021.

## Conclusion

**(a) Authorities**, for `AGENTS.md`. Where they disagree, the higher one wins.

```markdown
- **Shell:** the Bash manual, as far as Bash 3.2 has it; then ShellCheck; then
  the Google Shell Style Guide, laid out by shfmt; then Wooledge's BashPitfalls.
  Departures: file names use hyphens; errors carry no timestamp.
```

**(b) Rules no tool fully checks:**

1. Shell only calls other programs. Past 100 lines, or to parse data: a
   structured language.
2. Open with what the script does, who calls it and what its exit statuses mean.
3. Bash 3.2 only; nothing from the "Missing" list, no `declare -A`.
4. An array that may be empty expands as `${a[@]+"${a[@]}"}`.
5. Never leave `[[ ]]` or `(( ))` alone as a check: use `if`, or `|| exit`.
6. Assign a command's output before looping over it; never `for x in $(cmd)`.
7. `set -euo pipefail`; without `-e` if the script reports failures itself.
8. A hook that cannot do its check exits 2 and says why, never 0 in silence.
9. Put `--` before a file name that is not an absolute path.
10. Functions first, then `main "$@"` on the last line, once there is a function.
11. A Makefile recipe line is one command; logic goes in a script.
12. Every script has a test that runs it by path and covers each failure.

**(c) Settings:** `.shellcheckrc`, then `.editorconfig`, whose `[*]` section has
`indent_style = space` and `indent_size = 2`. Repeat the section shown for
`[.githooks/*]`; one combined glob missed `scripts/*.sh` (run).

```ini
enable=add-default-case,avoid-nullary-conditions,check-extra-masked-returns
enable=check-set-e-suppressed,deprecate-which,quote-safe-variables
enable=require-double-brackets,require-double-equals,require-variable-braces
```

```ini
[*.sh]
binary_next_line = true
case_indent = true
```

Gate: `shellcheck`, `shfmt -d`, `/bin/bash -n` on each file `shfmt -f .` lists.

**(d) What would change this.** Tests run on Linux only: add the official `bash:3.2`
image. ShellCheck gains a target version: drop rules 3 and 4. No shell script is
left: both shell linters go.

**UNVERIFIED:** nothing ran on Bash 4 or 5, or on Linux; what they do comes from the
change log. No TypeScript hook was tried in a live Claude Code session.

[bash]: https://www.gnu.org/software/bash/manual/bash.html
[changes]: https://tiswww.case.edu/php/chet/bash/CHANGES
[posix]: https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html
[google]: https://github.com/google/styleguide/blob/gh-pages/shellguide.md
[sc]: https://github.com/koalaman/shellcheck/wiki/Optional
[shfmt]: https://github.com/mvdan/sh/blob/v3.15.0/cmd/shfmt/shfmt.1.scd
[pit]: https://mywiki.wooledge.org/BashPitfalls
[faq]: https://mywiki.wooledge.org/BashFAQ/105
[git]: https://github.com/git/git/blob/master/Documentation/CodingGuidelines
[gitlab]: https://gitlab.com/gitlab-org/gitlab/-/blob/master/doc/development/shell_scripting_guide/_index.md
[cros]: https://www.chromium.org/chromium-os/developer-library/reference/style-guides/shell/
[k8s]: https://github.com/kubernetes/community/blob/master/contributors/guide/coding-conventions.md
[cc]: https://code.claude.com/docs/en/hooks
[gh]: https://git-scm.com/docs/githooks
[nodets]: https://github.com/nodejs/node/blob/v26.x/doc/api/typescript.md
[bats]: https://github.com/bats-core/bats-core
