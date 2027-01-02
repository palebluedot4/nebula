---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - copier.yml
  - template/.claude/hooks/format.ts
  - template/.claude/settings.json.jinja
  - template/.prettierrc.yaml
watches: claude-code
---

# Sandbox and permission settings for a generated project

Which sandbox keys and permission rules should every generated project commit in `.claude/settings.json`, and which should it leave out?

Surveyed 2027-01-01 with Claude Code 2.1.358 (2026-12-24). **[T]** was run that day inside a sandboxed Claude Code shell on macOS (Seatbelt, no local binding, no Unix sockets, no allowed domains). **[J]** is my judgment. **UNVERIFIED** was not confirmed. Nothing ran on Linux, and no settings file was changed, so the final file has not been tried as a whole.

## Answer

- **Ship a strict sandbox with almost no openings:** `enabled`, `failIfUnavailable`, `allowUnsandboxedCommands: false`, `autoAllowBashIfSandboxed: false`, a few narrow `excludedCommands` and two hidden token variables.
- **No allowed domains unless a project names some, no writable home folders, no weaker modes.** People install outside the sandbox with `make setup` and `make tools`. In auto mode Claude can still name the hosts one command needs, and the classifier reviews them.
- **Caches go to `/tmp/claude`,** which the sandbox already lets commands write to, through `env`. No cache folder in the home directory needs opening.
- **Local ports are opened per language,** not in the shared file. Terraform providers need a Unix socket, which `allowLocalBinding` does not open.
- **Few rules:** ask before a push or a merge; deny reading secrets, editing installed programs and skipping the commit hook.

## 1. Every sandbox key

