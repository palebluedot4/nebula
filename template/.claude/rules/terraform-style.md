---
paths: ["**/*.tf", "**/*.tftest.hcl"]
---

# Terraform

This file belongs to the template: do not edit it. A rule listed under
Departures in `AGENTS.md` does not apply here. `terraform fmt` and `terraform validate` cover layout, references
and types.

## Authorities

Where they disagree, the higher one wins.

1. The language docs, `terraform fmt` and `terraform validate`.
2. HashiCorp's style guide, then its standard module structure.
3. Google Cloud's Terraform best practices.
4. AWS Prescriptive Guidance for Terraform.
5. The examples in HashiCorp's docs, then the surrounding file.

## Rules

- **TF-1** Blocks go in `terraform.tf`, `providers.tf`, `main.tf`, `variables.tf` and `outputs.tf`. Keep variables
  and outputs alphabetical. Split a long `main.tf` by purpose, such as `network.tf`, not by resource type.
- **TF-2** Names are `snake_case` singular nouns that do not repeat the resource type: `aws_instance.web`, not
  `aws_instance.web_instance`. Numbers carry their unit (`disk_size_gb`); booleans are positive (`enable_logs`).
- **TF-3** Every variable and output has a `type`, then a `description`.
- **TF-4** Add a variable only for a value that a deployment changes: each one is an interface to keep.
- **TF-5** Pin providers and registry modules to an exact version. After a provider change, run
  `terraform providers lock` for darwin_arm64, linux_amd64 and linux_arm64: `validate` fails on a platform it lacks.
- **TF-6** Use `for_each` for collections and `count` only for a condition: removing one item from a counted list
  renumbers the rest.
- **TF-7** Never write a secret in `.tf` or `.tfvars`. Use an `ephemeral` value or a write-only argument.
  `sensitive` only hides output: state still stores the value.
- **TF-8** Rename, adopt or release a resource with a `moved`, `import` or `removed` block, never a
  `terraform state` command: it is reviewed, and the plan shows it.
- **TF-9** Tests use `mock_provider`, or need no provider: by default a test creates real infrastructure.
- **TF-10** A resource that holds data sets `prevent_destroy` and its provider's deletion protection: a replacement
  deletes the data.
- **TF-11** Create a module only for a second caller. A module has no `provider` block.

## Comments and messages

- **TF-12** Comments start with `#`. An `error_message` is one or more full sentences, as Terraform's own are. A
  `description` starts with a capital and ends with a period; a noun phrase is enough.
- **TF-13** `description` tells the module's caller what to pass or expect. Notes for maintainers go in a comment.
- **TF-14** Every `depends_on` has a comment that says why Terraform cannot infer it.

## Changing infrastructure

- **TF-15** A change is ready when its plan shows only the intended diff. Name every replacement.
- **TF-16** Use a cloud's own command line or console only to look: the next apply undoes a change made there, or
  fights over it.

Once `infra/` has a `.tfvars` file, `make check` fails for you on "Failed to read variables file": your sandbox hides
it. That is not a fault in the change. The Stop hook runs the same check outside the sandbox. If the project has none,
ask the user to run it.
