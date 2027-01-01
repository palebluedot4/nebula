---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/terraform-style.md
watches: terraform
---

# Terraform style

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Which sources decide how HCL is written, in what order, and which rules can a
tool enforce?

**Answer.** Terraform is closer to Go than to React: it has an official formatter with no
options and an official style guide. So: the language and `terraform fmt`, then
HashiCorp's style guide, then its standard module structure, then Google, then AWS. The
tools the template already has enforce layout and correctness, but not names,
descriptions or file placement. Twelve rules stay in prose.

**Method.** Pages opened on 2027-01-01. "Ran" means Terraform 1.17.3 in a scratch folder.
**UNVERIFIED**: not confirmed.

## 1. The authorities

| Go counterpart | Source                                                                                                                                             | Last change seen                                                                                                              | Verdict                                                                                                                                                                                                                  |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec, `go vet` | [Language docs](https://developer.hashicorp.com/terraform/language), [`validate`](https://developer.hashicorp.com/terraform/cli/commands/validate) | 1.17.3, 2026-12-07                                                                                                            | Official. `validate` checks that code is "syntactically valid and internally consistent"                                                                                                                                 |
| `gofmt`        | [`terraform fmt`](https://developer.hashicorp.com/terraform/cli/commands/fmt)                                                                      | 1.17.3                                                                                                                        | Official: "intentionally opinionated and has no customization options"                                                                                                                                                   |
| Effective Go   | [HashiCorp's style guide](https://developer.hashicorp.com/terraform/language/style)                                                                | 2026-08-27                                                                                                                    | Official. On formatting: conventions "which we recommend users always follow". On the rest: "common patterns that we suggest you adopt"                                                                                  |
| Package layout | [Standard module structure](https://developer.hashicorp.com/terraform/language/modules/develop/structure)                                          | 2025-11-19                                                                                                                    | Official, for "reusable modules distributed in separate repositories"; "everything is optional except for the root module"                                                                                               |
| Google's guide | [Google Cloud's Terraform practices](https://docs.cloud.google.com/docs/terraform/best-practices/general-style-structure)                          | 2026-12-10                                                                                                                    | One company's. The most precise on names. Its [root-module page](https://docs.cloud.google.com/docs/terraform/best-practices/root-modules): "Explicit recommendations for root modules supersede the general guidelines" |
|                | [AWS Prescriptive Guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/terraform-aws-provider-best-practices/structure.html)         | [2026-10-29](https://docs.aws.amazon.com/prescriptive-guidance/latest/terraform-aws-provider-best-practices/doc-history.html) | One company's, for its provider. Repeats much of Google's naming advice; best on refactoring                                                                                                                             |
|                | [terraform-best-practices.com](https://www.terraform-best-practices.com/)                                                                          | [repository](https://github.com/antonbabenko/terraform-best-practices) 2026-03-20                                             | One author's book. Says some of it is "just another opinionated way of doing things"                                                                                                                                     |
| Linter preset  | [tflint's Terraform rules](https://github.com/terraform-linters/tflint-ruleset-terraform/blob/v0.17.0/docs/rules/README.md)                        | 0.17.0, 2026-11-04                                                                                                            | Implements the language docs; no "configurable rules for personal/team style"                                                                                                                                            |

The dates of HashiCorp's style guide and module structure are the `last_modified` fields in
their [source](https://github.com/hashicorp/web-unified-docs/tree/7d93737a04d0/content/terraform/v1.17.x/docs/language).
The style guide's file is identical for 1.16 and 1.17.

**The order, and where it comes from.** `fmt` applies a subset of the style guide, so the
two cannot conflict. HashiCorp says to follow "the documented style even for decisions
that terraform fmt does not yet apply automatically"
([fmt](https://developer.hashicorp.com/terraform/cli/commands/fmt)). Google defers to
HashiCorp: files "must conform to the standards of terraform fmt" and modules "must follow
the standard module structure". AWS also names `fmt` and HashiCorp's style. No source
ranks Google against AWS; Google first is this project's choice, because its page is
general and AWS's is about one provider.

## 2. Conflicts, and the side to take

| Topic                            | Who says what                                                                                                                                                | Take                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Version file                     | HashiCorp: `terraform.tf`. Google, AWS, and [terraform-aws-vpc](https://github.com/terraform-aws-modules/terraform-aws-vpc/tree/de96717ffa9e): `versions.tf` | `terraform.tf`: the higher source. The minority in practice                              |
| Provider version in a root       | HashiCorp's example: exact, `5.34.0`. Google: `~> 4.0.0`. AWS: `~> 6.0` plus the lock file                                                                   | Exact. The project pins every tool exactly, and a bump is then visible in the diff       |
| The only resource of its type    | HashiCorp: "a descriptive noun". Google: `main`. AWS: `main` or `this`. The book: `this`                                                                     | A descriptive noun. If none fits, `main`                                                 |
| Order inside `variable`          | HashiCorp: type, description, default, sensitive, validation. The book: description, type, default, validation                                               | HashiCorp's                                                                              |
| `type` on outputs                | HashiCorp, since its 1.15 docs: a `type` and a `description` for each output. Google, AWS: description only                                                  | Both. Ran: 1.17.3 accepts it                                                             |
| `.tfvars` in git                 | Google, AWS: commit those without secrets. HashiCorp: never those with "sensitive information". GitHub's ignore file: none                                   | Ignore all; commit a `terraform.tfvars.example`. Then nobody has to judge which is which |
| Environments                     | HashiCorp: a directory each. AWS: one root, a `.tfvars` file each                                                                                            | Directories, once there are two                                                          |
| `count` or `for_each`            | HashiCorp: "If the resources are almost identical, use count". Google: `count` for conditions, `for_each` for collections                                    | Google's: removing one item from a counted list renumbers the rest                       |
| Inputs and outputs in the README | Google, AWS: generate them with terraform-docs. HashiCorp: "The README doesn't need to document inputs or outputs"                                           | Leave them out until a module is published                                               |

## 3. What a tool enforces

| Rule                                                                     | Tool                                                             | Status                   |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------ |
| Indentation, aligned `=`, `"${x}"` to `x`                                | `fmt`                                                            | now (ran)                |
| References, argument names and types, required arguments                 | `validate`                                                       | now (ran for references) |
| A variable's allowed values                                              | its `validation` block, exercised by `terraform test`            | now (ran)                |
| Secrets in files                                                         | the shared secret scanner, if the template has one               | shared                   |
| `#` comments                                                             | tflint `terraform_comment_syntax`                                | later                    |
| Descriptions                                                             | `terraform_documented_variables`, `terraform_documented_outputs` | later                    |
| `snake_case`                                                             | `terraform_naming_convention`                                    | later                    |
| Variables and outputs in their files                                     | `terraform_standard_module_structure`                            | later                    |
| Typed variables, unused declarations, `required_version`, pinned modules | tflint's `recommended` preset                                    | later                    |

tflint would take over most of rule 3 and part of rules 1, 2, 5 and 7. It is not in version
one: it is a new tool, and it does not start in Claude Code's macOS sandbox
([terraform.md](terraform.md), section 3). Ran: `validate` accepts a variable with no type or
description, a `//` comment and a resource named `myData-1`, and `fmt` changes none of
them. Until tflint arrives, only prose and review hold those.

## 4. The rules that stay in prose

| #   | Rule                                                                                                                                                              | Source                                                                                      | Reason                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1   | Blocks go in `terraform.tf`, `providers.tf`, `main.tf`, `variables.tf`, `outputs.tf`; the last two alphabetical. Split `main.tf` by purpose, not by resource type | HashiCorp; Google                                                                           | A reader knows where to look                  |
| 2   | Names are `snake_case` singular nouns that do not repeat the resource type; numbers carry their unit, booleans are positive                                       | HashiCorp; singular, units and booleans Google                                              | The address already states the type           |
| 3   | Every variable and output has a `type` and a `description`                                                                                                        | HashiCorp                                                                                   | The description is the module's documentation |
| 4   | A value becomes a variable only when a deployment changes it                                                                                                      | HashiCorp; Google                                                                           | Each variable is an interface to keep         |
| 5   | Providers and registry modules have exact versions; the lock file covers every platform                                                                           | HashiCorp; this project                                                                     | `validate` fails on a platform it lacks       |
| 6   | `for_each` for collections, `count` only for a condition                                                                                                          | Google                                                                                      | Removing an item must not renumber others     |
| 7   | Comments start with `#` and say why                                                                                                                               | HashiCorp; this project                                                                     | The code already says what                    |
| 8   | A secret never appears in `.tf` or `.tfvars`. Use an `ephemeral` value or a write-only argument; `sensitive` only hides output                                    | [HashiCorp](https://developer.hashicorp.com/terraform/language/manage-sensitive-data)       | State keeps `sensitive` values in plain text  |
| 9   | Rename, adopt or release a resource with a `moved`, `import` or `removed` block, never a state command                                                            | AWS                                                                                         | It is reviewed, and the plan shows it         |
| 10  | A test uses `mock_provider`, or needs no provider                                                                                                                 | [HashiCorp](https://developer.hashicorp.com/terraform/language/tests/mocking); this project | A test applies by default                     |
| 11  | A resource that holds data sets `prevent_destroy` and the provider's deletion protection                                                                          | Google                                                                                      | A replacement deletes the data                |
| 12  | A module waits for a second caller, and has no `provider` block                                                                                                   | AWS; this project                                                                           | Each module is an interface to keep           |

AWS on rule 9: "The blocks are reviewed in a pull request like any other change, and
terraform plan shows their effect before anything happens."

Messages, read later on the same day: Terraform's own source asks that an `error_message` be "one or more full
sentences" ([checks.go](https://github.com/hashicorp/terraform/blob/v1.17.3/internal/configs/checks.go)), and nearly every
`description` on its
[page about variables](https://developer.hashicorp.com/terraform/language/block/variable) starts with a capital and ends
with a period, often as a noun phrase. The rules file has this as its last rule, and leaves rule 7 to the shared rules
on comments.

## 5. For AGENTS.md

This text and the next use lists, not tables, and carry no date or link to this survey:
they are edited often.

```markdown
## Terraform

The root module is `infra/`. `make check` formats, validates and tests it without network
or credentials.

- Never apply, destroy, import or change state unless the user asks for that exact action.
- A change is ready when its plan shows only the intended diff. Name every replacement.
- Tests use `mock_provider`: an unmocked test creates real infrastructure.
- Never open state, plan or `.tfvars` files. They can hold secrets.

The style authorities, in order, and the rules no tool checks are in
`.claude/rules/terraform-style.md`.
```

## 6. For `.claude/rules/terraform-style.md`

A rule with `paths` applies only "when Claude is working with files matching the specified
patterns" ([memory](https://code.claude.com/docs/en/memory.md)).

```markdown
---
paths:
  - "**/*.tf"
  - "**/*.tftest.hcl"
---

# Terraform style

A rule listed under Departures in `AGENTS.md` does not apply here.

## Authorities

Where they disagree, the higher one wins.

1. The language docs, `terraform fmt` and `terraform validate`.
2. HashiCorp's style guide, then its standard module structure.
3. Google Cloud's Terraform best practices.
4. AWS Prescriptive Guidance for Terraform.

## Rules no tool checks

- **TF-1** Blocks go in `terraform.tf`, `providers.tf`, `main.tf`, `variables.tf` and `outputs.tf`.
  Keep variables and outputs alphabetical. Split a long `main.tf` by purpose, such as
  `network.tf`.
- **TF-2** Names are `snake_case` singular nouns that do not repeat the resource type:
  `aws_instance.web`, not `aws_instance.web_instance`. Numbers carry their unit
  (`disk_size_gb`); booleans are positive (`enable_logs`).
- **TF-3** Every variable and output has a `type`, then a `description`.
- **TF-4** Add a variable only for a value that a deployment changes.
- **TF-5** Pin providers and registry modules to an exact version. After a provider change, run
  `terraform providers lock` for darwin_arm64, linux_amd64 and linux_arm64.
- **TF-6** Use `for_each` for collections and `count` only for a condition.
- **TF-7** Comments start with `#` and say why, not what.
- **TF-8** Never write a secret in `.tf` or `.tfvars`. Use an `ephemeral` value or a write-only
  argument. `sensitive` only hides output: state still stores the value.
- **TF-9** Rename, adopt or release a resource with a `moved`, `import` or `removed` block, never a
  `terraform state` command.
- **TF-10** Tests use `mock_provider`, or need no provider.
- **TF-11** A resource that holds data sets `prevent_destroy` and its provider's deletion protection.
- **TF-12** Create a module only for a second caller. A module has no `provider` block.
```

## 7. What would change this

- **tflint adopted:** delete the bullets it enforces.
- **A published module:** the root moves to the repository root, versions become ranges, and
  terraform-docs earns its place.
- **A single cloud:** that vendor's guide moves above the other for its provider.
