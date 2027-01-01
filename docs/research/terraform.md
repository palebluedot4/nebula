---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/infra
  - template/Makefile.jinja
  - template/.claude/settings.json.jinja
watches: terraform
---

# Terraform in a generated project

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** What should the template generate for a small Terraform project, alone or
beside Go, TypeScript or Python, when an agent writes most of it and one person
maintains it?

**Answer.** Terraform, without asking about OpenTofu. One root module in `infra/`, whose
example uses the built-in `terraform_data` resource, so it needs no provider, account,
lock file or network. `make check` runs `fmt -check`, `validate` and `test` on it in
0.3 s. The first real provider changes that: on macOS, Claude Code's sandbox stops every
provider plugin from starting, so section 4 lists the steps for that day. Style is in
[terraform-style.md](terraform-style.md).

**Method.** Documentation and release feeds read on 2027-01-01. "Ran" means Terraform
1.17.3 on darwin-arm64, in a scratch folder, with no credentials and no cloud provider.
The provider used was `hashicorp/random` 3.9.1. **UNVERIFIED**: not confirmed.

## 1. Terraform or OpenTofu

|                             | Terraform                                                                                                               | OpenTofu                                                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Latest                      | [1.17.3](https://github.com/hashicorp/terraform/releases), 2026-12-07                                                   | [1.13.14](https://github.com/opentofu/opentofu/releases), 2026-12-28; 1.12 is patched in parallel                                                               |
| License                     | [BUSL 1.1](https://github.com/hashicorp/terraform/blob/v1.17.3/LICENSE); licensor IBM; becomes MPL 2.0 after four years | [MPL 2.0](https://github.com/opentofu/opentofu/blob/v1.13.14/LICENSE)                                                                                           |
| Homebrew installs, 365 days | 296,160 (`hashicorp/tap/terraform`)                                                                                     | 119,981 ([both](https://formulae.brew.sh/api/analytics/install/365d.json))                                                                                      |
| Dependabot                  | `>= 0.13, <= 1.15.x`                                                                                                    | no version limit listed ([table](https://docs.github.com/en/code-security/dependabot/ecosystems-supported-by-dependabot/supported-ecosystems-and-repositories)) |

- **License.** Production use is allowed "provided Your use does not include offering the
  Licensed Work to third parties on a hosted or embedded basis in order to compete with
  IBM Corp.'s paid version(s)" (LICENSE above). Managing one's own infrastructure is not
  that. The template downloads Terraform; it does not redistribute it.
- **Compatibility.** OpenTofu "aims to maintain compatibility with Terraform
  configurations" ([migration](https://opentofu.org/docs/intro/migration/)), but its
  FAQ promises existing state only "up to those created with Terraform versions 1.5.x"
  ([FAQ](https://opentofu.org/faq/)). Its lock file names another registry,
  `registry.opentofu.org` ([lock file](https://opentofu.org/docs/language/files/dependency-lock/)).
  So a switch is a reviewed migration, not a renamed binary.
- **Do not ask.** A question doubles what the template must test. Keep the binary in one Makefile variable, so a later `iac_tool`
  answer stays possible. **Trigger:** a project that sells hosted Terraform, a license
  change, or a feature only OpenTofu has, such as
  [state encryption](https://opentofu.org/docs/language/state/encryption/).

## 2. Layout

```text
infra/
  README.md              what it manages, and the steps of section 4
  terraform.tf           required_version, later required_providers
  main.tf                one terraform_data resource
  variables.tf           one variable with a validation block
  outputs.tf             one output
  tests/greeting.tftest.hcl
```

- **Always `infra/`**, also when Terraform is alone. One path keeps the Makefile, hooks
  and rules identical in every project, and a language added later moves nothing. The
  standard structure wants the root module at the repository root only for "reusable
  modules distributed in separate repositories"
  ([structure](https://developer.hashicorp.com/terraform/language/modules/develop/structure)).
- **One root module.** `modules/<name>/` waits for a second caller. For environments
  without HCP Terraform, HashiCorp recommends "a directory for each environment so that
  each one has a separate state file"
  ([style guide](https://developer.hashicorp.com/terraform/language/style)): also later.
- **The example is honest.** `terraform_data` "implements the standard resource lifecycle,
  but does not directly take any other actions" and works "without requiring or
  configuring a provider"
  ([docs](https://developer.hashicorp.com/terraform/language/resources/terraform-data)).
  Ran: `validate` and `test` pass with no `init`, and no `.terraform` or lock file appears.

## 3. The gate

| Check                                     | Needs                                                 | Offline                                                                                            | In Claude's macOS sandbox | Verdict                       |
| ----------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------- |
| `fmt -check -recursive`                   | nothing                                               | yes (ran)                                                                                          | yes (ran)                 | `make check`                  |
| `validate`, no provider                   | nothing; `init` once if there are local modules (ran) | yes (ran)                                                                                          | yes (ran)                 | `make check`                  |
| `test`, no provider                       | same                                                  | yes (ran)                                                                                          | yes (ran)                 | `make check`                  |
| `validate`, real provider                 | provider installed by `init`                          | yes, 0.2 s (ran)                                                                                   | **no** (ran)              | `make check`, after section 4 |
| `test` with `mock_provider`               | same                                                  | yes, 0.1 s (ran)                                                                                   | **no** (ran)              | same                          |
| tflint 0.66.0                             | nothing for its bundled rules                         | by [its docs](https://github.com/terraform-linters/tflint/blob/v0.66.0/docs/user-guide/plugins.md) | **no** (ran)              | later                         |
| Trivy 0.77.0 `config --skip-check-update` | 169 MB binary                                         | yes, 0.3 s (ran)                                                                                   | yes (ran)                 | later                         |
| Checkov 3.4.20                            | a Python tree                                         | not tested                                                                                         | not tested                | no: a second scanner          |

`fmt` alone is not enough: it passed a misspelled variable that `validate` caught (ran).

**The Stop hook is not sandboxed.** Command hooks "run outside the sandbox, with the same
access you have" ([sandboxing](https://code.claude.com/docs/en/sandboxing.md)). Only a
`make check` that the agent types itself is sandboxed. The gate must pass in both places,
and the unsandboxed one can reach real credentials.

**`terraform test` can create real infrastructure.** "By default, tests within Terraform
create real infrastructure"
([tests](https://developer.hashicorp.com/terraform/language/tests)), and without a
provider block the test uses the provider's defaults, environment variables included.
One unmocked test plus a Stop hook would apply to a real account at every stop. So the
gate runs with an emptied environment, and TF-9 in `terraform-style.md` requires mocks. The template has
no `tf-check`: the same commands are in `format-check`, `lint` and `test`.

```make
TF_ENV = env -i PATH="$$PATH" HOME="$$home" TMPDIR="$${TMPDIR:-/tmp}" CHECKPOINT_DISABLE=1
tf-check: installed
	@set -euo pipefail; home=$$(mktemp -d "$${TMPDIR:-/tmp}/tf.XXXXXX"); trap 'rm -rf "$$home"' EXIT; \
	$(TERRAFORM) fmt -check -recursive infra; \
	$(TF_ENV) $(TERRAFORM) -chdir=infra validate -no-color; \
	$(TF_ENV) $(TERRAFORM) -chdir=infra test -no-color
```

Ran in the sandbox: 0.3 s, and it fails on a misspelled variable and on a broken test.
`TERRAFORM` is an absolute path. Plain `mktemp -d` failed in the sandbox, so it needs a
template. Without `CHECKPOINT_DISABLE`, Terraform tried to call HashiCorp.

### How `validate` gets providers without network

`validate` "requires an initialized working directory with any referenced plugins and
modules installed" ([validate](https://developer.hashicorp.com/terraform/cli/commands/validate)).

| Method                                                           | Result with no network                                                                                                                                                                                                          |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `init -backend=false` once in `make tools`, then only `validate` | Works: `.terraform/` is enough (ran). **Recommended**                                                                                                                                                                           |
| Plugin cache (`TF_PLUGIN_CACHE_DIR`)                             | **Fails** even with the locked version cached (ran). `init` will "still use the configured or implied installation methods to obtain metadata" ([CLI config](https://developer.hashicorp.com/terraform/cli/config/config-file)) |
| Filesystem mirror, or `init -plugin-dir=DIR`                     | Works, also with `-lockfile=readonly` (ran). Useful only with many roots                                                                                                                                                        |

So the gate never runs `init`. A lock file changed after `init` makes `validate` fail
loudly (ran); the answer is `make tools`.

### A `.tfvars` file fails the check in the sandbox

Ran with a `terraform.tfvars` that could not be read: `validate` and `test` both stop
with "Failed to read variables file", because Terraform loads the file by itself. The
permission rules hide such files from the agent, so the `make check` that it types
fails, and the Stop hook's does not. `AGENTS.md` says so in a Terraform project.

### What Terraform needs from the sandbox on macOS

For the starter: nothing. With a real provider, two things are in the way. How to set the
sandbox is decided in its own survey.

1. **`terraform init` fails on TLS**, even with the registry allowed: `tls: failed to
verify certificate: x509: OSStatus -26276` (ran). Anthropic documents it: "Bash
   sandboxing blocks access to the macOS service that verifies TLS certificates"
   ([troubleshooting](https://code.claude.com/docs/en/sandbox-troubleshooting.md)). Its
   fix is `excludedCommands`, which would also unsandbox `apply`. Instead a person runs
   `make tools`.
2. **Provider plugins cannot start**: `listen unix …: bind: operation not permitted`
   (ran). Terraform talks to a provider over a Unix socket, and by default "the macOS
   sandbox blocks every Unix socket"
   ([settings](https://code.claude.com/docs/en/settings-reference.md)). tflint fails the
   same way, because its bundled rules are also a plugin.

One allowed socket directory fixes the second for Terraform. With `PLUGIN_UNIX_SOCKET_DIR`
([go-plugin](https://github.com/hashicorp/go-plugin/blob/v1.7.0/server.go)) pointing at it,
`validate` and a mocked `test` passed under a Seatbelt profile that denied all network and
allowed sockets only there (ran). That profile copied the rules in Anthropic's
[sandbox runtime](https://github.com/anthropic-experimental/sandbox-runtime/blob/47408b1994099a3c42dbb849e95d225dbfabaf2b/src/sandbox/macos-sandbox-utils.ts);
the same through Claude's own `allowUnixSockets` setting is **UNVERIFIED**. tflint used
`TMPDIR` instead; whether it then works is **UNVERIFIED**, since that run was not
permitted. On Linux only `allowAllUnixSockets` helps (settings, above).

## 4. The day the first real provider arrives

This list goes into `infra/README.md`. Nothing in it is needed before.

1. Pin the provider to an exact version in `terraform.tf`.
2. Record hashes for every platform, then commit the lock file:
   `terraform -chdir=infra providers lock -platform=darwin_arm64 -platform=linux_amd64 -platform=linux_arm64`.
3. Have `make tools` run
   `terraform -chdir=infra init -backend=false -input=false -lockfile=readonly`.
4. Give the sandbox what Terraform needs: Unix sockets in one short, writable directory,
   with `PLUGIN_UNIX_SOCKET_DIR` set to it in `TF_ENV`. Prove it with `make check` typed by
   the agent. If it fails, move `validate` and `test` to a target that only CI and a person run.
5. Start every test file with a `mock_provider` block.
6. Add the PreToolUse hook of section 6 and Trivy.

## 5. Pinning

**Terraform 1.17.3**, from
[SHA256SUMS](https://releases.hashicorp.com/terraform/1.17.3/terraform_1.17.3_SHA256SUMS):

```text
1ec818694f4905a016f34daf131ea6e8a058d1c8fb031eca3b63a19d1f22d184  darwin_arm64
c020da3e2b9e6ab1484119034bfe4233aa2b1669fc10e2455edded020ccd0510  linux_amd64
f776c79bfd8ab9c2ddef36a2a2c27b8b44f9cd0ab56f7e6ce1e39e5884a985db  linux_arm64
```

- **In CI use the same download, not `hashicorp/setup-terraform`.** Its v4.0.1
  [source](https://github.com/hashicorp/setup-terraform/blob/v4.0.1/lib/setup-terraform.js)
  downloads and unzips with no checksum step, and it would be a second place for the
  version.
- **Lock-file hashes.** An entry with this platform's `zh:` hash but only another
  platform's `h1:` hash passed `init -lockfile=readonly`, and then `validate` rejected the
  package (ran). `providers lock` with each `-platform` prevents that: it saves "enough
  package checksums in the lock file to support at least the specified platforms"
  ([command](https://developer.hashicorp.com/terraform/cli/commands/providers/lock)).
- **Commit the lock file.** It "tracks only provider dependencies", so registry modules
  need an exact version
  ([lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock)).
- **Updates.** The template bumps Terraform and its digests, and `copier update` carries them.
  Dependabot's documented limit is Terraform 1.15.x (section 1), so its `terraform` entry
  waits for a provider and a trial; how it behaves with `required_version = ">= 1.17"` is
  **UNVERIFIED**. [Renovate](https://docs.renovatebot.com/modules/manager/terraform/) also
  updates the lock file, but it is a new tool here.

## 6. Agent safety

1. **No usable credentials.** The starter has nothing to destroy. Later, `apply` runs in
   CI with short-lived credentials. The sandbox hides `~/.aws`, `~/.config/gcloud`,
   `~/.azure` and Terraform's token file by default since Claude Code 2.1.341
   ([reference](https://code.claude.com/docs/en/sandbox-reference.md)), but hooks and
   unsandboxed retries still see them.
2. **Permission rules.** Ask rules prompt in every mode, `bypassPermissions` included, and
   deny rules always block
   ([modes](https://code.claude.com/docs/en/permission-modes.md)). Auto mode also blocks
   `terraform destroy` by default (same page).
3. **A PreToolUse hook**, later.

```json
{
  "permissions": {
    "ask": [
      "Bash(*terraform* apply*)",
      "Bash(*terraform* destroy*)",
      "Bash(*terraform* import*)",
      "Bash(*terraform* state *)",
      "Bash(*terraform* taint *)",
      "Bash(*terraform* untaint *)",
      "Bash(*terraform* force-unlock *)",
      "Bash(*terraform* workspace delete *)",
      "Bash(*terraform* init *-migrate-state*)",
      "Bash(*terraform* init *-force-copy*)",
      "Bash(*terraform* output*)",
      "Bash(*terraform* show*)",
      "Bash(*terraform* test*)"
    ],
    "deny": [
      "Bash(*terraform*-auto-approve*)",
      "Read(**/*.tfstate)",
      "Read(**/*.tfstate.*)",
      "Read(**/*tfplan*)",
      "Read(**/*.tfvars)",
      "Read(**/*.tfvars.json)"
    ]
  }
}
```

- **Why the wildcards.** A rule `Bash(terraform apply *)` misses `terraform -chdir=infra
apply` and a pinned binary's path, as `Bash(git push *)` misses `git -C . push`
  ([permissions](https://code.claude.com/docs/en/permissions.md)). A `*` "can go anywhere
  in the rule". The price is a needless prompt when a commit message mentions
  `terraform apply`. These patterns follow the documented matching; they were not run in
  Claude Code: **UNVERIFIED**.
- **Are rules enough?** For the starter, yes. They are not "a security boundary around the
  program" (same page): a script or a variable hides the command. **A hook is needed once a
  cloud CLI is in use**, because reads should pass and writes should ask, and "a matching
  ask rule prompts even when a more specific allow rule also matches". Give it
  `"onFailure": "block"`, since otherwise a crashed hook lets the call through
  ([hooks](https://code.claude.com/docs/en/hooks.md)).
- **`output`, `show` and `state` ask** because state can hold secrets: "Terraform stores
  your state in a plaintext file"
  ([sensitive data](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)).
- **Never commit:** state and its backups, `.terraform/`, saved plans, `.tfvars` with
  secrets ([style guide](https://developer.hashicorp.com/terraform/language/style)).
  GitHub's [Terraform.gitignore](https://github.com/github/gitignore/blob/main/Terraform.gitignore)
  leaves plan files only as a comment, `*tfplan*`, so add that: `-out=tfplan` is a common
  name, and a plan holds sensitive variables in clear text. Do not ignore the lock file.

## 7. CI

**Now, with no credentials:** the shared job, `make tools` and `make check` on Linux
([ci.md](ci.md)). After section 4 it is also the clean-machine proof that the lock file
covers Linux.

**At the first real deploy:** a remote backend; OIDC in place of stored keys, with the
role's trust policy limited to this repository, branch or environment
([AWS](https://docs.aws.amazon.com/prescriptive-guidance/latest/terraform-aws-provider-best-practices/security.html));
`plan` on pull requests with a read-only role, never for forks, since it runs their code;
`apply` of the saved plan behind a GitHub environment that a person approves.

**Pin actions by commit.** In March 2026 an attacker did "force-push 76 of 77 version tags
in aquasecurity/trivy-action to credential-stealing malware"
([advisory](https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23)).
When Trivy arrives, install its binary by digest rather than through the action.

## 8. What the template generates when `terraform` is chosen

| File                                                           | Kind           |
| -------------------------------------------------------------- | -------------- |
| Makefile: `fmt`, `format-check`, `lint`, `test` and `tools`    | kept in step   |
| Terraform's version and three digests, in the shared tool list | kept in step   |
| `.claude/settings.json`: the rules of section 6                | kept in step   |
| Format hook: `terraform fmt` on `.tf` and `.tftest.hcl`        | kept in step   |
| `.gitignore` block                                             | kept in step   |
| `.claude/rules/terraform-style.md`                             | kept in step   |
| `infra/*.tf`, `infra/tests/*.tftest.hcl`, `infra/README.md`    | generated once |
| AGENTS.md section                                              | generated once |

| Later                                                                     | Trigger                                                           |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Lock file, which turns on `init` in `make tools`, socket directory, mocks | first provider                                                    |
| Trivy `config --skip-check-update` in `make check`                        | first cloud resource.                                             |
| PreToolUse hook for cloud CLIs and Terraform                              | first use of a cloud CLI or a remote backend                      |
| tflint with chosen rules                                                  | the same style slip in two reviews, and its socket problem solved |
| Dependabot `terraform` entry                                              | first provider, after one successful trial                        |
| `modules/`, a directory per environment                                   | second caller; second environment                                 |
| OIDC, plan on pull requests, gated apply, drift check                     | first real deploy                                                 |
| terraform-docs                                                            | a module published for others                                     |

## 9. The case against this

- **The starter flatters the gate.** It passes because it has no provider, and nearly every
  real project needs one. Then `make check` breaks in the sandbox until section 4 is done
  by hand. The alternative is `fmt` alone in `check` and `validate` in a separate target: always green in the sandbox. I still prefer `validate` in
  `check`: `fmt` misses a misspelled variable, and the Stop hook runs outside the sandbox.
- **Text rules may give false comfort.** The real protection is that no credentials are in
  reach. If the laptop holds an administrator's cloud login, do step 6 of section 4 first.