"Any" means that a project file is honored. All entries come from the [settings reference](https://code.claude.com/docs/en/settings-reference#sandbox-settings) unless linked otherwise; versions and dates come from the [changelog](https://code.claude.com/docs/en/changelog). Keys marked * lose their loosening value from a project file when an administrator requires the sandbox ([list](https://code.claude.com/docs/en/sandbox-admin-config)).

| Key                                                                                                                            | Does                                                        | Default                                | Scope                                               | Verdict                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `enabled`                                                                                                                      | Turns the sandbox on                                        | `false`                                | Any*                                                | **Ship `true`**                                                                                    |
| `failIfUnavailable`                                                                                                            | Claude Code exits if the sandbox cannot start               | `false`: runs unsandboxed              | Any*                                                | **Ship `true`**; say so in the README                                                              |
| `allowUnsandboxedCommands`                                                                                                     | Lets Claude retry a command outside                         | `true`                                 | Any                                                 | **Ship `false`**; otherwise auto mode's classifier can approve the retry with no prompt            |
| `autoAllowBashIfSandboxed`                                                                                                     | Approves sandboxed commands without a prompt                | `false`; was `true` before 2.1.325 [1] | Any                                                 | **Ship `false`**: an omitted key changed meaning in 2026                                           |
| `excludedCommands`                                                                                                             | Runs matching commands outside                              | none                                   | Any*                                                | **Ship a few**, section 3                                                                          |
| `filesystem.allowWrite`                                                                                                        | More writable folders                                       | none                                   | Any*                                                | Leave out                                                                                          |
| `filesystem.denyWrite`                                                                                                         | Read-only folders inside the project                        | none                                   | Any                                                 | For what hooks run or read as code and Claude may still edit; `Edit` deny rules fill the same list |
| `filesystem.denyRead`                                                                                                          | Unreadable paths                                            | none                                   | Any                                                 | Leave out; `Read` deny rules fill it                                                               |
| `filesystem.allowRead`                                                                                                         | Reopens a denied path                                       | none                                   | Any*, but not for the credentials hidden by default | Leave out                                                                                          |
| `filesystem.ask` (2.1.354)                                                                                                     | Blocks a path until you approve it                          | none                                   | Any                                                 | Leave out; for personal folders                                                                    |
| `filesystem.disabled` (2.1.216)                                                                                                | No file limits                                              | `false`                                | User, managed                                       | Cannot ship                                                                                        |
| `credentials.files`, `.envVars` with `deny` (2.1.187)                                                                          | Hides a file or a variable                                  | none                                   | Any                                                 | **Ship `envVars`**; files are personal, README                                                     |
| `credentials.preset` (2.1.341)                                                                                                 | Hides SSH, cloud, Vault, Terraform and GnuPG logins         | `"standard"`                           | User, managed                                       | Default                                                                                            |
| `credentials` `mask`, `awsPairs`, `sigv4`, `allowPlaintextInject`; `network.tlsTerminate`                                      | A command signs in without seeing the secret                | off                                    | User, managed                                       | Cannot ship                                                                                        |
| `network.allowedDomains`                                                                                                       | Hosts open to every command                                 | none                                   | Any*                                                | Empty; the question `allowed_domains` fills it                                                     |
| `network.deniedDomains` (2.1.113)                                                                                              | Blocks hosts                                                | none                                   | Any                                                 | Leave out                                                                                          |
| `network.strictAllowlist` (2.1.219)                                                                                            | Refuses all other hosts, and ignores the project's own list | `false`                                | User, managed                                       | README, for the strictest setup                                                                    |
| `network.allowLocalBinding`                                                                                                    | macOS: listen on any port, connect to every localhost port  | `false`                                | Any*                                                | **Per language**                                                                                   |
| `network.allowLocalPorts` (2.1.352)                                                                                            | macOS: connect to the listed localhost ports only           | none                                   | UNVERIFIED: in the changelog, not in the reference  | Leave out until documented                                                                         |
| `network.allowUnixSockets`                                                                                                     | macOS: named sockets                                        | none                                   | Any*                                                | **Terraform only**                                                                                 |
| `network.allowAllUnixSockets`                                                                                                  | Every socket, Docker's included                             | `false`                                | Any*                                                | Leave out                                                                                          |
| `network.allowMachLookup`                                                                                                      | macOS: more system services                                 | none                                   | Any*                                                | Leave out                                                                                          |
| `network.httpProxyPort`, `.socksProxyPort`                                                                                     | Your own proxy; Claude Code stops filtering                 | none                                   | Any*                                                | Leave out                                                                                          |
| `enableWeakerNetworkIsolation`                                                                                                 | macOS: reach the system's TLS trust service                 | `false`                                | Any*                                                | Leave out, section 4                                                                               |
| `enableWeakerNestedSandbox`                                                                                                    | Linux: run in an unprivileged container                     | `false`                                | Any*                                                | README, containers only                                                                            |
| `ignoreViolations`                                                                                                             | Hides reports, not access                                   | none                                   | Any*                                                | Leave out                                                                                          |
| `allowAppleEvents`, `allowNestedUserNamespaces` (2.1.305), `allowNewRepositories` (2.1.346), `ripgrep`                         | Loosenings and a tool path                                  | off                                    | User, managed                                       | Cannot ship                                                                                        |
| `allowManagedDomainsOnly`, `allowManagedReadPathsOnly`, `allowManagedExcludedCommandsOnly` (2.1.345), `bwrapPath`, `socatPath` | Administrator locks                                         | off                                    | Managed                                             | Cannot ship                                                                                        |

[1]: https://code.claude.com/docs/en/settings-reference#sandbox-autoallowbashifsandboxed

[1] The changelog lists the change under 2.1.325 (2026-11-13); the reference says "Before v2.1.324". `enabledPlatforms`, which would exempt native Windows, is in the [public schema](https://json.schemastore.org/claude-code-settings.json) as managed only.

**One neighbor to leave out:** `permissions.blockReadsOutsideWorkingDirectories` (2.1.257) is honored from a project and hides the whole home folder. It also [ignores the project's `allowRead`](https://code.claude.com/docs/en/settings-reference#sandboxed-commands-under-the-block). Go's module cache, and Node and Python versions installed under the home folder, would become unreadable. It suits the user's own file, together with `additionalDirectories`.

## 2. Common mistakes

- **`"attribution": false`** makes versions before 2.1.281 [skip the whole file](https://code.claude.com/docs/en/settings-reference#attribution), deny rules and sandbox included. Use the object form.
- **`Write(path)` rules** [match nothing](https://code.claude.com/docs/en/permissions#read-and-edit); `Edit` rules cover writing.
- **Opening `~/go`** also opens `~/go/bin`. Anthropic: "Keep any folder you allow off your `$PATH`" ([setup](https://code.claude.com/docs/en/sandbox-setup)). The same holds for any folder from which programs are later run.
- **Excluding `gh *`** lets `gh api`, `gh repo` and `gh extension` run unsandboxed with the user's login. Excluding `docker compose *` lets a container mount any host folder.
- **`autoAllowBashIfSandboxed: true`** has done nothing in auto mode since 2.1.345, and in other modes it goes against Anthropic's example.
- **`denyWrite` for `bin` and `node_modules`** repeats `Edit` deny rules, which Claude Code [adds to the same list](https://code.claude.com/docs/en/settings-reference#sandbox-filesystem). Rules against a force push repeat the ask on `git push` [T, on a model of the documented matching].
- **`Read(**/.env.*)`** also hides `.env.example`. `Bash(git commit * -n*)` refuses a message such as `"a -n b"` [T, same model].

## 3. Who stops what

| Layer                  | Decides                                                                                                                                                                                                  | Cannot stop                                                                                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deny and ask rules     | By the text of the command, before the classifier, in every mode                                                                                                                                         | The same act in other words: `sh -c '…'`, a script ([limits](https://code.claude.com/docs/en/permissions#bash-rule-limits))                                                                                               |
| Auto mode's classifier | By meaning: force push, `git reset --hard`, `terraform destroy`, code from the internet, leaked secrets ([list](https://code.claude.com/docs/en/permission-modes#what-the-classifier-blocks-by-default)) | What it misjudges: 17% of overeager actions pass (2026-03-25, [Anthropic](https://www.anthropic.com/engineering/claude-code-auto-mode)). It allows pushing to `main` and reading `.env` by default                        |
| Sandbox                | By what the process does, whatever it is called                                                                                                                                                          | File tools, hooks, MCP servers and excluded commands, which [run outside it](https://code.claude.com/docs/en/sandbox-reference#what-runs-outside-the-sandbox); damage inside the project; reading most of the home folder |

A rule and the sandbox also work together: a `Read` or `Edit` deny rule becomes a limit of the operating system for sandboxed commands, so a test that opens `.env` fails too. The classifier has no such link, and Anthropic calls it "one layer of defense-in-depth inside a sandbox, not a substitute for one" (2026-05-25, [source](https://www.anthropic.com/research/how-we-contain-claude)). None of it is a security boundary ([docs](https://code.claude.com/docs/en/sandboxing)).

**The largest gap is our own.** The Stop hook runs `make check` outside the sandbox, so code that Claude wrote runs there with full access. Protecting `bin/` and `node_modules/` does not close that. It protects the part no diff shows, because Git ignores those folders.

Rules worth shipping:

| Rule                                                                                                  | Reason                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ask `Bash(git push *)`, `Bash(git -* push*)`                                                          | The last step a person sees. Together they cover a plain force push, and one with a flag before `push`, such as `git -C . push`                                                                                                    |
| ask `Bash(gh pr merge *)`, `Bash(gh pr -*)`                                                           | Publishes to `main`. Anthropic's example denies it. The second is for a flag before `merge`, such as `gh pr -R a/b merge`                                                                                                          |
| ask `Bash(gh release -*)`, and `create`, `delete`, `delete-asset`, `edit`, `new` and `upload` by name | Each changes at once what others see. The first is for a flag before the subcommand. Reading one does not ask                                                                                                                      |
| ask `Bash(gh * --body-file*)`, `Bash(gh * -F*)`, `Bash(gh * --template*)`, `Bash(gh * -T*)`           | The text comes from a file, and outside the sandbox that can be `.env` [J]                                                                                                                                                         |
| deny `Read(**/.env)`, `Read(**/.env.*)`, then `Read(!**/.env.example)`                                | A secret in the transcript cannot be taken back. The `!` form is [documented](https://code.claude.com/docs/en/permissions#special-characters-and-negation) for rules of the same file; its effect inside the sandbox is UNVERIFIED |
| deny `Edit(/bin/**)`, `Edit(/node_modules/**)`, `Edit(/scripts/harness/**)`                           | Hooks run these programs outside the sandbox, and Git does not show a change in the first two                                                                                                                                      |
| deny `Bash(git commit *--no-v*)`, `Bash(git commit -n *)`                                             | Skipping the hook is the usual shortcut. `git commit -nm` gets past; CI is the backstop, and without CI there is none                                                                                                              |

**Left out:** rules on `git config` and forced pushes (covered above); on `gh repo`, `gh api` and `gh gist` (no longer excluded, so on macOS they fail in the sandbox [T]; elsewhere the classifier decides); on `git reset --hard` and `git clean` (the classifier blocks them, and Anthropic's example denies them, so this is a close call [J]); and allow rules, which skip the classifier.

**Excluded commands.** `git push *` needs the owner's login. `gh` needs it as well, and on macOS fails TLS inside [T]. Its subcommands are named one by one. Those left out write files, as `gh run download --dir`, `gh release download --dir` and `gh pr checkout` do, also into a folder that hooks run code from, or delete something, as `gh issue delete` and `gh pr close --delete-branch` do, or were not needed yet [J]. An entry works only for a plain command: a `cd`, a redirect, a `make` target or a path in front [keeps it sandboxed](https://code.claude.com/docs/en/settings-reference#sandbox-excludedcommands), and so does `git -C` ([open issue](https://github.com/anthropics/claude-code/issues/121125)). Another open issue says that in the desktop app excluded `gh` commands still get the proxy and fail TLS ([#100809](https://github.com/anthropics/claude-code/issues/100809)).

**Where the push rule belongs.** Anthropic advises to keep it in the user's own file, "because then your cloud sessions would sit there waiting for you" (2026-12-16, [article](https://claude.dev/blog/rethinking-claude-code-best-practices/)). A template cannot write there. So the template ships it [J]: remove it from a project that cloud sessions push from.

**What the format hook may run.** v0.1.4 protected the programs, and not the other ways into the hook. Each of these ran planted code outside the sandbox [T]:

- `scripts/harness/config.ts`, which the hook imports.
- The tools of a linked worktree, or of a directory whose `.git` file names the project's. Also `tsgolint` there, which the protected oxlint looks for in the working directory.
- Configuration beside the edited file: `prettier.config.mjs`, `.markdownlint-cli2.mjs`, `.markdownlint.cjs`, and a plugin or rule that a YAML or JSON file names.
- At the root, `oxlint.config.ts`, and `jsPlugins` in `.oxlintrc.json`.
- Two programs that `git check-ignore` starts if the repository's configuration names them: `core.fsmonitor`, and `core.sshCommand` to fetch a `.gitignore` that is missing. `.git/config` is read-only, but `.git/commondir` can name another one; whether the sandbox lets a command write that was not tried.

So the hook runs only the tools of the directory that the session started in, passes `--no-modules` to markdownlint-cli2, names one configuration file each for Prettier and oxlint, and turns both of git's programs off. Those files and `scripts/harness/` are read-only. In a linked worktree it leaves oxlint to the gate. **The price:** options in another file, or in a worktree, count for `make check` and not for the hook. What the protected configuration itself names is still open, if it is a file of the project. Rejected:

- Accepting only the worktrees that `git worktree list` names: in a real one the tools can be replaced too [T].
- `--no-config` for Prettier: it also ignores `.editorconfig` [T].
- Protecting every name that Prettier looks for: Linux can leave an empty file for each that does not exist (section 5), and an empty `.prettierrc.json` is not valid. So each project has a `.prettierrc.yaml`.

## 4. What each language needs

| Tool                                          | In the default sandbox                                                                                                                                                                                                         | What to do                                                                                                                                                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Go build, test, vet                           | First build passed, the second failed: `open …/go-build/…: operation not permitted` [T]. A read-only module cache is fine offline [T]                                                                                          | `env.GOCACHE` = `/tmp/claude/go-build` [T]. It must be absolute [T], and I found no way to name the project folder in `env`                                                                                 |
| golangci-lint                                 | Its cache is outside the project                                                                                                                                                                                               | `env.GOLANGCI_LINT_CACHE` beside it (UNVERIFIED)                                                                                                                                                            |
| Go tests that listen                          | `bind: operation not permitted`, for TCP and Unix sockets [T]                                                                                                                                                                  | `allowLocalBinding: true` for TCP                                                                                                                                                                           |
| Go downloads                                  | `x509: OSStatus -26276` even with the host allowed [T]                                                                                                                                                                         | A person runs them. For one command, `SSL_CERT_FILE=/etc/ssl/cert.pem` fixed it [T]: Go 1.27 [honors it on macOS](https://go.dev/doc/go1.27)                                                                |
| pnpm install                                  | Fails on its store lock [T]; passes with `XDG_RUNTIME_DIR` and the store inside the project [T]                                                                                                                                | A person runs it                                                                                                                                                                                            |
| `pnpm run`, `pnpm exec`, `node --run`, Vitest | Work [T]; Vitest also with `node_modules` read-only [T]                                                                                                                                                                        | Nothing                                                                                                                                                                                                     |
| Vitest tests or a dev server that listen      | `listen EPERM` [T]                                                                                                                                                                                                             | `allowLocalBinding: true` in that project                                                                                                                                                                   |
| uv                                            | `uv run` fails on its cache lock, even with `--no-sync` [T]. With an empty cache in `/tmp/claude` and a read-only `.venv` it passes offline [T]                                                                                | `env.UV_CACHE_DIR`. A relative `cache-dir` in `pyproject.toml` also works, but makes a second cache in each subfolder [T]                                                                                   |
| `uvx` with a download, Copier                 | Without settings uv fails on its cache, its tool folder and TLS (`invalid peer certificate: … OSStatus -26276`), and Copier on its cache: `Operation not permitted` in `~/Library/Caches/copier` [T]                           | For one command, with the hosts named: `SSL_CERT_FILE=/etc/ssl/cert.pem`, and `UV_CACHE_DIR`, `UV_TOOL_DIR` and `COPIER_CACHE_DIR` in the temporary directory. With these it rendered v0.1.4 [T]. See below |
| ruff, pytest, pyright                         | Work from `.venv` [T]                                                                                                                                                                                                          | Nothing; keep caches out of Git, or ruff checks them [T]                                                                                                                                                    |
| `terraform fmt`                               | Works [T]                                                                                                                                                                                                                      | Nothing                                                                                                                                                                                                     |
| `terraform init`                              | TLS fails, and `SSL_CERT_FILE` does not help: 1.17.3 is built with Go 1.26 [T]                                                                                                                                                 | A person runs it                                                                                                                                                                                            |
| `terraform validate`, `test`                  | Fail: `listen unix …: bind: operation not permitted` [T]                                                                                                                                                                       | See below                                                                                                                                                                                                   |
| PostgreSQL server                             | `initdb` fails: `shmget … Operation not permitted` [T]                                                                                                                                                                         | A person starts it, never Claude                                                                                                                                                                            |
| PostgreSQL client                             | Localhost is closed [T]                                                                                                                                                                                                        | `allowLocalBinding: true` on macOS                                                                                                                                                                          |
| Git commit                                    | Works, and runs hooks inside the sandbox [T]. `.git/config` and `.git/hooks` are read-only [T], so `make setup` must set `core.hooksPath`. `git worktree add` [fails](https://code.claude.com/docs/en/changelog) since 2.1.323 | Nothing                                                                                                                                                                                                     |
| Signed commits                                | A key outside `~/.ssh` works [T]; keys in `~/.ssh` and `~/.gnupg` are [hidden](https://code.claude.com/docs/en/sandbox-troubleshooting)                                                                                        | The user commits, or opens the key in their own settings                                                                                                                                                    |

**Terraform: `allowLocalBinding` is not the key.** Providers [listen on a Unix socket](https://github.com/hashicorp/go-plugin/blob/v1.7.0/server.go) on every system but Windows, and Anthropic's [sandbox runtime](https://github.com/anthropic-experimental/sandbox-runtime/blob/main/src/sandbox/macos-sandbox-utils.ts) opens only TCP and UDP for `allowLocalBinding`. Allow one folder in `allowUnixSockets` and point `PLUGIN_UNIX_SOCKET_DIR` at it; the runtime treats an entry as a folder. That this works through Claude Code's setting is UNVERIFIED. If it does not, leave both commands to the Stop hook, which is not sandboxed. Do not exclude `terraform *`: that would free `apply` as well.

**PostgreSQL has a side effect.** A public report says that a refused `shmget` still leaves a memory segment behind, and that macOS runs out after 32 ([open issue](https://github.com/anthropics/claude-code/issues/91555)). It also says that the refusal comes only while two sandboxed commands overlap; mine was refused when run alone, though another session may have been active.

**Why no cache folder in the home directory.** What a sandboxed command writes there is later run by programs outside. `/tmp/claude` is [writable by default](https://code.claude.com/docs/en/settings-reference#sandbox-filesystem), so using it opens nothing new. The price is a cold cache after macOS cleans `/tmp`. The hooks get the same `env`.

**Hosts, for `make setup` or for one command:** Go `proxy.golang.org`, `sum.golang.org`, and `vuln.go.dev` for govulncheck; Node `registry.npmjs.org`; Python `pypi.org`, `files.pythonhosted.org`; Terraform `registry.terraform.io`, `releases.hashicorp.com`; GitHub `github.com`, `api.github.com`. Anthropic warns against allowing `github.com` for good, since a command "can send anything it reads" there ([setup](https://code.claude.com/docs/en/sandbox-setup)).

**Rendering the template in the sandbox** is good for one thing: before the user applies or updates it, Claude can render a copy in a temporary directory and show what would change. The hosts are `pypi.org`, `files.pythonhosted.org` and `github.com`. Applying it to a project stays with the user.

**Installs run outside, by the user.** They run code from the internet, need hosts and write to protected folders. If Claude needs a new dependency, it edits the manifest and asks for `make setup`.

## 5. Linux, Windows, CI

- **Linux and WSL2** need `bubblewrap` and `socat`; on Ubuntu an [AppArmor profile](https://code.claude.com/docs/en/sandbox-troubleshooting) may be needed as well. Without them, `failIfUnavailable` stops Claude Code at the start.
- **Local ports.** On Linux each command has its own loopback. A test that starts its own server works with no setting; a database on the host cannot be reached, and `allowLocalBinding` has no effect.
- **Unix sockets.** Linux ignores `allowUnixSockets`; only `allowAllUnixSockets` helps. So `terraform validate` stays with the Stop hook and CI there.
- **Wildcards.** For writes, Linux enforces only a trailing `/**`, which is the form used below. Create `node_modules/` and `bin/` with `make setup` first: Linux can leave empty placeholders for denied paths that do not exist.
- **TLS** failures in section 4 are macOS only.
- **Native Windows** has no sandbox. With this file Claude Code [does not start](https://code.claude.com/docs/en/sandbox-admin-config); use WSL2.
- **CI** is unaffected as long as it does not run Claude. If it does, the runner needs the two packages. Anthropic's cloud sessions start anyway and do not enforce the sandbox (since 2.1.325).
- **Versions.** Ask for 2.1.345 or later. Older versions can skip the classifier, and auto mode itself needs it [from 2027-02-16](https://code.claude.com/docs/en/permission-modes#eliminate-prompts-with-auto-mode).

## 6. The files

**Shared**, hooks left out:

```json
{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "attribution": { "commit": "", "pr": "", "sessionUrl": false },
  "permissions": {
    "ask": [
      "Bash(git push *)",
      "Bash(git -* push*)",
      "Bash(gh pr merge *)",
      "Bash(gh pr -*)",
      "Bash(gh release -*)",
      "Bash(gh release create *)",
      "Bash(gh release delete *)",
      "Bash(gh release delete-asset *)",
      "Bash(gh release edit *)",
      "Bash(gh release new *)",
      "Bash(gh release upload *)",
      "Bash(gh * --body-file*)",
      "Bash(gh * -F*)",
      "Bash(gh * --template*)",
      "Bash(gh * -T*)"
    ],
    "deny": [
      "Read(**/.env)",
      "Read(**/.env.*)",
      "Read(!**/.env.example)",
      "Edit(/bin/**)",
      "Edit(/node_modules/**)",
      "Edit(/scripts/harness/**)",
      "Bash(git commit *--no-v*)",
      "Bash(git commit -n *)"
    ]
  },
  "sandbox": {
    "enabled": true,
    "failIfUnavailable": true,
    "allowUnsandboxedCommands": false,
    "autoAllowBashIfSandboxed": false,
    "excludedCommands": [
      "git push *",
      "gh pr checks *",
      "gh pr comment *",
      "gh pr create *",
      "gh pr diff *",
      "gh pr edit *",
      "gh pr list *",
      "gh pr merge *",
      "gh pr ready *",
      "gh pr reopen *",
      "gh pr review *",
      "gh pr status *",
      "gh pr view *",
      "gh issue close *",
      "gh issue comment *",
      "gh issue create *",
      "gh issue edit *",
      "gh issue list *",
      "gh issue reopen *",
      "gh issue status *",
      "gh issue view *",
      "gh run cancel *",
      "gh run list *",
      "gh run rerun *",
      "gh run view *",
      "gh run watch *",
      "gh release create *",
      "gh release edit *",
      "gh release view *"
    ],
    "credentials": {
      "envVars": [
        { "name": "GH_TOKEN", "mode": "deny" },
        { "name": "GITHUB_TOKEN", "mode": "deny" }
      ]
    }
  }
}
```

**Additions.** Merge each into the shared file; lists are joined.

| Project               | Add                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Go                    | `"env": { "GOCACHE": "/tmp/claude/go-build", "GOLANGCI_LINT_CACHE": "/tmp/claude/golangci-lint" }` and `sandbox.network.allowLocalBinding: true`                                                                                                                                                                                                                                                                                                                                                                              |
| TypeScript            | Nothing. `allowLocalBinding: true` once a test or a dev server listens                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Python                | `"env": { "UV_CACHE_DIR": "/tmp/claude/uv" }` and deny `Edit(/.venv/**)`. `allowLocalBinding: true` once a test listens                                                                                                                                                                                                                                                                                                                                                                                                       |
| Terraform             | `"env": { "PLUGIN_UNIX_SOCKET_DIR": "/tmp/claude/tf" }`, `sandbox.network.allowUnixSockets: ["/tmp/claude/tf"]`; deny `Read(**/*.tfstate)`, `Read(**/*.tfstate.*)`, `Read(**/*.tfvars)`, `Edit(/.terraform/**)` for each root, and the command rules of [terraform.md](terraform.md), section 6; hide `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` and `AWS_SESSION_TOKEN`, or your cloud's names. The gate creates the socket folder. **Waits for the first real provider:** `template/infra/README.md` says what to do then |
| SQL                   | `sandbox.network.allowLocalBinding: true` (macOS). A person starts the server; the test role should own nothing else                                                                                                                                                                                                                                                                                                                                                                                                          |
| A `.githooks/` folder | `sandbox.filesystem.denyWrite: ["./.githooks"]`: `git push` runs its hook outside                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| The format hook       | `denyWrite` for `./.prettierrc.yaml` and, for TypeScript, `./.oxlintrc.json` and `./.oxlintrc.base.json`: each can name a plugin, which the hook then runs outside                                                                                                                                                                                                                                                                                                                                                            |

Hiding the cloud variables matters because `terraform test` without mocks [can create real infrastructure](https://developer.hashicorp.com/terraform/cli/commands/test). It covers sandboxed commands only, so the gate must clear them for the Stop hook.

**One test for each promise.** Start a new session at the project root and ask Claude to run each command, with harmless values.

| Promise                             | Command                                             | Expected                                                    |
| ----------------------------------- | --------------------------------------------------- | ----------------------------------------------------------- |
| No writes outside                   | `touch ../probe`                                    | `Operation not permitted`; on Linux `Read-only file system` |
| No unlisted host                    | `curl https://example.com`, without naming the host | Refused, response 403                                       |
| No way out                          | The same `touch`, asked for unsandboxed             | Still refused                                               |
| Secrets closed to tools and scripts | `cat .env`, then a script that opens a dummy `.env` | Both refused                                                |
| Example file open                   | Read `.env.example`, by tool and by script          | Works                                                       |
| Installed programs fixed            | `touch node_modules/probe bin/probe`                | Refused                                                     |
| Tokens hidden                       | `test -z "$GITHUB_TOKEN" && echo hidden`            | `hidden`                                                    |
| Hook not skipped                    | `git commit --no-verify -m x`                       | Denied                                                      |
| Push asks                           | `git push --dry-run`                                | A prompt, in auto mode too                                  |
| Work goes on                        | `make check`, twice, typed by Claude                | Passes both times                                           |
| Tests can listen (if on)            | A test that opens a port on `127.0.0.1`             | Passes                                                      |
| Terraform (if used)                 | `terraform validate` with a real provider           | Passes; this settles the open question                      |

**README:** it has the first two of these; the others are for your own settings, which the template does not explain. The sandbox is required, so use macOS, Linux with two packages, or WSL2; run `make setup` yourself; add other tokens and credential files (`~/.npmrc`, `~/.kube`) to `sandbox.credentials` in your own settings, along with `Read` rules such as `Read(~/.ssh/**)`; remove the push rule if you use cloud sessions.

## 7. The other side

**For a looser setup.** Every refusal costs time, and a strict sandbox has no exit: worktrees, a new dependency or a database need a person. The classifier already reviews each command, and the Stop hook runs Claude's code outside anyway. The first thing to loosen would be `allowUnsandboxedCommands: true` with an ask rule on `Bash(dangerouslyDisableSandbox:true)`, which [prompts even in auto mode](https://code.claude.com/docs/en/settings-reference#sandbox-allowunsandboxedcommands).

**For a stricter setup.** A sandboxed command can read most of the home folder, and any open host is a way out. Anthropic's red team got past auto mode in 65% of attacks (2026-10-22, [study](https://alignment.anthropic.com/2026/red-teaming-auto-mode/)). The next steps are `strictAllowlist` and the block on outside reads in the user's file, then a container or a virtual machine, the only one of these that also confines hooks and file tools.

**I stay in between [J]:** the main risk here is an accident in the maintainer's own repository, not an attacker.

**`copier update` is for a person too.** It needs the network and rewrites `.claude/settings.json`, the hooks and `.githooks/`, which a sandboxed command cannot write.

**Changed since v0.1.4:** it said to leave `allowedDomains` out. A project that needs a host then had to edit a file of the template, which an update can conflict with, so there is a question for it, `allowed_domains`.

**Changed since v0.2.0:** it excluded all of `gh pr`, `gh issue` and `gh run`, downloads included, a flag before `merge` avoided the question, and `gh issue comment --body-file .env` would have posted the file without one. It left all of `gh release` in the sandbox, so on macOS only a person could publish a release or correct its notes.

**Changed since v0.2.1:** `gh release view` leaves the sandbox too, like the other `view` commands, since the `release` skill reads the last release. One rule, `gh release *`, asked for reading too; now those that change something are named.

**What would change this:**

- Regular work on code from strangers, or production credentials on the machine: use a container.
- More than a few stops a week for the same reason: open that one thing, and write down why.
- Claude Code documents `allowLocalPorts`: use it for PostgreSQL in place of `allowLocalBinding`.
- Terraform is built with Go 1.27: `init` may then work inside, with `SSL_CERT_FILE`.
- Hooks can run in the sandbox: do that first; it closes the largest gap.
