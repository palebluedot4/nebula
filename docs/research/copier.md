---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - copier.yml
  - template/Makefile.jinja
  - tests/render.ts
watches: copier
---

# Copier: building, testing and rolling out a template so `copier update` is safe

Surveyed 2027-01-01. Why Copier and not another tool: [project-bootstrap.md](project-bootstrap.md).

**Tested** = run for this note with Copier 9.19.3 (latest, 2026-12-27, <https://pypi.org/project/copier/>) through `uvx`, Git 2.56.0,
macOS, Python 3.15, throwaway repos, local-path templates with tags. **Documented** = read in docs or source, not run.
**UNVERIFIED** = not confirmed. Source links are pinned to tag `v9.19.3`; docs links are "stable".

## Decisions to take from this

1. Never call bare `copier update`. Call one script that runs it, then checks for conflicts, dropped edits and the gate. Add a marker check to `make check` too.
2. **A conflict check alone is not enough.** In the default mode Copier silently drops local edits when the template deletes or renames that file, or when it is binary. No marker, no `UU`, exit 0.
3. One-time files (`AGENTS.md`) need `_exclude` on update as well as `_skip_if_exists`. An update then never adds one either, so the script of point 1 copies in those that a new language or version needs. `_skip_if_exists` alone lets a later template version delete the project's `AGENTS.md`.
4. Set `_preserve_symlinks: true` in the first version. The default copies the skill directory, and turning it on later crashes updates.
5. No `_tasks`, `_migrations` or Jinja extensions, so nobody needs `--trust`.
6. Put a tool choice such as pnpm/Bun behind a question, introduced with the **old** tool as default.
7. Test every release by updating from the previous tag and comparing with a fresh copy. Few templates do this, and until the first tag neither does this one.

Starting `copier.yml` (each setting tested below):

```yaml
_min_copier_version: "9.19.3" # documented; older versions have silent-loss bugs, see 1
_subdirectory: template
_preserve_symlinks: true
_skip_if_exists: [/AGENTS.md] # protects an existing file at adoption
_exclude:
  - "{% if _copier_operation == 'update' %}/AGENTS.md{% endif %}" # never touched again
```

Setting `_exclude` replaces the default list. Nothing is lost here, because the default is already empty when `_subdirectory` is set (documented:
<https://copier.readthedocs.io/en/stable/configuring/#exclude>).

## 1. Missed conflicts

### Tested: each detector on real updates

Fixture: `rules.md` changed on the same line by both sides; `setext.md`/`doc.md` legitimately contains a `=======` heading underline.

| Detector                   | Real conflict, `inline` | Real conflict, `rej` | Clean update                                                                                                | After `git add` or a bad commit                            |
| -------------------------- | ----------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `copier update` exit code  | 0 (misses)              | 0 (misses)           | 0                                                                                                           | —                                                          |
| `git ls-files -u`          | finds it                | misses               | quiet                                                                                                       | **misses** after `git add`                                 |
| `git diff --check`         | finds it (exit 2)       | misses               | **false alarm**: a newly added `=======` line is "leftover conflict marker"; trailing whitespace also fails | misses after `git add` (needs `--cached`) and after commit |
| grep `^(<{7}\|={7}\|>{7})` | finds it                | misses               | **false alarm** on the Markdown heading                                                                     | finds it, same false alarm                                 |
| grep Copier's exact labels | finds it                | misses               | quiet                                                                                                       | **finds it**                                               |
| look for `*.rej`           | nothing to find         | finds it             | quiet                                                                                                       | finds it while the file exists                             |

- Copier labels its markers `<<<<<<< before updating` and `>>>>>>> after updating`, and detects its own conflicts by those exact lines
  (<https://github.com/copier-org/copier/blob/v9.19.3/copier/_main.py#L1687-L1700>). So `^(<{7} before updating|>{7} after updating)$` is precise.
- If the project ignores `*.rej`, plain `git status` hides the reject files; `git status --ignored` shows them. Tested.
- "Clean" needs distance. An edit within the 3 context lines of a template change also conflicts (tested: a target appended right after a changed recipe line). Keep the project's own Make targets away from template lines, or in a separate included file.
- Copier's docs recommend a pre-commit hook: `check-merge-conflict --assume-in-merge` for `inline`, a `\.rej$` ban for `rej`
  (<https://copier.readthedocs.io/en/stable/updating/#preventing-commit-of-merge-conflicts>). That hook also matches a bare `=======` line, so it would reject the Markdown heading. Documented:
  <https://github.com/pre-commit/pre-commit-hooks/blob/79a2c1e56f04a0c0151216e748d57d3f0c2e476d/pre_commit_hooks/check_merge_conflict.py#L10-L16>.
- Renovate looks at Git's conflicted status, not the exit code (<https://github.com/renovatebot/renovate/blob/11cc7e46057e8f55bfcd8088864f6505c0a2fa2c/lib/modules/manager/copier/artifacts.ts>).

### Tested: edits lost with no conflict at all

| Project edited the file, template v2…          | `inline` (default)                                   | `rej`                               |
| ---------------------------------------------- | ---------------------------------------------------- | ----------------------------------- |
| deletes it                                     | **file deleted, no marker, exit 0**                  | deleted, edit kept in `gone.md.rej` |
| renames it                                     | **old file deleted, new one has template text only** | same, edit kept in `oldname.md.rej` |
| changes it, and it is binary                   | **template version wins, no trace**                  | **same, no `.rej`**                 |
| adds a file at a path the project already used | `UU` conflict                                        | `.rej`                              |

The edits stay in `HEAD`, so they are recoverable before commit, but only if someone notices. Copier removes everything that exists only in the old
template render (<https://github.com/copier-org/copier/blob/v9.19.3/copier/_main.py#L1991-L2048>).

Older versions also lost edits when Git refused the whole patch (above roughly 1 GiB), again with exit 0: <https://github.com/copier-org/copier/issues/2954>.
Fixed in 9.19.2 (<https://github.com/copier-org/copier/blob/v9.19.3/CHANGELOG.md>). Hence `_min_copier_version` and a pinned `uvx copier@…`.

Harmless noise: every update prints "Make sure Git >= 2.24 is installed" on Git 2.56. Copier tries `--inter-hunk-context=-1`, Git 2.56 rejects negative values, and Copier falls back to 0. Tested.

### Recommendation

`--conflict inline`, a wrapper script, and a marker check in the gate. The wrapper catches what is only visible during the update; the gate catches a bad commit
later, in CI. Keep `inline` over `rej`: it shows both sides in place and Git marks the file `UU`. The dropped-edit check covers its weakness.

The script as first tested. `template-update.ts` does the same and more: it also adds and compares the files that are the project's own. It is not in Bash, which reads a script while it runs it: Copier writes over the file in place, and Bash went on in the new one. Tested.

```bash
#!/usr/bin/env bash
# exit 0 clean, 3 conflict, 4 local edits dropped, 5 gate failed, otherwise Copier's own code
set -euo pipefail
copier=(uvx copier@9.19.3); ans=.copier-answers.yml
src=$(sed -n 's/^_src_path: //p' $ans); old=$(sed -n 's/^_commit: //p' $ans)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/tu.XXXXXX"); trap 'rm -rf "$tmp"' EXIT
grep -v '^_' $ans > "$tmp/data.yml" || true
"${copier[@]}" copy -q --defaults --skip-tasks --vcs-ref "$old" --data-file "$tmp/data.yml" "$src" "$tmp/old"
"${copier[@]}" update --defaults "$@"
bad=0
if [ -n "$(git ls-files -u)" ] ||
   git grep --untracked -nE '^(<{7} before updating|>{7} after updating)$' -- . ||
   git status --porcelain --ignored | grep -E '\.rej$'; then echo "conflicts" >&2; bad=3; fi
# deleted or binary files whose HEAD version differed from the old template = local edits dropped
lost=$( { git diff --name-only --diff-filter=D; git diff --numstat | sed -n $'s/^-\t-\t//p'; } | sort -u |
  while IFS= read -r f; do
    [ -f "$tmp/old/$f" ] && git show "HEAD:$f" | cmp -s - "$tmp/old/$f" || echo "$f"; done)
[ -z "$lost" ] || { printf 'local edits dropped (git show HEAD:<file>):\n%s\n' "$lost" >&2; [ $bad = 0 ] && bad=4; }
[ $bad = 0 ] || exit $bad
[ -z "${PREP:-}" ] || sh -c "$PREP" || exit 5     # for example: bun install
make -s check || exit 5
```

Results: exit 3 on the conflict, no false alarm on the `=======` file, and it named exactly the three lost files (deleted, renamed, binary) while ignoring an
unedited deletion. Limits: a deleted directory symlink would probably be reported as dropped (false alarm, not tested); file names with unusual characters not tested.

In `make check`: `! git grep -nE '^(<{7} before updating|>{7} after updating)$'`. Tested: fails after markers were committed.

## 2. File mechanics

All rows tested unless marked.

| Case                                                                | Result                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Executable bit                                                      | Kept on copy and update. A mode-only change in the template (644 → 755) also arrives.                                                                                                                                                                                |
| Symlink `.claude/skills/x` → `../../.agents/skills/x`               | **Default: replaced by a real directory with copied files.** With `_preserve_symlinks: true`: kept as a link (Git mode 120000), new links arrive, removed links go. Default is documented: <https://copier.readthedocs.io/en/stable/configuring/#preserve_symlinks>. |
| Turning `_preserve_symlinks` on in a later version                  | **Update crashes** (`AssertionError`, exit 1) with files half written. Fix per project: replace the directory with the link, commit, update again.                                                                                                                   |
| `${{ }}` and `{{ }}` in a file **without** `.jinja`                 | Untouched.                                                                                                                                                                                                                                                           |
| `${{ matrix.go }}` in a `.jinja` file                               | Copy fails: `'matrix' is undefined`.                                                                                                                                                                                                                                 |
| `${{ runner }}` in a `.jinja` file                                  | **Silently becomes `$`.**                                                                                                                                                                                                                                            |
| `{% raw %}${{ matrix.go }}{% endraw %}` in a `.jinja` file          | Correct.                                                                                                                                                                                                                                                             |
| Makefile tabs, plain and `.jinja`                                   | Kept; the result runs.                                                                                                                                                                                                                                               |
| Conditional file name and directory name                            | Created only when true. Changing the answer later removes one set and adds the other.                                                                                                                                                                                |
| `_exclude: ["*.draft"]`                                             | Not copied.                                                                                                                                                                                                                                                          |
| Managed file the project deleted                                    | Stays deleted.                                                                                                                                                                                                                                                       |
| `_skip_if_exists` file the project deleted                          | **Comes back** on the next update (documented: <https://copier.readthedocs.io/en/stable/configuring/#skip_if_exists>).                                                                                                                                               |
| `_skip_if_exists` file the template later removes                   | **Deleted from the project, with its edits.**                                                                                                                                                                                                                        |
| One-time file using `_exclude` when `_copier_operation == 'update'` | Edited copy kept, deleted copy stays deleted, still kept after the template drops the file.                                                                                                                                                                          |
| Managed → `_skip_if_exists` in v2                                   | Local edits kept, no conflict. If the content also changes in v2, unedited projects keep the v1 text.                                                                                                                                                                |
| Template deletes or renames a file                                  | Unedited: applied cleanly. Edited: see "edits lost" above.                                                                                                                                                                                                           |

- Workflows: a `.jinja` suffix needs `{% raw %}` around GitHub's own braces. [ci.md](ci.md) accepts that, so that a project has one file and one check.
- To stop shipping a one-time file under `_skip_if_exists` only, add it to `_exclude` in the same release; tested, the project's file survives. Copier applies the new version's excludes to the old render (<https://github.com/copier-org/copier/blob/v9.19.3/copier/_main.py#L1462-L1466>).
- The copy-only pattern is in the docs: <https://copier.readthedocs.io/en/stable/configuring/#exclude>.

**`_migrations`** (tested unless marked): needs `--trust` only when the update crosses the migration's version. Without it: exit 4, nothing changed. A first copy
and later updates do not need it. `--skip-tasks` does not avoid it. A "before" migration doing `git mv old new` turned a silent rename loss into a visible
conflict covering most of the file, not a clean merge. Ordering and version rules, documented: <https://copier.readthedocs.io/en/stable/configuring/#migrations>.

**`_tasks`** (tested): refused without `--trust` on both copy and update, exit 4.

## 3. Adopting an existing repository

Tested sequence, on a branch with a clean tree:

1. `uvx copier@9.19.3 copy --overwrite --vcs-ref <tag> <template> .` and answer the questions.
2. `git diff`. For each changed file: take the template's version, restore yours (`git restore <file>`), or merge by hand. Delete new files you do not want.
3. Run `make check`, then commit everything **including `.copier-answers.yml`** in one commit.
4. Run `copier update --defaults` once. With no new tag it changed nothing (exit 0), which proves the baseline.

What later updates do to files the project changed before adoption (tested, v1 → v2):

- Copier compares your commit with a clean render of the recorded version. **Whatever you kept at step 3 becomes your intentional difference.**
- A restored `lint.cfg` kept its own line 2 and still received the template's change to line 8.
- A Makefile that kept its own `check` conflicted as soon as the template changed `check`.
- Template lines you left out are **not** offered again; only later changes to them arrive. A missing file is treated as deleted by you and never appears.

| Command                                       | Use                         | Tested result                                                                                                                                                                                                                               |
| --------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `copy` (no flag, no terminal)                 | —                           | Stops at the first differing file, exit 1, but has already written `.copier-answers.yml`                                                                                                                                                    |
| `copy --overwrite`                            | **Adoption**                | Overwrites managed files, respects `_skip_if_exists`; you decide in the diff                                                                                                                                                                |
| `copy --overwrite --skip X`                   | Files certain to stay yours | X untouched, but you never see what you declined. Not recorded, so later updates still merge into X                                                                                                                                         |
| Hand-written `.copier-answers.yml` + `update` | Do not                      | Missing template files count as deleted and never arrive. Docs also forbid editing it: <https://copier.readthedocs.io/en/stable/updating/#never-change-the-answers-file-manually>                                                           |
| `recopy`                                      | Repair only                 | Needs an answers file (exit 1 without). Overwrites all local edits in managed files and brings deleted files back. Documented as not the normal way to update: <https://copier.readthedocs.io/en/stable/generating/#regenerating-a-project> |

A built-in `copier adopt` is requested but open, with no maintainer reply: <https://github.com/copier-org/copier/issues/2486>.

## 4. JSON edited by both sides

Tested on `.claude/settings.json` and `package.json`:

| Both sides…                               | Result                                                                 |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| append a different entry to the same list | Conflict; the file is **invalid JSON** until resolved                  |
| append the identical entry                | Clean, one copy                                                        |
| edit places far apart                     | Clean and valid                                                        |
| edit neighboring dependency lines         | Conflict                                                               |
| add the same key in different places      | **Clean merge, valid JSON, duplicate key; the last one wins silently** |

`--context-lines 1` did not remove the first or fourth conflict. Nothing checks for a duplicate key, so read the diff of such a file.

| Option                                                                                   | Fits                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Template never owns it after the first copy (`_exclude` on update)                       | **`package.json`.** Name, dependencies and scripts belong to the project. The gate can check the few required script names.                                                                                                                                 |
| Template owns it fully, project does not edit                                            | **`.claude/settings.json`**, when the project has nothing to add                                                                                                                                                                                            |
| Additions come from an answer (`extra_allow`, type `yaml`, rendered with `to_nice_json`) | `.claude/settings.json` when some projects do add entries. Tested: `copier update --data 'extra_allow=[…]'` gave valid JSON and stored the answer.                                                                                                          |
| Separate file                                                                            | Not for shared Claude Code settings: lists merge across user, project and local files, but the only other project file, `settings.local.json`, is personal and not committed (<https://code.claude.com/docs/en/settings>). Works for Makefiles (`include`). |
| Marked section inside the JSON                                                           | No: JSON has no comments, and Copier has no such feature that I found                                                                                                                                                                                       |

## 5. Testing the template

Read on 2027-01-01, eight maintained templates, at these commits:

| Template (commit)                                                                                                                                                | How it tests                                                                                                                                            | Tests update?                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [copier-uv](https://github.com/pawamoy/copier-uv/blob/7579782b6f5bd98fc55459fb00c3ac080280b273/tests/test_project.sh)                                            | Shell script: generate, format must change nothing, run its `make check-*` targets; on main it also pushes a test repo and waits for that repo's own CI | No                                                                                      |
| [substrate](https://github.com/superlinear-ai/substrate/blob/ad9b9f61cd4c895a71f98994ab5547b461772eeb/.github/workflows/test.yml)                                | CI matrix (Python × type × typing), then the project's lint and test                                                                                    | No                                                                                      |
| [pypackage-template](https://github.com/browniebroke/pypackage-template/blob/5fe8f2615d4097dd8468deafd0a7591daa86c036/.github/workflows/ci.yml)                  | CI matrix (answer set × command), plus pytest calling `run_copy`                                                                                        | No                                                                                      |
| [scientific-python/cookie](https://github.com/scientific-python/cookie/blob/11a8d7d043878c466c0039f2e1776c179490f2bc/.github/workflows/reusable-cookie.yml)      | nox, one run per backend, on Linux, macOS and Windows                                                                                                   | No                                                                                      |
| [NLeSC](https://github.com/NLeSC/python-template/blob/f1836674700cc3415fec545565fa15a7be6f24c8/tests/test_project.py)                                            | pytest-copie, then the project's pytest, ruff, docs and build                                                                                           | No                                                                                      |
| [LINCC](https://github.com/lincc-frameworks/python-project-template/blob/42629aafa2cb46e2ac4a8f7b5f23c6ff96c2ddea/tests/test_package_creation.py)                | pytest-copie, plus a weekday scheduled run to catch outside breakage                                                                                    | No                                                                                      |
| [ss-python](https://github.com/serious-scaffold/ss-python/blob/9222f049827f9d037d1697ba4e859fea61c309b5/Makefile)                                                | Regenerates its own repository from the template                                                                                                        | No                                                                                      |
| [DiamondLightSource](https://github.com/DiamondLightSource/python-copier-template/blob/473a7126cb7c8221e2914c04fde5494b89064091/tests/test_example.py#L171-L205) | pytest with `run_copy`                                                                                                                                  | **Yes**: updates a published example repo to HEAD and requires it to equal a fresh copy |

- **Common:** generate one project per answer set and run that project's own checks; pytest or shell, no special framework.
- **Rare:** testing `update` (1 of 8). None updates explicitly from the previous tag. This is a small sample, all Python templates; I found no Go or TypeScript one to compare.
- **Helpers:** pytest-copie supports copy and update and is active (<https://github.com/12rambau/pytest-copie>, 2026-07-20). pytest-copier's last commit is 2024-01-09 (<https://github.com/noirbizarre/pytest-copier>). copier-template-tester says it only tests copy (<https://github.com/KyleKing/copier-template-tester>). Plain scripts are enough here and add no dependency.

**Recommended CI for the template:** for each of Go, TypeScript and Python:

1. Copy at `HEAD`, `git init`, commit, `make check`.
2. Copy at the previous tag, commit, `copier update --vcs-ref HEAD`, no conflict, then `diff -r --no-dereference --exclude=.git` against the fresh copy must be empty.
3. A fixture with local edits, updated through the wrapper script, to prove edits survive.

Step 2 was tested on a template with symlinks, deletions and two languages: passes. It correctly failed when a one-time file changed, so list those as expected differences.
Pass the template as an **absolute** path: Copier stores `_src_path` as given, and `.` breaks once you change directory (tested). CI needs full history and tags (`fetch-depth: 0`).
A dirty local template with `--vcs-ref HEAD` includes uncommitted changes, with a warning (tested).

## 6. Versioning and rollout

- **Tags:** Copier picks the newest PEP 440 tag; `--vcs-ref` chooses another (<https://copier.readthedocs.io/en/stable/updating/>). Suggested meaning: patch = no action, minor = new files or checks, major = the owner must do something. Publish an upgrade note for each major.
- **`copier check-update`** (tested): exit 0 even when an update exists; `--quiet` exits 2 when one exists; `--output-format json` gives `update_available`. Scripts must use `--quiet` or the JSON.
- **Renovate** (documented, <https://docs.renovatebot.com/modules/manager/copier/>): reads `.copier-answers.yml`, uses `git-tags` and `pep440`, runs `copier update --skip-answered --defaults --vcs-ref <tag>`. Conflicts are reported on the PR, but the conflicted file is still committed to the branch, and silent edit loss is not checked (from the source linked in 1). So the gate's marker check must be a required CI check. `--trust` is used only if the self-hosted `allowScripts` is on. Whether the hosted app can run Copier: UNVERIFIED.
- **Trust** (documented): tasks, migrations and Jinja extensions need `--trust` or an entry in the user's `settings.yml` (<https://copier.readthedocs.io/en/stable/settings/#trusted-locations>). That entry is machine-level, so it conflicts with "each project works on its own".
- **Avoid tasks.** They run on every update and in both temporary renders (<https://github.com/copier-org/copier/blob/v9.19.3/copier/_main.py#L1441-L1530>), need trust, and block hosted automation. Put setup in `make setup`.

## 7. Swapping a tool for some projects only (pnpm → Bun)

Tested with a template at v1.0.0 (pnpm), five projects with local changes, v2 (Bun), v1.1.0 (a maintenance tag on a side branch) and v3. Neither tool was installed;
lockfiles and the gate were placeholders.

### (a) The two projects left alone

They keep working: nothing changed and their gate passed. `check-update` reports v2 for them forever. When they later want one unrelated fix:

| Approach                                                       | Tested result                                                                                                                                          | Cost                                                                                      |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Maintenance tag `v1.1.0`, taken with `--vcs-ref v1.1.0`        | Works: only the fix arrived. A later update to v2 also worked.                                                                                         | Every fix is made twice. Bare `copier update` jumps to v2, so nobody may forget the flag. |
| **`package_manager` question** supporting both during the move | Works: all projects take the same newest tag, each keeps its tool. Switching is `copier update --data package_manager=bun`; switching back worked too. | The template and its tests carry both tools until pnpm is dropped.                        |
| Accept v2                                                      | Works                                                                                                                                                  | Forces the migration they wanted to avoid.                                                |

**Recommendation: the question.** It fits "three switch, two stay" best. Two traps, both tested:

- **Introduce the question with the old tool as default.** With `default: bun`, an existing project running `--defaults` was switched to Bun without being asked.
- **Projects must pass through that release before the default changes.** One that jumped from v1.0 straight to the release with `default: bun` was switched silently. Safer: keep `default: pnpm` while any pnpm project exists, and pass `bun` for new ones.
- Removing `pnpm` from `choices` later also switched the remaining project to Bun with no error. Do it only in a major version.

Use a maintenance tag only for a project frozen for good that needs a rare security fix.

### (b) What changes and what goes stale

| Changed by the update                                                             | Left stale                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `package.json` `packageManager` (if managed), Makefile, CI step, managed docs     | `pnpm-lock.yaml` still there, no `bun.lock`                  |
| `pnpm-workspace.yaml` deleted, **including a project's own extra line, silently** | `scripts/dev.sh`, `README.md` and `AGENTS.md` still say pnpm |

After the update: `git grep --untracked -il pnpm`. Bun converts `pnpm-lock.yaml` on `bun install` when no `bun.lock` exists, keeps the old lockfile, and moves
workspace settings into `package.json` (documented: <https://bun.sh/docs/pm/cli/install>). That needs `pnpm-workspace.yaml` to still exist, so
**run `bun install` before the template update deletes it**, or restore it first. `bun install --frozen-lockfile` never writes `bun.lock`, so CI alone will not create it.

### (c) Is `_migrations` worth it?

No. It needs `--trust` from everyone crossing that version, and it cannot fix project-written scripts or docs. An upgrade note plus the gate is enough, **if** the gate
fails when the lockfile does not match `packageManager`. Tested with a placeholder gate: it failed right after the update and passed once the lockfile was replaced.
Also fail when both lockfiles exist. Reconsider for a mechanical change across many projects.

### (d) Skipping versions and going back

- v1 → v3 directly: works, local target kept (tested). Migrations between the two versions all run (documented).
- `copier update` to an older version is refused: "Downgrades are not supported" (tested). `recopy --vcs-ref <old>` works but overwrites local edits (tested).
- **To go back, `git revert` the update commit.** The answers file returns to v1, the gate passed, and a later update to v3 worked (tested). So keep each update in its own commit.

### (e) Updating several projects in one go

Tested: one Git worktree and branch per project, never pushes, stops at the first problem. `template-update.sh` is the script in section 1, and is now `template-update.ts`.

```bash
#!/usr/bin/env bash
# fanout.sh <tag> <repo>...
set -uo pipefail
here=$(dirname "$0"); ref=$1; shift
for repo; do
  wt="$repo.update-$ref"
  [ -z "$(git -C "$repo" status --porcelain)" ] || { echo "STOP $repo: dirty"; exit 1; }
  git -C "$repo" worktree add -q -b "template/$ref" "$wt" || exit 1
  ( cd "$wt" && "$here/template-update.sh" --vcs-ref "$ref" ) >"$wt.log" 2>&1; rc=$?
  [ $rc = 0 ] || { echo "STOP $repo: exit $rc, inspect $wt and $wt.log"; exit $rc; }
  git -C "$wt" add -A && git -C "$wt" commit -qm "chore: update template to $ref" || exit 1
  echo "OK   $repo"
done
```

- p1: updated and committed on its branch. p2: stopped with exit 4, its edited `pnpm-workspace.yaml` was about to vanish. p3: stopped with exit 3, a conflict in the workflow file. Without the new lockfile p1 stopped with exit 5 (gate).
- Every project's main checkout stayed clean and on `main`. After fixing a stopped project, rerun with the remaining ones.
- Call it from outside the projects, list the projects explicitly, and use absolute paths.

## UNVERIFIED

- Private or GitHub-hosted templates (`gh:`): only local-path templates were tested.
- Linux and Windows behavior; Git versions other than 2.56.0.
- Real pnpm and Bun runs; the Bun behavior is from its docs.
- Whether Mend's hosted Renovate can run Copier.
