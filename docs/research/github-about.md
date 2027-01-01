---
checked: 2027-01-01
decides:
  - README.md
  - copier.yml
  - template/README.md.jinja
---

# The GitHub "About" box: description, topics, website and social preview

Read on 2027-01-01, without signing in. Counts are from that day and move daily.
"Judgment" marks my own conclusion. UNVERIFIED marks a claim I could not confirm at a primary source.

## Answer in brief

- **Description:** one line under 120 characters that says what the thing is and does. No project name, no metaphor, no emoji, no final period. The same text goes in the first line of the README and in the package manifest.
- **Topics:** 4 to 8. Language, kind of project, main tool or platform, subject. Use the spelling that GitHub curates; leave out the project's own name.
- **Website:** only a real documentation site or registry page. Otherwise empty.
- **Social preview:** upload nothing. The generated card already shows the description.
- **In the template:** one Copier question for the description, and one printed `gh repo edit` command that the maintainer runs. No new tool and no `make` target.

The description matters more here than usual, because an astronomical name says nothing. GitHub's search looks at "only the repository name, description, and topics" unless the searcher adds `in:readme` ([docs](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories)). A word that is in the README only is not found by a default search.

## 1. What GitHub documents, and what its pages do

**Description length.**

- The REST reference calls the field "A short description of the repository" and gives no limit ([docs](https://docs.github.com/en/rest/repos/repos)).
- 350 characters is widely repeated, for example in the code of [an R package](https://rdrr.io/github/r-hub/cranatgh/src/R/description.R). UNVERIFIED in GitHub's documentation. It fits what I saw: in 300 repositories with over 3,000 stars, the longest description was 345 characters, apart from one of 5,835 that must be older than any limit (judgment).

**Where it is cut off** (measured on public pages; none of this is documented):

| Place                               | What happens                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Repository search results           | Cut at 138 characters, with "…" (4 long descriptions). One of 135 characters was shown whole                              |
| Link previews (`og:description`)    | Cut at 200 characters in total, and that includes the added " - owner/name"                                               |
| Generated social card               | Four lines of text. A 156-character description lost its last characters                                                  |
| Topic pages and pinned repositories | The full text was in the HTML (156 and 135 characters). Whether the styling hides part of it on small screens: UNVERIFIED |

So under 120 characters is safe in every place tested, and it is also the limit in the [Standard Readme spec](https://github.com/RichardLitt/standard-readme/blob/main/spec.md).

**Topics** ([docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics)):

- "Use lowercase letters, numbers, and hyphens", "Use 50 characters or less", "Add no more than 20 topics".
- Helpful topics include "the repository's intended purpose, subject area, community, or language".
- Topic names are always public, even on a private repository.
- GitHub "analyzes public repository content and generates suggested topics" that an admin can accept or decline. Private repositories get no suggestions.
- `topic:NAME` finds every repository with that topic; `topics:n` filters by how many a repository has ([docs](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories)).
- Some topics are curated: they have a description and a list of aliases in [github/explore](https://github.com/github/explore). Curated and featured are separate filters in topic search ([docs](https://docs.github.com/en/search-github/searching-on-github/searching-topics)).

**Social preview** ([docs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview)). Without an image, links show "basic information about the repository and the owner's avatar". An uploaded image must be PNG, JPG or GIF under 1 MB; 1280 by 640 pixels is best.

**"Releases", "Packages" and "Deployments" checkboxes.** They are in the same dialog as the description. I found no GitHub documentation for them, so their exact behavior is UNVERIFIED. Public pages do differ: one repository without topics shows a "Packages" heading and another does not. The REST page and the `gh repo edit` flags contain neither these checkboxes nor the social preview, so both are set in the browser.

## 2. What 79 well-kept repositories do

Source: the public search API (`repo:owner/name`), fields `description`, `topics` and `homepage`. The list is at the end. The sample is my choice and leans towards popular projects, so it shows habits of successful projects, not the cause of their success.

| Measure                                 | Result                                                                  |
| --------------------------------------- | ----------------------------------------------------------------------- |
| Length                                  | median 50 characters; 46 of 79 have 60 or fewer; 75 of 79 are under 120 |
| Fragment, not a sentence with a subject | 71 of 79 ("A command-line benchmarking tool")                           |
| Starts with "A", "An" or "The"          | 29 of 79                                                                |
| Capital first letter                    | 75 of 79; the other 4 start with a tool name or a plain lowercase word  |
| Final period                            | 26 of 79                                                                |
| Project name used as the subject        | 8 of 79 ("Prettier is an opinionated code formatter.")                  |
| Emoji                                   | 13 of 79                                                                |
| Topics                                  | median 6; none in 10, 1-3 in 12, 4-8 in 30, 9 or more in 27             |
| Own name among the topics               | 20 of the 69 that have topics                                           |
| Website set                             | 53 of 79, mostly a project or docs site                                 |

The commonest topics are `python` (20), `cli` (16), `hacktoberfest` (13), `go` (12) and `golang` (10).

**Pattern (worth copying, judgment):**

- A short fragment that starts with the kind of thing or with a verb: "Generate type-safe code from SQL", "Package for comparing Go values in tests".
- The language or platform is named when it limits who can use the project: "Copier template for Python projects managed by uv."
- Terraform modules name the cloud and the resource: "Terraform module to create AWS VPC resources".
- A comparison helps when the reader knows the other tool: "A stricter gofmt".

**Habit (no reason to copy, judgment):** the final period (two thirds leave it out), emoji, the project's own name as a topic, `hacktoberfest` outside a project that takes part, and long lists of synonyms.

Weak examples: "ORM" and "Release engineering, simplified". They work only because the names are famous. An unknown project cannot afford that.

## 3. How to choose topics

Ask one question for each topic: would somebody who browses this topic be glad to find this repository? (judgment)

Take 1-2 for the language, 1-2 for the kind of project (`cli`, `api-client`, `terraform-module`), 0-2 for the main tool or platform (`aws`, `sqlite`) and 1-3 for the subject (`markdown`, `csv`).

**Spelling.** "Curated" means that github/explore has a file for the topic. Sizes come from the search API (`topic:NAME`).

- **Go: use both.** `go` is curated and lists `golang` as an alias ([file](https://github.com/github/explore/blob/main/topics/go/index.md)), but `golang` is larger (165,783 against 113,691) and has its own page. The alias does not merge the results. In the sample, 7 repositories use both. In a repository with many languages, `go` alone is enough.
- **`postgresql`** (179,915, curated), not `postgres` (20,842, an alias in the [curated file](https://github.com/github/explore/blob/main/topics/postgresql/index.md)).
- **`terraform`** (51,299, curated), plus `terraform-module` for a module (7,852), not `terraform-modules` (1,918). Both are aliases in the [curated file](https://github.com/github/explore/blob/main/topics/terraform/index.md), but they still have separate results.
- **`cli`** (203,311, curated), not `command-line` (15,094) or `command-line-tool` (10,868).
- **`python`** (1,234,827) and **`typescript`** (624,305), both curated. Not `python3`.
- **`copier-template`** (396) for a Copier template, plus `copier` (270). `copier-python` (28) is too small to help. None of the three is curated. A small, exact topic is the most useful kind here: a reader can go through all of it.
- **`project-template`** (1,978) and `scaffolding` (2,602) are exact. `template` (42,564) and `boilerplate` (16,675) mix in websites and documents.
- **`claude-code`** (173,262, [curated](https://github.com/github/explore/blob/main/topics/claude-code/index.md)) is correct when the repository ships Claude Code configuration. It is too large for anyone to find a small project by browsing.
- **`agents-md`**: 4,577 repositories in search, but its [topic page](https://github.com/topics/agents-md) returned 404 three times. Leave it out for now.

**Leave out:** the project's own name, the astronomical theme, tools that only the maintainer sees (linters, CI, package manager), `hacktoberfest`, "awesome", quality claims such as "modern" or "fast", and how the code was written (`ai-agents`: 618,626) unless that is the subject.

## 4. One text in several places

- **README, first line.** Standard Readme: under 120 characters, "Must match the description in the packager manager's `description` field" and "Must match GitHub's description" ([spec](https://github.com/RichardLitt/standard-readme/blob/main/spec.md)).
- **`package.json`.** `description` and `keywords` help "people discover your package, as it's listed in npm search" ([docs](https://docs.npmjs.com/cli/v11/configuring-npm/package-json)).
- **`pyproject.toml`.** "a one-line description of your project", the headline on PyPI ([guide](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/)).
- **Terraform Registry.** It reads the GitHub description: "This should be a simple one sentence description of the module" ([docs](https://developer.hashicorp.com/terraform/registry/modules/publish)).
- **Go package comment.** Complete sentences. A package starts with "Package …", a command with its own name ([docs](https://go.dev/doc/comment)).

**Practice is looser.** Of 26 sampled npm and PyPI packages, 11 have the same text as on GitHub (ignoring capitals, emoji and the final period). Texts drift unless something keeps them together.

**Decision (judgment):** one text, and the first line of the README is the source after creation. The manifest and GitHub hold exact copies. Go is the exception: same content, its own grammar. For a description "Command-line checker for broken links in a folder of Markdown files", the comment is "Umbra checks a folder of Markdown files for broken links."

A plain change of description is then: edit the README line, edit the manifest, run `gh repo edit --description '…'`. That is rare enough to need no check in CI. A script could compare README and manifest, but GitHub's copy needs a network call.

## 5. Where the guidance lives in the template

1. **A Copier question `description`**, with the rule as its help text and a validator for the length. It fills the README line and the manifest.
2. **`_message_after_copy`** prints the finished command. Copier shows it after a successful copy, and it can use the answers ([docs](https://github.com/copier-org/copier/blob/master/docs/configuring.md)).
3. **No `topics` question.** The printed command asks the owner to add them. Topics are used nowhere else, so an answer would only be one more thing to keep.
4. **Not in the README:** a visitor has no use for it. **Not in `make`:** the text would need a further copy in the Makefile, with its own quoting rules.

The maintainer runs the command: the settings in [sandbox.md](sandbox.md) leave `gh repo` out on purpose, since it changes what the public sees.

```yaml
description:
  type: str
  help: What it does, in plain words, under 120 characters. No project name, no final period.
  validator: >-
    {% if not description.strip() or description | length >= 120 or "\n" in description %}Write one line of 1 to 119 characters.{% endif %}

_message_after_copy: |
  Public repository? After the first push, add 1 to 3 subject topics and run this yourself:

    gh repo edit --description {{ description | quote }} --add-topic go,golang
```

Tested with Copier 9.19.3 in a scratch template: `quote` handled an apostrophe, `&`, `$` and double quotes correctly, and a text of 120 characters was refused. The `gh` command itself was not run. In `package.json`, `tojson` writes an apostrophe as `\u0027`: valid, but ugly.

Two limits:

- `copier update --data description="…"` changed the README and the manifest in the test. It will not do so where the README is listed in `skip_if_exists`, as planned in [writing-readmes.md](writing-readmes.md). The answer is then only a starting value.
- `--add-topic` adds and never replaces; use `--remove-topic` to remove one ([source](https://github.com/cli/cli/blob/trunk/pkg/cmd/repo/edit/edit.go)). `gh repo create` has `--description` and `--homepage` but no topic flag ([source](https://github.com/cli/cli/blob/trunk/pkg/cmd/repo/create/create.go)).

## 6. Ready to use

### nebula

1. **Recommended:** `Copier template for starting and updating small Go, TypeScript, Python, Terraform and SQL projects` (98 characters). It says what it is, both things it does, and for which languages.
2. `Personal Copier template for Go, TypeScript, Python, Terraform and SQL projects built with coding agents` (104). Better if agents are the main point; it no longer mentions updates.
3. `Copier template for small projects in five languages, with checks, CI and agent instructions included` (101). It never needs a new language list, but nobody who searches for "terraform" or "python" matches the description.

Topics (4): `copier`, `copier-template`, `project-template`, `scaffolding`. The five languages are left out: their topics hold up to 1.2 million repositories, so nobody finds a template by browsing them, and the description already names each language for search. Add `claude-code` once the template ships that configuration, if at all.

Website: empty. Social preview: none. Untick "Packages" and "Deployments"; keep "Releases" if versions are published as GitHub releases.

```sh
gh repo edit \
  --description 'Copier template for starting and updating small Go, TypeScript, Python, Terraform and SQL projects' \
  --add-topic copier,copier-template,project-template,scaffolding
```

### Rule for generated projects

> **About box.** Description: what it is and does, under 120 characters, no project name, no metaphor, no final period; identical to the first line of the README and to the manifest. Topics: 4 to 8, for language, kind, platform and subject; never the project's name. Website: only a documentation site or registry page. Untick what the project does not publish.

### One example per language (invented names)

- **Go, `umbra`:** "Command-line checker for broken links in a folder of Markdown files". Topics: `go`, `golang`, `cli`, `markdown`, `link-checker`.
- **TypeScript, `regolith`:** "TypeScript client for paginated JSON APIs, with retries and no dependencies". Topics: `typescript`, `api-client`, `pagination`. Three are enough when there is no fourth true one.
- **Python, `syzygy`:** "Command-line tool that merges bank statement CSV files into one SQLite database". Topics: `python`, `cli`, `csv`, `sqlite`.
- **Terraform, `terraform-aws-private-bucket`:** "Terraform module for a private S3 bucket with encryption, versioning and lifecycle rules". Topics: `terraform`, `terraform-module`, `aws`, `s3`. The public registry requires the name `terraform-<PROVIDER>-<NAME>` ([docs](https://developer.hashicorp.com/terraform/registry/modules/publish)), so an astronomical name is possible only for a module that is not published there.
- **SQL, `analemma`:** "PostgreSQL schema and migrations for tracking household energy use". Topics: `postgresql`, `sql`, `database-schema`, `migrations`.

## 7. What would change this

- GitHub documents a length limit, searches the README by default, or merges alias topics: revisit sections 1 and 3.
- A sixth language, or one dropped: the nebula description and topics change with it.
- A project gets a documentation site or registry page, or is shared often: set the website, or make a preview image.
- Descriptions are found to have drifted in more than one project: add a README and manifest comparison to the project's checks.

## Sample

**Go:** junegunn/fzf, jesseduffield/lazygit, cli/cli, spf13/cobra, charmbracelet/glow, FiloSottile/age, golangci/golangci-lint, go-task/task, mikefarah/yq, goreleaser/goreleaser, google/go-cmp. **TypeScript and JavaScript:** prettier/prettier, colinhacks/zod, drizzle-team/drizzle-orm, honojs/hono, biomejs/biome, vitest-dev/vitest, sindresorhus/type-fest, sindresorhus/ky, unjs/ofetch. **Python:** astral-sh/uv, Textualize/rich, astral-sh/ruff, pallets/click, encode/httpx, pre-commit/pre-commit, pytest-dev/pytest, simonw/datasette, hynek/structlog, simonw/sqlite-utils. **Terraform:** aquasecurity/trivy, infracost/infracost, gruntwork-io/terragrunt, terraform-linters/tflint, terraform-docs/terraform-docs, antonbabenko/pre-commit-terraform, terraform-aws-modules/terraform-aws-vpc, terraform-aws-modules/terraform-aws-lambda, cloudposse/terraform-null-label, Azure/terraform-azurerm-avm-res-network-virtualnetwork. **Templates:** cookiecutter/cookiecutter, cookiecutter/cookiecutter-django, audreyfeldroy/cookiecutter-pypackage, copier-org/copier, osprey-oss/cookiecutter-uv, scientific-python/cookie, superlinear-ai/substrate, NLeSC/python-template, pawamoy/copier-uv, OCA/oca-addons-repo-template, DiamondLightSource/python-copier-template. **SQL:** golang-migrate/migrate, sqlc-dev/sqlc, pressly/goose, sqlfluff/sqlfluff, amacneil/dbmate, sqitchers/sqitch, theory/pgtap. **Small tools:** sharkdp/bat, sharkdp/hyperfine, ajeetdsouza/zoxide, casey/just, rakyll/hey, rakyll/gotest, antonmedv/fx, tomnomnom/gron, bootandy/dust, mvdan/gofumpt, simonw/shot-scraper, simonw/ttok, simonw/llm, simonw/files-to-prompt, FiloSottile/mkcert, charmbracelet/gum, astral-sh/ty, muesli/duf, sindresorhus/np, cweill/gotests, mitsuhiko/minijinja.
