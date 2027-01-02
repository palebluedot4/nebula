---
checked: 2027-01-01
decides:
  - README.md
  - docs/harness.md
  - template/README.md.jinja
  - template/.claude/rules/readme.md
  - template/docs/harness.md.jinja
  - copier.yml
---

# READMEs for a public Copier template and for the small projects it generates

Read on 2027-01-01. Repository files were read at the commit in each link, and in section 7 on the default branch; web pages as served that day.
"Judgment" marks my own conclusion. "UNVERIFIED" marks a claim I could not confirm at a primary source.
"No explanation found" means a keyword search of that file at that commit, not proof that none exists anywhere.

## Answer in brief

- Sources agree on a small core: what it is, why it is useful, how to start, where help is, license. They disagree on order, length and whether anything is mandatory.
- Projects with metaphorical names rarely explain them in the README. The clear README examples (hyperfine, Zellij) use a short section just before the end. That suits these projects: explain the name in 1-3 sentences, late, and never let it replace the plain description at the top.
- Template READMEs document _generate_ well, _update_ sometimes, and _who owns which file_ almost never. An ownership table is a real gap to fill, not a convention to copy.
- README is for people; AGENTS.md is for what agents need in order to act. One recent study saw agents open the README in at most 12.5% of runs, so nothing an agent must obey may live only in the README.
- A badge earns its place when it updates itself and answers a question that the reader has before using the project. Here that is CI, where a project runs it, and for the template also the newest version, since that is what a project gets.
- An alert block is for the one thing that costs the reader something if they miss it: at the top, that the project is not fit for use; elsewhere, a command that does harm without a word. At most one or two in a file, and none when there is no such thing.
- A generated README starts from `git clone` and holds nothing about Claude Code but a link. Somebody who wants to run the project does not need it.

Corrected on 2027-01-01. This survey said "any badge except CI" is to be left out, and nothing about alert blocks or the clone step; section 7 has the evidence that changed this. It also let the template's README carry the needs of Claude Code, which took more room there than how to run the project. They are now in `docs/harness.md`, beside the controls that cause them.

## 1. Sections: required, recommended, order

| Source                        | Required                                                                                                                              | Recommended or optional                                                                                           | Order fixed? |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------ |
| [GitHub Docs][gh]             | nothing                                                                                                                               | "typically include": what it does, why useful, how to get started, where to get help, who maintains it            | no           |
| [Standard Readme spec][sr]    | title, short description, ToC (optional under 100 lines), Install and Usage (optional for documentation repos), Contributing, License | banner, badges, long description, Security, Background, extra sections, API, Maintainers, Thanks                  | yes          |
| [Make a README][mar]          | nothing                                                                                                                               | name, description, badges, visuals, installation, usage, support, roadmap, contributing, authors, license, status | no           |
| [Google READMEs][goog]        | "At a minimum … a link to your user- and/or team-facing documentation"                                                                | what it is for, points of contact, status, how to use it, links to docs ("should include or point to")            | no           |
| [Open Source Guides][osg]     | "every project should include" license, README, contributing guidelines, code of conduct                                              | four questions: what, why useful, how to start, where to get help                                                 | no           |
| [The Good Docs Project][tgdp] | nothing: "you can reorder and remove sections"                                                                                        | description, audience, dependencies, install/configure/run/troubleshoot, contributing, docs, help, terms          | no           |

