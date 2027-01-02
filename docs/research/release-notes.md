---
checked: 2027-01-01
decides:
  - AGENTS.md
  - README.md
  - template/Makefile.jinja
---

# What a release of this template says, and where

**Question.** A version is a tag, and projects move from one to the next. What should the GitHub Release for it contain, in what order, and is a `CHANGELOG.md` needed beside it?

Read on 2027-01-01. "Judgment" marks my own conclusion.

## Answer

- **Write the notes by hand, for somebody who decides whether to update.** Every version gets them, also one in which a project has nothing to do.
- **Before what changed, what a project must do.** The section "When you update" is in every version but the first, and says so if the answer is nothing. Only a security fix stands before it.
- **Group the rest as Keep a Changelog does,** leaving out the empty groups. An entry says what is different for a project, or for a new one, and not what a commit did.
- **The title is the version, and the last line links the comparison** with the version before.
- **No `CHANGELOG.md`, and no generated list of pull requests.** The form to fill in is under [Ready to use](#ready-to-use).

## 1. What the authorities ask

| Source                                                          | What it says                                                                                                                                                                                               |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [OpenSSF Best Practices Badge][badge], `release_notes`, passing | "a human-readable summary of major changes in that release to help users determine if they should upgrade and what the upgrade impact will be". They "MUST NOT be the raw output of a version control log" |
| The same, `release_notes_vulns`                                 | They "MUST identify every publicly known run-time vulnerability fixed in this release that already had a CVE assignment or similar"                                                                        |
| [OpenSSF Baseline 2026-08-28][baseline], OSPS-BR-04.01          | "that release MUST contain a descriptive log of functional and security modifications"                                                                                                                     |
| [Keep a Changelog 1.1.0][kac]                                   | "Changelogs are for humans, not machines"; "There should be an entry for every single version"; "The same types of changes should be grouped", under Added, Changed, Deprecated, Removed, Fixed, Security  |
| The same                                                        | "it should be painfully clear when something will break"                                                                                                                                                   |
| [Kubernetes contributor guide][k8s]                             | "Include a call to action if there is anything the end user needs to do"; "Keep your release notes relevant to the end user". No note for tests or build infrastructure                                    |
| [Semantic Versioning 2.0.0][semver], item 4                     | "Major version zero (0.y.z) is for initial development. Anything MAY change at any time"                                                                                                                   |

The badge, Keep a Changelog and Kubernetes all want notes written for the reader, with what an update asks of them. The Baseline asks only that there are some. None prescribes an order: putting the action first is a judgment, from what the badge says the notes are for.

## 2. What projects do

One release of each of 39 projects was read through GitHub's API: the newest that is not a prerelease, or for two projects whose newest three all were, the newest. They are command-line tools, libraries and six templates. The sample is my choice, and leans towards popular projects.

| What                                                                | How many of 39                                     |
| ------------------------------------------------------------------- | -------------------------------------------------- |
| The title is the version and nothing else                           | 30                                                 |
| A link to the comparison with an earlier version                    | 17                                                 |
| Headings by type in other words, such as "Features" and "Bug Fixes" | 14                                                 |
| The list of pull requests that GitHub generates                     | 9, five of them with text or headings of their own |
| The headings of Keep a Changelog                                    | 4: Copier, just, goose and the NLeSC template      |
| The release is immutable                                            | 12, such as uv, Ruff, the GitHub CLI and Vite      |

- **Good ones start with the reader's next step.** [age v1.4.0](https://github.com/FiloSottile/age/releases/tag/v1.4.0) opens with why "you need to take action", and the [GitHub CLI v2.108.0](https://github.com/cli/cli/releases/tag/v2.108.0) with two vulnerabilities and the advice to update. [uv 0.14.0](https://github.com/astral-sh/uv/releases/tag/0.14.0) and [pytest 9.2.0](https://github.com/pytest-dev/pytest/releases/tag/9.2.0) list what breaks before everything else.
- **Three of the six templates** publish only the generated list, so a project learns of "lock file maintenance" but not what it has to do.
- **One maintainer apologizes for the list.** [sqlc v1.32.0](https://github.com/sqlc-dev/sqlc/releases/tag/v1.32.0): "Apologies for the generated release notes for this one. I'll be writing up actual release notes for 1.33.0."

## 3. Generated, or by hand

GitHub's generated notes hold "a list of merged pull requests, a list of contributors to the release, and a link to a full changelog" ([docs][autonotes]). Here that is the commit titles once more, and one contributor. It is close to the version control log that the badge refuses. Only the link is worth keeping, and it is one line to write.

`.github/release.yml` can group that list by label. Pull requests here have no label for the kind of change, and would get one only for this.

## 4. A `CHANGELOG.md` beside it

24 of the 40 repositories have a changelog file at the root; the fortieth, React, was left out above since its API address had moved. Keep a Changelog prefers a file: releases "create a non-portable changelog that can only be displayed to users within the context of GitHub".

**Not here (judgment).** A project meets a new version through Copier, which reads tags, and through GitHub. Nobody gets this repository as a package in which a file would travel along. A second copy of the notes would have to be kept the same by hand.

**What would change this:** the template moves away from GitHub, or somebody needs the history offline.

## 5. Version, tag and release

| A version with                        | Before 1.0.0 | From 1.0.0 |
| ------------------------------------- | ------------ | ---------- |
| A change that a project must react to | Minor        | Major      |
| A new file, check or question         | Patch        | Minor      |
| A correction                          | Patch        | Patch      |

The first row that fits decides. A new check that fails what a project already has is in the first.

- **Tag only a commit on `main` whose CI passed.** A tag is never moved or used again: a ruleset on `v*` refuses it, and the release is immutable.
- **The notes stay editable.** Of an immutable release, "Only the assets and tag are locked. You can still edit the title and release notes" ([docs][immutable]). So a wrong sentence is corrected in place, and never needs a new version.
- **A project can skip versions.** `make template-update` goes straight to the newest, whose notes cover only the step from the version before. So each "When you update" names that version, and sends whoever comes from an older one to the notes between. They are read first, since a step can come before the update: `make outdated` links them in every project.

## Ready to use

```markdown
What this version is for, and who should take it, in one or two sentences.

## Security

- What was possible, in which versions, with a link to the advisory.

## When you update

From v0.1.0. From an older version, also read the notes of each version between before you start.

- **Before:** what must be done while the project still has the old version.
- **Update:** run `make template-update`.
- **After:** what the command cannot do, and how to see that it worked.
- **Yours to take:** what changed in a file that the project owns, such as `AGENTS.md`, which the command only prints.

## Added

## Changed

## Deprecated

## Fixed

## Removed

**Full changelog:** https://github.com/palebluedot4/nebula/compare/v0.1.0...v0.1.1
```

- Write each paragraph and each entry on one line: GitHub shows a line break in the notes as one.
- Leave out each section without an entry, except "When you update". Without a **Before**, an **After** and a **Yours to take** it says: "There is nothing else to do."
- The first version has no "When you update", and its last line links its commits.
- An entry that concerns only new projects says so. A version that changes nothing in any project says that in its first sentence, and lists what changed here under "Changed".

```sh
git tag -a v0.1.1 -m v0.1.1 <commit> # on main, with CI passed
git push origin v0.1.1
gh release create v0.1.1 --verify-tag --title v0.1.1 --notes-file <file>

# To correct the notes later
gh release edit v0.1.1 --notes-file <file>
```

Claude can run the two `gh release` commands, and is asked to wait for the user's yes each time. Each has to stand alone, without a `cd`, a pipe or a second command, or it stays in the sandbox, where `gh` fails on macOS ([sandbox.md](sandbox.md)).

## What would change this

- Somebody else maintains a part, or pull requests come from others: the generated list would then name people.
- A second project publishes versions: the form moves into the template.

[autonotes]: https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes
[badge]: https://www.bestpractices.dev/en/criteria/0
[baseline]: https://baseline.openssf.org/versions/2026-08-28.html
[immutable]: https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases
[k8s]: https://github.com/kubernetes/community/blob/master/contributors/guide/release-notes.md
[kac]: https://keepachangelog.com/en/1.1.0/
[semver]: https://semver.org/spec/v2.0.0.html