[Diátaxis](https://diataxis.fr/) sorts documentation into tutorials, how-to guides, reference and explanation. Its home page and its "how to use" page say nothing about READMEs. Treating the README as an index that points to those four is judgment.

Details of the Standard Readme spec worth adopting ([spec][sr]):

- "Sections must appear in order given below. Optional sections may be omitted."
- Short description: "Must be less than 120 characters", "Must match the description in the packager manager's `description` field", "Must match GitHub's description (if on GitHub)".
- License: "Must be last section." Extra sections go "after Usage and before API".
- "Must not contain broken links."
- Scope caveat, its own words: it "is designed for open source libraries".

### Where they disagree

1. **Mandatory or not.** Standard Readme fixes titles and order. Make a README: "Not all of the suggestions here will make sense for every project" ([source][mar]).
2. **Length.** Make a README: "too long is better than too short" ([source][mar]). Good Docs: "Be succinct" ([source][tgdp]). Google calls a README "a short summary of the contents of a directory" ([source][goog]).
3. **Contributing.** Standard Readme requires it and makes you "State whether PRs are accepted" ([source][sr]). Open Source Guides treats it as one of the "other questions" but adds: "If you don't want to accept contributions, or your project is not yet ready for production, write this information down" ([source][osg]). Both are met by one sentence.
4. **Status.** Make a README puts it "at the top" when work has stopped ([source][mar]); Google lists it among the content; Standard Readme has no such section.
5. **Table of contents.** Standard Readme requires one from 100 lines. GitHub generates one from the headings ([source][gh]), and Good Docs notes that too.
6. **Name.** Make a README: "Choose a self-explaining name" ([source][mar]). Open Source Guides: ideally the name "gives some idea of what the project does", and "Consider clarity above all. Puns are fun, but remember that some jokes might not translate to other cultures" ([source][osg]). A metaphorical name goes against both, so the first sentence must carry the meaning.

### What the empirical studies add

- Prana et al. labeled 4,226 sections in 393 GitHub READMEs. Share of files with each kind of content: What 97.0%, How 88.5%, References 60.8%, Who (includes license) 52.9%, Contribution 27.8%, Why 25.7%, When (status) 21.4% ([paper](https://arxiv.org/html/1802.06997), Table 3). The paper says many READMEs "lack information regarding the purpose and status". It excluded READMEs under 2 KB, so it says little about very small ones.
- Liu, Noei and Lyons studied 14,901 Java repositories: more than half of the READMEs omit sections GitHub recommends, and repositories that contain them "receive more stars" ([preprint PDF](https://enoei.github.io/papers/liu2022readme.pdf); text extracted by script, spacing repaired). This is correlation only.
- Tan et al. analyzed over 3,000 GitHub projects and found that "most projects contain at least one outdated code element reference at some point in their history" ([abstract](https://arxiv.org/abs/2212.01479)). Fewer facts in a README means fewer facts to go stale (judgment).

### What a small personal project can leave out (judgment, from the sources above)

- **Keep:** title, one-sentence description, why it exists, quick start, status and contribution stance in one line, link to docs or AGENTS.md if any, the name, license.
- **Leave out:** ToC (under 100 lines), logo, roadmap, API section, maintainers list (the GitHub owner is visible), acknowledgements, code of conduct, FAQ, tool feature lists, and each badge that fails the test in section 7.
- **Install** folds into quick start unless the project is published as a package.

## 2. How projects explain metaphorical names

| Project                                         | Where the name is explained                                                                                                                                                                                                                                         | Length                                                                           | Evidence                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hyperfine                                       | README, own section "Origin of the name", line 482 of 497, before Citing and License                                                                                                                                                                                | 1 sentence                                                                       | [README](https://github.com/sharkdp/hyperfine/blob/c5161524980522320c7d3425e714cc0965a869a5/README.md)                                                                                                                                                                                                                  |
| Zellij                                          | README, own section "Origin of the Name", line 105 of 115, before License                                                                                                                                                                                           | 1 paragraph quoted from Wikipedia; does not say why it fits a terminal workspace | [README](https://github.com/zellij-org/zellij/blob/f9f665b2fd9246c91a6071ac755ba2aca4de28fe/README.md)                                                                                                                                                                                                                  |
| Dust                                            | README, first line under the title: "du + rust = dust. Like du but more intuitive."                                                                                                                                                                                 | 1 line                                                                           | [README](https://github.com/bootandy/dust/blob/4ffd80333c4e812e5b2b111faf7ab0f736d86a0b/README.md)                                                                                                                                                                                                                      |
| Kubernetes                                      | Not in the README. Docs overview, near the top: "The name Kubernetes originates from Greek, meaning helmsman or pilot."                                                                                                                                             | 1-2 sentences                                                                    | [README](https://github.com/kubernetes/kubernetes/blob/12d5950caa709ca1a6a2b2c504ab253cbd2e14ae/README.md), [overview](https://github.com/kubernetes/website/blob/7e299f07554187bc46c7d46b854190d8d90c74e8/content/en/docs/concepts/overview/_index.md)                                                                 |
| Kubernetes Pod                                  | Docs, in the definition: "A Pod (as in a pod of whales or pea pod) is a group of one or more containers"                                                                                                                                                            | a parenthesis                                                                    | [Pods](https://kubernetes.io/docs/concepts/workloads/pods/)                                                                                                                                                                                                                                                             |
| Istio                                           | Not in the README. FAQ "What does the word 'Istio' mean?": "It's the Greek word for 'sail'."                                                                                                                                                                        | 1 sentence, no link to purpose                                                   | [README](https://github.com/istio/istio/blob/a893604fcc87f1e77a03df7a0178992c8ce24be7/README.md), [FAQ source](https://github.com/istio/istio.io/blob/a8d2a76822e6f2c1c84ee452a486214972fa72e8/content/en/about/faq/general/what-does-istio-mean.md)                                                                    |
| Python                                          | FAQ "Why is it called Python?"                                                                                                                                                                                                                                      | 1 paragraph                                                                      | [FAQ source](https://github.com/python/cpython/blob/c92078fc78ab462296ea00fe724e14b0f4202d4a/Doc/faq/general.rst)                                                                                                                                                                                                       |
| Argo                                            | No explanation found in the Argoproj, Argo CD or Argo Workflows READMEs. A co-creator, in an interview: "we wanted to stick with the whole Kubernetes Greek theme. Argo was the name of a ship in Greek mythology"; the octopus mascot came from argonaut octopuses | interview only                                                                   | [argoproj](https://github.com/argoproj/argoproj/blob/dd23318d47a58e9c10491ca55cc85976d7440388/README.md), [podcast 172](https://kubernetespodcast.com/episode/172-argo/)                                                                                                                                                |
| Helm                                            | No explanation found in the README, or the glossary, which only covers capitalisation. A co-founder, in a talk: the prototype was "K8S Place", then two of them "sat down with a nautical dictionary"                                                               | talk only                                                                        | [README](https://github.com/helm/helm/blob/11ae875996fd1fdab41ff044d08c0e5d416692b0/README.md), [glossary](https://github.com/helm/helm-www/blob/c3db602c9e9800abf058ddbbb39367303219f8d4/docs/glossary/index.mdx), [talk](https://www.infoq.com/presentations/helm-4)                                                  |
| Kafka                                           | No explanation found in the README. A 2015 user-list post quotes Jay Kreps: "a system optimized for writing using a writer's name would make sense … So basically there is not much of a relationship."                                                             | mailing list; the Quora original was not opened                                  | [README](https://github.com/apache/kafka/blob/53afea8b2cd63cffb9bf8bff93969da1240b1025/README.md), [list post](https://www.mail-archive.com/users@kafka.apache.org/msg13628.html)                                                                                                                                       |
| Docker                                          | No explanation found in the Moby README. The company blog records only the vote that named the whale "Moby Dock" (411 votes). A forum reply says the logo won a 99designs contest                                                                                   | the whale is a logo; why "Docker": UNVERIFIED                                    | [Moby README](https://github.com/moby/moby/blob/21e3f5ed3f80b7a60086050a725a130227d4bffc/README.md), [blog](https://www.docker.com/?p=1260), [forum](https://forums.docker.com/t/where-does-the-idea-of-a-whale-on-the-logo-come-from/10874)                                                                            |
| Prometheus                                      | No explanation found in the README, FAQ, overview, or SoundCloud's launch post                                                                                                                                                                                      | nowhere found; UNVERIFIED                                                        | [README](https://github.com/prometheus/prometheus/blob/cd2d6af3ef6ac7f206541a03581df807ad6aff1f/README.md), [FAQ](https://github.com/prometheus/docs/blob/2397028e2a89442aa38efd02d61b3c7cdff32b96/docs/introduction/faq.md), [launch post](https://developers.soundcloud.com/blog/prometheus-monitoring-at-soundcloud) |
| Celery                                          | No explanation found in the README, introduction or FAQ                                                                                                                                                                                                             | nowhere found; UNVERIFIED                                                        | [README](https://github.com/celery/celery/blob/a81ddb86eb84ee395cc776ee18caa4b226ffcfc5/README.rst), [FAQ](https://github.com/celery/celery/blob/a81ddb86eb84ee395cc776ee18caa4b226ffcfc5/docs/faq.rst)                                                                                                                 |
| Envoy                                           | No explanation found in the README or the FAQ index page. A thesaurus story appears in secondary write-ups                                                                                                                                                          | UNVERIFIED                                                                       | [README](https://github.com/envoyproxy/envoy/blob/abdde6a550e034042c41ce44b6b6c23ef00e980b/README.md), [FAQ](https://www.envoyproxy.io/docs/envoy/latest/faq/overview)                                                                                                                                                  |
| Jaeger                                          | No explanation found in the README or FAQ. "German for hunter" is widely said                                                                                                                                                                                       | UNVERIFIED                                                                       | [README](https://github.com/jaegertracing/jaeger/blob/97b81eebf8bd78730efdafa5c490d7adef8704bc/README.md), [FAQ](https://www.jaegertracing.io/docs/latest/faq/)                                                                                                                                                         |
| Thanos, Falco, Nebula (Slack's overlay network) | No explanation found in the README                                                                                                                                                                                                                                  | n/a                                                                              | [Thanos](https://github.com/thanos-io/thanos/blob/2c2b49a5196d3e24c321acca47dd8d0826b8920c/README.md), [Falco](https://github.com/falcosecurity/falco/blob/7b0da58d853ca24d1a0284d18ec8e5941dc76710/README.md), [Nebula](https://github.com/slackhq/nebula/blob/928dc0c99a5627e447f8eac540ed6217a7c4da06/README.md)     |

What this shows:

- Large projects put the name in docs, an FAQ or an interview, if anywhere. "Every README explains the name" is the owner's choice, not an industry norm.
- Most of these READMEs open by stating the plain function; Kafka's opens with build requirements and Celery's with metadata and donations. Dust is the only one that puts the name on the first line, and there the etymology _is_ the description.
- Useful explanations have two halves: what the thing is, and how the software resembles it. hyperfine has both in one sentence: "chosen in reference to the hyperfine levels of caesium 133 which play a crucial role in the definition of our base unit of time". Istio and Zellij give only the first half.
- Slack's Nebula is an existing, well-known project. Open Source Guides says to "Check for open source projects with a similar name" ([source][osg]). A template repository called nebula is in a different field.

**Name rule (judgment):** 1-3 sentences under a fixed heading, just above License. Sentence 1 is the astronomical fact, sentence 2 is the mapping to what the software does. Link one source for the fact. If sentence 2 is hard to write, the name does not fit.

## 3. How template repositories lay out their README

| Template                                                                                                                                                | Lines | Generate                                              | Update                                                                                                                             | Ownership                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| [pawamoy/copier-uv][uv]                                                                                                                                 | 44    | yes, one command, two forms                           | not in README; [docs/update.md](https://github.com/pawamoy/copier-uv/blob/7579782b6f5bd98fc55459fb00c3ac080280b273/docs/update.md) | none                                                      |
| [superlinear-ai/substrate](https://github.com/superlinear-ai/substrate/blob/ad9b9f61cd4c895a71f98994ab5547b461772eeb/README.md)                         | 127   | "Create a new Python project"                         | "Update your Python project": `uvx copier update --exclude src/ --exclude tests/`                                                  | implied by the excludes                                   |
| [DiamondLightSource/python-copier-template][dls]                                                                                                        | 49    | yes, plus a link to a generated example repo          | listed as a purpose; steps in [docs][dlsupd]                                                                                       | none                                                      |
| [OCA/oca-addons-repo-template][oca]                                                                                                                     | 85    | "Quick answer to bootstrap a new repo"                | "Quick answer to update a repo", with commit steps                                                                                 | license only (below)                                      |
| [NLeSC/python-template](https://github.com/NLeSC/python-template/blob/f1836674700cc3415fec545565fa15a7be6f24c8/README.md)                               | 174   | three scenarios: new package, existing code, updating | full section, with `--skip-answered`                                                                                               | "Do not manually update answers in `.copier-answers.yml`" |
| [scientific-python/cookie](https://github.com/scientific-python/cookie/blob/11a8d7d043878c466c0039f2e1776c179490f2bc/README.md)                         | 442   | per tool: copier, cookiecutter, cruft                 | one sentence: the answers file "will allow you to perform updates in the future"                                                   | "Post generation" lists files to edit                     |
| [audreyfeldroy/cookiecutter-pypackage](https://github.com/audreyfeldroy/cookiecutter-pypackage/blob/74e369ce9b18975bde5c572b55a06f505cee877f/README.md) | 105   | "Quickstart" after "What you get"                     | none                                                                                                                               | none                                                      |
| [osprey-oss/cookiecutter-uv](https://github.com/osprey-oss/cookiecutter-uv/blob/0a28c18c95ebb38633166a91ff2ac485f7cb6583/README.md)                     | 57    | "Quickstart"                                          | none                                                                                                                               | none                                                      |

Common layout: one sentence saying it is a Copier/Cookiecutter template and for which stack; what you get; prerequisites; generate; update, if at all; contributing; license.

Patterns worth copying:

- **Say who it is for.** copier-uv: "This copier template is mainly for my own usage, but feel free to try it out, or fork it!" ([source][uv]). OCA: "this template is not meant to support being used as is for other organizations" ([source][oca]).
- **Separate the two licenses.** OCA lists "Template license" and "License of the rendered repositories" separately ([source][oca]). A public template needs this, because users ask what covers their generated code.
- **Link a generated example.** Diamond links one, "an up to date expansion of the template" ([source][dls]).
- **Document conflicts next to `update`.** Copier: "If the update results in conflicts, _you should review those manually_ before committing", and it recommends a hook that blocks conflict markers ([docs][cupd]). Diamond uses `git diff --check` to find them ([docs][dlsupd]), which misses some; see [copier.md](copier.md), section 1. None of the READMEs above covers update conflicts; NLeSC mentions conflicts only when applying the template to existing code.
- **State the answers-file rule.** Copier: "**Never** update `.copier-answers.yml` manually." ([docs][cupd]).

Ownership maps to real Copier behavior, so a README table can be exact. Files matched by `skip_if_exists` are skipped "only if they already exist" and "If they do not exist in a project during an `update` operation, they will be recreated" ([docs](https://github.com/copier-org/copier/blob/e02dec859aa5900543bdf97907980ecf452de21b/docs/configuring.md)). Other template files deleted in the project are "automatically excluded from updates" ([docs][cupd]).

## 4. README versus AGENTS.md

|                 | README                                                                                                              | AGENTS.md                                                                                                                                                                                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Audience        | "README.md files are for humans: quick starts, project descriptions, and contribution guidelines" ([agents.md][ag]) | "the extra, sometimes detailed context coding agents need: build steps, tests, and conventions that might clutter a README" ([agents.md][ag])                                                                                                                                                            |
| Popular content | see section 1                                                                                                       | project overview, build and test commands, code style, testing, security ([agents.md][ag]); commands, testing, project structure, code style, git workflow, boundaries ([GitHub blog](https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/)) |
| Required fields | none on GitHub                                                                                                      | "No. AGENTS.md is just standard Markdown." ([agents.md][ag])                                                                                                                                                                                                                                             |

The sources conflict on three points:

1. **Overview in AGENTS.md?** agents.md lists "Project overview" as a popular choice. Gloaguen et al. found that repository overviews, "although popular and recommended by model providers, are not helpful", and that human-written files should only include instructions "not already present in the README" ([paper][glo]).
2. **Do context files help at all?** Gloaguen et al.: they do "not generally improve task success rates, while increasing inference cost by over 20% on average" ([paper][glo]). Galster et al., on 10 repositories and 124 pull requests: AGENTS.md is associated with 28.64% lower median runtime and 16.58% fewer output tokens ([abstract](https://arxiv.org/abs/2601.20404)). They measured different things; neither settles it.
3. **Can AGENTS.md rely on the README?** Gloaguen's advice assumes agents find README content. In a December 2026 preprint, "Agents opened the README in at most 12.5% of runs", though its author calls that condition "effectively untested" ([paper](https://arxiv.org/html/2612.33355)). It used one harness, 24 Python bug-fix tasks and Claude models only.

Stale AGENTS.md is costly: in 40 synthetic projects, "90.1% of the agents' choices followed the stale file" over the existing code ([abstract](https://arxiv.org/abs/2610.30571)). Google's rule applies: "Duplication is Evil … Link to it instead" ([source](https://google.github.io/styleguide/docguide/best_practices.html)).

**Split (judgment):**

- README only: what, why, name, status, license, first-run commands for a person.
- AGENTS.md only: the check command, conventions, boundaries, non-obvious layout, how to handle a template update.
- Neither owns command _definitions_: these live in the Makefile (or equivalent), and both files name targets.
- One command name (for example `make check`) may appear in both. That is a pointer, not duplicated content, and it is checkable.
- README links to AGENTS.md in one line. AGENTS.md should not import the README: Claude Code allows `@README.md`, but imported files "load together with the CLAUDE.md that imports them" and do not reduce context cost ([docs](https://code.claude.com/docs/en/memory.md)).

## 5. What can be checked mechanically

| Check                                                           | How                                                                                                                                                                                                     | Limit                                                                                                                                                                                                   |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Relative and external links                                     | [lychee](https://github.com/lycheeverse/lychee/blob/d423472de6d09e13b6dccccd851094bc87d96f58/README.md); `--offline` for local links only                                                               | external sites fail at random, so keep them out of the blocking gate (judgment)                                                                                                                         |
| Heading anchors                                                 | markdownlint [MD051](https://github.com/DavidAnson/markdownlint/blob/92992da11c2da77f8c4261378563098f3dc77f80/README.md), or lychee `--include-fragments`                                               | lychee: "Fragment checking does not work for every URL"                                                                                                                                                 |
| Required headings, in order                                     | markdownlint [MD043](https://github.com/DavidAnson/markdownlint/blob/92992da11c2da77f8c4261378563098f3dc77f80/doc/md043.md); `*` allows optional headings, `%` takes a regular expression for the title | proves the heading exists, not that the text under it is any good                                                                                                                                       |
| Description under 120 characters, equal to the package manifest | small script; the rule is from [Standard Readme][sr]                                                                                                                                                    | equality with the GitHub description needs an API call                                                                                                                                                  |
| Commands exist                                                  | script: each `make X` in a code block resolves with `make -n X`                                                                                                                                         | proves existence, not that it works. `make -n` still runs some recipe lines, such as those marked `+` ([GNU make manual](https://www.gnu.org/software/make/manual/html_node/Instead-of-Execution.html)) |
| Quick start works                                               | run the block in CI on a fresh checkout                                                                                                                                                                 | needs a block without secrets or manual steps                                                                                                                                                           |
| Template commands work                                          | CI generates each language from the template, then runs the project's check                                                                                                                             | the published `gh:` address is only tested after release                                                                                                                                                |
| Unfilled placeholders                                           | search for `TODO` markers and leftover Jinja delimiters                                                                                                                                                 | the marker must be unique                                                                                                                                                                               |
| Path references exist                                           | script over backticked paths                                                                                                                                                                            | a study of a similar regex tool judged 36% of its stale hits false or ambiguous ([paper](https://arxiv.org/html/2606.09090))                                                                            |

Standard Readme's own linter is described by the project as "work in progress" ([README](https://github.com/RichardLitt/standard-readme/blob/5d18ad4db6a39fde5dc845258828153eda9828e8/README.md)), so do not plan on it. MD043, MD051 and a short script cover the need (judgment). I did not run any of these checks.

**Cannot be checked mechanically:** whether the description is true or clear, whether the metaphor fits, whether the astronomy is right, whether the "why" persuades, and whether README and AGENTS.md repeat each other in different words. These need a reader.

## 6. Recommended skeletons

### (a) The template repository

```markdown
# <name>

<One sentence under 120 characters: a Copier template for Go, TypeScript and Python projects.>
[CI badge] [newest version]

Built for my own projects. Fork it if it helps; <contribution stance>.

## Create a project

<Prerequisites with versions, then one `copier copy` command, then the check command.>

## What you get

<3-6 bullets: outcomes, not a tool list. Link one generated example.>

## Update a project

<Clean tree, `copier update`, find conflict markers, run the check, review the diff, commit.>
<One `> [!IMPORTANT]` block: "No error does not mean no conflicts." Never edit `.copier-answers.yml` by hand.>

## Who owns what

| Files | Owner | On update |
| <shared harness> | template | changed; send fixes here |
| <README, AGENTS.md, source> | project | never touched after creation |

## Working on the template

<How to test it. Link AGENTS.md and docs/.>

## About the name

<Fact. Mapping: where stars form; new projects start here.>

## License

<Template license. License of the generated projects.>
```

### (b) A generated project

```markdown
# <name>

<One plain sentence under 120 characters, same as the manifest and GitHub description. No metaphor.>
[CI badge]

<Only if using it could harm somebody: one `> [!IMPORTANT]` block that says so.>

<1-3 sentences: the problem, and why this exists rather than an alternative.>
<Status and contributions, one line: "Personal project, in use; issues welcome, no pull requests.">

## Quick start

<Prerequisites, then the shortest block from `git clone` to visible output. Show that output.>

## Usage

<The one or two commonest tasks. Delete this section if Quick start covers it.>
## Development
<`make check`, `make fmt`, `make help`. Conventions are in [AGENTS.md](AGENTS.md), what Claude Code needs in docs/harness.md.>
## About the name
<Sentence 1: the astronomical fact, with one link. Sentence 2: how the software is like it.>
## License
<SPDX identifier and holder, linking LICENSE.>
```

### Which parts are judgment

- **From sources:** description first with its length and match rules, License last, quick start and usage, status and contribution stance, links instead of copies, documenting conflicts and the answers file, the two licenses.
- **My judgment:** the "Who owns what" table; "About the name" as a fixed late section and its two-sentence form; merging Install into Quick start; the short Development section; no ToC; which badges; the exact headings.
- **Known deviation:** (b) has no "Install" or "Contributing" heading, so it is not Standard Readme compliant. Renaming two headings would not be enough either, because the spec puts extra sections before Contributing. I do not think compliance is worth it for these projects.
- **Generate the README once.** List it under `_skip_if_exists`, and under `_exclude` during an update, because nearly all of it is project-specific. The template then cannot fix old READMEs, and nothing checks their headings. With `_skip_if_exists` alone, a deleted README comes back, and one the template later drops is deleted from the project ([copier.md](copier.md), section 2).

## 7. Badges, alert blocks and the first commands

### What the guidance says

- **Alerts, GitHub:** "Use alerts only when they are crucial for user success and limit them to one or two per article to prevent overloading the reader. Additionally, you should avoid placing alerts consecutively." Of the five types, `IMPORTANT` is "Key information users need to know to achieve their goal" ([docs][ghalerts]).
- **Alerts, Microsoft:** "Avoid notes, tips, and important boxes. Readers tend to skip over them. It's better to put that info directly into the article text" ([docs](https://learn.microsoft.com/en-us/contribute/content/markdown-reference)).
- **Alerts, Google:** "there's evidence that readers skip elements on the page, including notices", and "If you're not sure whether something should be a notice, write it first in regular text and then decide if a notice is needed" ([style guide](https://developers.google.com/style/notices)).
- **Badges:** optional in Standard Readme ([spec][sr]). Make a README calls them "small images that convey metadata, such as whether or not all the tests are passing" ([source][mar]). GitHub describes only the badge of a workflow, which shows the default branch unless told otherwise ([docs](https://docs.github.com/en/actions/how-tos/monitor-workflows/add-a-status-badge)). None of them says which badges to have.
- **First commands:** GitHub lists "How users can get started with the project" among what a README typically has ([docs][gh]).

### What 51 READMEs do

The READMEs of 51 repositories on their default branches on 2027-01-01: well-known tools, libraries and frameworks, eight project templates, and pulsar, a project of this template's maintainer. A script sorted the badges by their address, so those counts are approximate; each README in which it found none was also searched by hand.

- **Badges:** 43 have one. CI is the commonest (about 32), then a version (29), the license (15) and a chat (14). Among the 8 without are cli/cli, hashicorp/terraform and pallets/click.
- **Alert blocks:** 12 use any, and most of those are notes and tips inside a long manual, as in fzf and bat. Two open with one. [cli/cli](https://github.com/cli/cli) tells users of a changed default that can break their login. [pulsar](https://github.com/palebluedot4/pulsar) says that it is "a reference implementation, not for production use". [Kubernetes](https://github.com/kubernetes/kubernetes) has no alert block, and two badges: OpenSSF Best Practices and its release.
- **Templates:** [NLeSC's](https://github.com/NLeSC/python-template) has a `CAUTION` on `.copier-answers.yml`.

The repositories, all on GitHub: actions/checkout, anthropics/claude-code, anthropics/skills, astral-sh/ruff, astral-sh/uv, biomejs/biome, BurntSushi/ripgrep, casey/just, cli/cli, colinhacks/zod, cookiecutter/cookiecutter, cookiecutter/cookiecutter-django, copier-org/copier, denoland/deno, DiamondLightSource/python-copier-template, encode/httpx, facebook/react, FiloSottile/age, golangci/golangci-lint, goreleaser/goreleaser, hashicorp/terraform, honojs/hono, jesseduffield/lazygit, junegunn/fzf, kubernetes/kubernetes, mattpocock/skills, NLeSC/python-template, obra/superpowers, OCA/oca-addons-repo-template, opentofu/opentofu, osprey-oss/cookiecutter-uv, ossf/scorecard, oxc-project/oxc, palebluedot4/pulsar, pallets/click, pawamoy/copier-uv, pnpm/pnpm, pressly/goose, prettier/prettier, prometheus/prometheus, pytest-dev/pytest, scientific-python/cookie, sharkdp/bat, simonw/datasette, spf13/cobra, sqlc-dev/sqlc, superlinear-ai/substrate, terraform-aws-modules/terraform-aws-vpc, terraform-linters/tflint, vitejs/vite, vitest-dev/vitest.

### What follows here (judgment)

- **nebula:** CI and the newest version. One alert, under "Update a project": `copier update` succeeds even when it leaves a conflict, so a reader who misses the line loses an edit and does not notice.
- **A generated project:** CI alone, if it runs on GitHub Actions. It publishes no versions at first. The comment at the top of its README says when an alert belongs there, and the template does not write one.
- **Left out:** a license badge, since GitHub shows the license beside the README; coverage, which nothing here measures; OpenSSF Scorecard and Best Practices, which take a workflow or a questionnaire to keep up; downloads, chat and the tools used, which tell a reader nothing about whether to use the project.
- **The clone step needs the repository's owner,** and so does the address of a CI badge. `copier.yml` asks for it in `github_owner`, and takes the default of `go_module` from the same answer.

What would change this: a project that publishes versions gets the version badge; one that others depend on for security gets Scorecard.

## UNVERIFIED or limited

- Why Docker, Prometheus, Celery, Envoy and Jaeger have their names: no primary source found. Uber's Jaeger post and the articles on Envoy would not load.
- Kafka: a list post quoting Kreps, not Kreps directly. Docker logo contest: a forum reply, author's role not checked.
- Claims from arXiv papers are the authors' own; several are recent preprints, and three were read only as abstracts.

[ghalerts]: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts
[gh]: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes
[sr]: https://github.com/RichardLitt/standard-readme/blob/5d18ad4db6a39fde5dc845258828153eda9828e8/spec.md
[mar]: https://www.makeareadme.com/
[goog]: https://google.github.io/styleguide/docguide/READMEs.html
[osg]: https://opensource.guide/starting-a-project/
[tgdp]: https://www.thegooddocsproject.dev/template/readme
[uv]: https://github.com/pawamoy/copier-uv/blob/7579782b6f5bd98fc55459fb00c3ac080280b273/README.md
[dls]: https://github.com/DiamondLightSource/python-copier-template/blob/473a7126cb7c8221e2914c04fde5494b89064091/README.md
[dlsupd]: https://github.com/DiamondLightSource/python-copier-template/blob/473a7126cb7c8221e2914c04fde5494b89064091/docs/how-to/update-template.md
[oca]: https://github.com/OCA/oca-addons-repo-template/blob/2ba2d8312455e09f81f71821fb22494ae4c30669/README.md
[cupd]: https://github.com/copier-org/copier/blob/e02dec859aa5900543bdf97907980ecf452de21b/docs/updating.md
[ag]: https://agents.md/
[glo]: https://arxiv.org/html/2602.11988
