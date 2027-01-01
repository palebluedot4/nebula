---
checked: 2027-01-01
decides:
  - AGENTS.md
  - template/.claude/rules/research.md
---

# Keeping a growing folder of surveys findable and true

**Question.** `docs/research/` in this Copier template holds the survey behind each choice, already more than a dozen. How should it be organized, and how does one maintainer with Claude Code notice that a survey has gone wrong?

All sources were read on 2027-01-01, those on GitHub at the commit in their link. Quotes are exact. "Judgement" marks this survey's own reasoning; **UNVERIFIED** marks what was not confirmed.

## Answer

- **Keep one flat folder, named by subject, with no index yet.** Give each survey a header of at most four fields.
- **Separate looking from rechecking.** A look takes minutes: did anything named in the survey change in a way that matters? A recheck reopens sources, and happens only when a look or an event says so.
- **Events come first, a date second.** A major version, a failed check or a reopened decision triggers a look. A `look_by` date, only on surveys whose subject moves, catches changes that announce themselves nowhere.
- **Built so far: the header, kept by hand, and the rule file.** Until 2027-01-01 the rule file was a proposal too. It is now in the template, because five projects of the same maintainer keep surveys too, and only one of them had a rule file for it. The script and the `make` target below are a proposal. Build them when a broken header or a missed date has done harm.
- **A changed conclusion travels in one pull request:** survey, rule and config together, then a template release, then `copier update` in each project that wants it.

## What an earlier rule set got right, and what a template changes

The same maintainer's earlier rules, for a single application, recheck a survey only when its decision is reopened, use citations as its status, trim cited surveys to 300 lines and delete the rest. They reject front matter, an index and expiry dates. Rechecking 33 surveys at once had taken more than ten agents.

| Earlier rule                                     | Here                                                                                                                                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Recheck only the claims the decision rests on    | **Holds**                                                                                                                                                                                            |
| A survey is a dated record; config and rules win | **Holds**, but a disagreement is also a fault to fix: one of the two is out of date                                                                                                                  |
| Delete what nothing rests on; Git is the archive | **Holds**                                                                                                                                                                                            |
| Trim to 300 lines                                | **Holds** as a judgement. 8 of the 29 surveys here are over it                                                                                                                                       |
| Whatever cites a survey is its status            | **Reversed.** Shipped files land in projects that have none of these surveys, so a relative link there is broken. The survey names the files instead (`decides`)                                     |
| Recheck only when the decision is reopened       | **Too weak.** Work on an application keeps reopening its decisions. A template's config sits untouched while its subject moves, and an error is copied into every project                            |
| Dependency bots report the releases that matter  | **Partly.** Renovate's default patterns end in `package\.json$` and `pyproject\.toml$` ([npm][ren-npm], [pep621][ren-pep]), so they miss `*.jinja` manifests. Dependabot is the same: **UNVERIFIED** |
| No front matter                                  | **Changed**, because the fields are then found in one place. The first five surveys stated their date in three wordings                                                                              |

## 1. Structure

**Folder.** Google's wiki "had a flat namespace"; "many became obsolete" for want of owners, and there were once "7 to 10 documents" on one subject ([SWE book, ch. 10][swe]). The cure was ownership and one canonical document each, not folders. OpenAI does split its `docs/`, by kind of document ([harness engineering][openai]). Surveys are all one kind, so stay flat: one subject, one file.

**Names.** Lower-case subject words, no date and no number. A date in the name goes wrong at the first recheck and breaks links. ADRs are numbered because they are never rewritten: "Numbers will not be reused" ([Nygard][nygard]). To Claude a name is a signal: "naming conventions hint at purpose" ([Anthropic][anth-ctx]).

- **Never `readme.md`, in any letter case.** GitHub shows a lower-case `readme.md` as its folder's front page, as in [this folder](https://github.com/mdx-js/mdx/tree/main/packages/mdx). [GitHub's documentation](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) promises this only for `.github`, the root and `docs`.
- **A style survey takes the name of its rule:** `python-style.md` here, `.claude/rules/python-style.md` in the template.

**Index.** A hand-written list goes stale, and at this size the folder listing is the index. Google's guide also says `README.md` files "should not be located inside your product or library's documentation directory" ([READMEs][g-readme]). The case for an index is reading less: OpenAI's design documents are "catalogued and indexed, including verification status", and [llms.txt](https://llmstxt.org/) is a list of links with a note on each. If one is needed, **generate `README.md` from the headers** and let the gate compare it, which does not depend on the date.

**Status.** ADRs need a field, because an accepted one "becomes immutable" and stays when another supersedes it ([AWS][aws-adr], [Microsoft][ms-adr], [MADR][madr]). Here a survey is either in force and present, or deleted, so a status would only repeat that.

| Field     | Would be read by               | Meaning                                                                                                           |
| --------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `checked` | the reader, first; the gate    | The day every claim the decision rests on was last opened at its source                                           |
| `decides` | the gate: each path must exist | The files that carry the conclusion. Empty while the question is open, or if the answer is to leave something out |
| `watches` | `make research TOOL=ruff`      | Tools whose major version prompts a look. Omit if none                                                            |
| `look_by` | the note after the gate        | When to look if no event has come. Omit if the subject is settled, such as a name                                 |

**When each is worth it (judgement):** header now, since a dozen are easier to convert than 40; generated index the first time the wrong survey is read or a second one is written on the same subject; subfolders only when a second kind of document arrives.

## 2. What triggers a recheck

| Trigger             | Evidence                                                                                                                                                                                                                                                                                                          | Verdict                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Fixed calendar      | Google sends reminders after, "for example, three months", to a named owner ([ch. 10][swe]). Cochrane went from updating on new evidence, to "every two years", to "need and priority", and found it "not possible, sensible, or feasible to continually update all reviews all the time" ([Garner 2016][garner]) | No: 12 surveys × 4 = 48 a year |
| Expiry per document | GOV.UK sets `last_reviewed_on` and `review_in` per page, such as "6 weeks" or "1 year" ([docs][govuk]). Kubernetes flags blog posts over a year old unless marked `evergreen` ([layout][k8s-banner], [policy](https://kubernetes.io/docs/contribute/blog/))                                                       | Yes, for a look only           |
| Events              | Cochrane's update framework asks for new evidence likely to change findings; otherwise "do not reassess for at least two years" ([framework][coch-dec])                                                                                                                                                           | Yes, first                     |
| None                | Of 100 medical reviews, 23% had a signal for updating within 2 years and 7% already at publication; the median was 5.5 years ([Shojania 2007][shoj])                                                                                                                                                              | No: some fail early, silently  |

Three points carry over from medicine, a slower field, so its intervals do not (both papers were read through Europe PMC):

- **The spread matters more than the average.** One interval for all is wrong for most. Garner concludes: "Mechanical rules appear unworkable".
- **Searching and updating are different jobs.** A living review is searched "at least once every three months", yet updated when new evidence "is likely to impact the review conclusions" ([Handbook, ch. 21][coch-21], read through a text-extraction tool).
- **Staying "living" must be earned.** That is reviewed "on an annual basis" (same chapter). Drop `look_by` from a survey whose last two looks found nothing.

Thoughtworks lets entries lapse: a blip appears "for one edition unless they move rings", and old ones carry a notice because "we simply don't have the bandwidth to continuously review blips" ([FAQ][radar-faq], [example][radar-shared]).

**Events, and how each is noticed:** a pull request from the bot, or an upgrade by hand, for a new major version; a red gate for a removed option; the maintainer for a new default model; a project's complaint for a decision to reopen. A new model is a real event for agent rules: "reevaluate instructions against each new model and delete those it no longer needs" ([Radar][radar-bloat]).

**Starting values for `look_by` (judgement):** 3 months for Claude Code, 6 for linters, CI and language style, none for settled subjects. Put them on the first day of a quarter, so that looks come in four sittings a year. Six months is also what the `rustc-dev-guide` uses.

## 3. What a look and a recheck do

1. **Look.** Read only the answer, "What would change this" and the release notes of what it `watches`. Nothing relevant: move `look_by`, leave `checked` alone, stop.
2. **Recheck** the claims the decision rests on, at their sources. Leave the rest; delete it if it now misleads.
3. **Change `checked` only when all of those were reopened.** If only one was, put the date beside that claim. Reformatting, trimming or editing never moves it. The first date stays in Git (`git log --diff-filter=A --format=%as -- <file>`).
4. **A claim failed but the answer stands:** correct it and commit the survey alone.
5. **The answer changed:** rewrite it in place and add one line, "Until 2027-06 this said X; it changed because Y". Garner asks for the same: "a clear description of the changes", with earlier versions still accessible.
6. **Carry it through in one pull request:** the survey, every file in `decides`, and the test that generates a project. Release the template and name the change in the release notes.
7. **Projects take it when they run `copier update`,** which moves to the latest tag and marks conflicts ([Copier](https://copier.readthedocs.io/en/stable/updating/)). A project left alone keeps an older but consistent set, which is right for a dormant one. A security fault is the exception: open an issue in each project.

### Style surveys: survey, rule and lint config

They age at different speeds and must not repeat each other. Give every recommendation in the survey one home:

| Where it lives                      | What goes there                                          | What shows it has aged                                                                                 |
| ----------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Lint config                         | Anything a tool can check, without exception             | The tool. golangci-lint goes "warning message", "error message", "linter removed" ([policy][golangci]) |
| `.claude/rules/<language>-style.md` | Only what no tool checks and Claude would not do unasked | A new model, a lint rule that now covers it, a mistake that keeps recurring                            |
| The survey                          | Why, the sources, what was rejected                      | `look_by`, or an upgrade of a tool it `watches`                                                        |

- **Order of truth: config, then rule, then survey.** The Radar says the same of the first two: "convert any instructions you can into deterministic hooks or checks" ([Radar][radar-bloat]).
- **Tool upgrades are the main event.** Ruff may promote or deprecate rules in a minor version ([Ruff](https://docs.astral.sh/ruff/versioning/)), so treat its minors as major. typescript-eslint counts a change to its recommended configs as breaking ([policy](https://typescript-eslint.io/users/versioning/)).
- **When a linter gains a check, delete the sentence from the rule in the same pull request.** Otherwise two copies drift, and "if two instructions contradict each other, Claude may pick one arbitrarily" ([Claude Code][cc-mem]).
- **The rule carries no link to the survey and no date.** Claude Code reads only `paths` from a rule's front matter, and loads the rule whenever it touches a matching file, so every line is paid for in every project ([same page][cc-mem]). `decides` holds the link, on the template's side.
- `/doctor prompt-audit` reports outdated or contradictory instructions and changes nothing until asked ([same page][cc-mem]). Run it on the rules at each quarterly sitting. It does not compare them with surveys.

## 4. Who does it

| Option                        | Cost                                                                                                                    | How it fails                                                                                                                                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gate fails when a date passes | None to run                                                                                                             | An unrelated change is blocked, and yesterday's green commit is red today. The quickest way out is to move the date without looking, which makes every date worthless. **Reject**                                                            |
| **Gate prints a note**        | One line                                                                                                                | It is ignored; an agent wanders off to fix it (so the note says it is not part of the change); nobody sees it while the repository rests                                                                                                     |
| Scheduled workflow, one issue | About 25 lines and `issues: write`, no tokens                                                                           | "automatically disabled when no repository activity has occurred in 60 days" in a public repository ([GitHub][gh-sched]): it stops exactly when nobody is looking. Issues pile up unless one is reused                                       |
| Scheduled agent               | Each run draws "subscription usage the same way interactive sessions do" ([Claude Code][cc-sched]), or API tokens in CI | It reads untrusted pages with write access, tends to confirm the text it was given (judgement), and its pull requests need review. By default its network reaches only an allowlist ([environments][cc-env]), so it cannot open most sources |
| **Claude, asked by hand**     | Only what is asked for                                                                                                  | It is forgotten, hence the note                                                                                                                                                                                                              |

**The closest precedent is `rustc-dev-guide`.** Claims carry `<!-- date-check: Jan 2021 -->`; [a tool][rdg-tool] collects those at least six months old, and [a monthly workflow][rdg-wf] opens one issue. It does not fail a build. It has run every month since at least April 2025, and on 2027-01-01 a search for its open issues returned only December's, so people do close them. It also opened duplicates (three for 2025-12), and it has many contributors, which this repository does not.

OpenAI's "doc-gardening" agent finds documentation "that does not reflect the real code behavior" ([source][openai]). The code is in the repository to compare with. A survey's subject is not, so the same agent would have to search the web, at a far higher cost.

**Neither of two familiar tools fits.** `actions/stale` closes issues and pull requests "that have had no activity" ([README][stale]); it knows nothing of files. A link checker shows that a page exists, not that it still says the same, and GitHub's own documentation calls external checking "flaky due to temporary network issues or anti-bot protections" ([links README][gh-links]). Run one by hand during a recheck, never in the gate.

## 5. Delete, merge, archive

- **Delete** when nothing rests on it: the choice was dropped or replaced. A reasoned "no" or "not yet" stays, with `decides: []`, or the question is researched again. Google: "Default to delete", since "Stragglers can always be recovered" ([best practices][g-best]). The commit message says where the conclusion went.
- **Merge** when two surveys decide the same file and a change to one means reading the other. Keep the older name.
- **Keep** a settled survey that still explains a choice. Without `look_by` it costs nothing.
- **No `archive/` folder:** a search by Claude would still find it. Decision logs do keep old entries, "never deleted" at [Backstage][backstage], because they record what was decided. A survey records what was true.
- **Git is the archive:** `git log --diff-filter=D --name-only -- docs/research` lists what was deleted and `git show <commit>^:docs/research/<name>.md` prints it. A squash merge keeps only the final text, so what must be recoverable has to reach `main` before it is trimmed.

## 6. Old surveys read as current truth

The Radar puts it plainly: outdated documents "consume valuable context and provide unreliable information" ([Radar][radar-sprawl]). Write the Docs: "Consider incorrect documentation to be worse than missing documentation" ([principles](https://www.writethedocs.org/guide/writing/docs-principles/)). What helps, strongest first:

1. **Claude should seldom need to open one.** What it must follow is in config and rules. Do not import surveys into `CLAUDE.md` or `AGENTS.md`.
2. **A path-scoped rule** on `docs/research/**`, which loads when Claude reads a survey: "A survey records what was true on its `checked` date. To learn what applies now, read the files in `decides`. Before repeating a claim about a tool's present behavior, open its source." It may not load for a `grep` ([Claude Code][cc-mem] names Read, Write, Edit and single-file `cat` or `head`), hence the next point.
3. **Wording that stays true alone.** "Ruff 0.14 does X", not "Ruff does X". A `grep` shows one line, without the header.
4. **The answer first, corrected in place.** No "Update" sections at the end that contradict the top.

## Recommendation

### Stage 1: proposed

Points 1 and 3 are in use. Point 2 is not built.

1. Flat folder, subject names, no index and no `README.md`. Add the header to every survey; a sample is below. Write today's date only where the sources were reopened today.
2. Add the script below to `make check`, and `make research TOOL=<name>` to run it with a tool.
3. Write `.claude/rules/research.md`: point 2 of section 6, what section 3 says of `checked` and of a changed answer, and when to delete. It leaves out the 300-line limit, which 8 of the 29 surveys here are over, and the steps that concern only a template.
4. A survey is merged in the pull request that carries out its decision, so `decides` is never a promise. One whose question is open, or whose answer is to leave something out, has `decides: []`.
5. Once a quarter, ask Claude to look at whatever the note lists. For 12 surveys (4 fast, 5 medium, 3 settled) that is about 26 looks a year in four sittings, against 48 full rechecks.

The header, for this survey:

```yaml
---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - .claude/rules/research.md
  - Makefile
watches: claude-code, github-actions
---
```

The script, written for a `decides` on one line, and before it could be empty:

```js
// node scripts/research.mjs [tool]: check survey headers; with a tool, list the surveys that watch it.
// Fails on a broken header, never because time passed.
import { existsSync, readdirSync, readFileSync } from "node:fs";

const DIR = "docs/research";
const day = (ms) => new Date(ms).toISOString().slice(0, 10);
const today = day(Date.now());
const latest = day(Date.now() + 86_400_000); // a writer east of UTC is already in tomorrow
const isDate = (s) => !Number.isNaN(Date.parse(s)) && day(Date.parse(s)) === s;
const list = (s = "") => s.split(/,\s*/).filter(Boolean);
const tool = process.argv[2];
const due = [];

for (const name of readdirSync(DIR).filter((f) => f.endsWith(".md"))) {
  const fail = (why) => {
    console.error(`${DIR}/${name}: ${why}`);
    process.exitCode = 1;
  };
  if (/^readme\.md$/i.test(name)) {
    fail("GitHub shows this name as the folder's front page; rename it");
    continue;
  }
  const header =
    readFileSync(`${DIR}/${name}`, "utf8").match(/^---\n(.*?)\n---\n/s)?.[1] ??
    "";
  const field = Object.fromEntries(
    header.split("\n").map((l) => l.split(/:\s+/, 2)),
  );
  if (!isDate(field.checked) || field.checked > latest)
    fail("`checked` must be a date, not a future one");
  if (field.look_by && !isDate(field.look_by)) fail("`look_by` must be a date");
  if (!field.decides)
    fail("`decides` is empty: name what rests on it, or delete the survey");
  for (const path of list(field.decides))
    if (!existsSync(path)) fail(`\`decides\` names a missing file: ${path}`);
  if (field.look_by <= today) due.push(name);
  if (tool && list(field.watches).includes(tool))
    console.log(`${name} (${field.checked}) decides ${field.decides}`);
}
if (due.length)
  console.log(
    `note: due a look, but not part of this change: ${due.join(", ")}`,
  );
```

Tested on throwaway files: valid, due and broken headers, before and after Prettier. It is 35 lines at Prettier's `printWidth: 100` and 43 at the default 80. The one-day allowance is there because the first draft rejected an honest date written east of UTC.

### Stage 2: each only when its trigger occurs

| Add                                                                                                    | When                                                            |
| ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `README.md` generated from the headers, compared in the gate; the script must then allow that one name | The wrong one was read, or a subject was surveyed twice         |
| A monthly workflow that updates **one** issue with the list, using `gh`                                | A `look_by` was missed by more than a month                     |
| A skill, `disable-model-invocation: true`, for the recheck                                             | The steps were done wrongly twice, or no longer fit in the rule |
| A pattern that lets the bot read `*.jinja` manifests                                                   | A major version was missed because only the template pinned it  |
| A scheduled agent that only looks, and comments on that issue                                          | The issue exists, and most looks find something                 |

## The best argument against this

**The note will be ignored, and the header is ceremony.** Everything depends on one person acting on a line that blocks nothing; the earlier rules refused such fields for that reason. A date that is never acted on is worse than none, because it looks like care. The honest alternative is no dates at all: let failed checks and upgrades be the only triggers, and accept being wrong in between.

The reply is that a wrong survey here is copied into several projects, and that practice can shift with no version to announce it. But the objection can be tested. **If after two quarters the listed surveys were not looked at, or the looks changed nothing, remove `look_by` and keep `decides` and `watches`,** which earn their place without anyone remembering anything.

## What would change this

- A second maintainer, who could own surveys, which makes review dates stronger.
- A project harmed by a stale conclusion: shorten `look_by` for that subject.
- Claude Code loading path-scoped rules on search, or reading a "valid until" field itself.

## Not confirmed

- That Dependabot ignores `*.jinja` manifests.
- GitLab: its guide marks a page "deprecated" before removing it ([process](https://docs.gitlab.com/development/documentation/styleguide/deprecations_and_removals/)). No rule for documents that age without a product change was found; [its issue on the subject](https://gitlab.com/gitlab-org/technical-writing/-/issues/416) could not be opened.
- No source was found on how long a survey of developer tools stays true. The intervals are judgement.

[anth-ctx]: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
[aws-adr]: https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html
[backstage]: https://github.com/backstage/backstage/blob/77bc636eb9779c67e2b6275c463d01164e164e46/docs/architecture-decisions/index.md
[cc-env]: https://code.claude.com/docs/en/cloud-environments
[cc-mem]: https://code.claude.com/docs/en/memory
[cc-sched]: https://code.claude.com/docs/en/routines
[coch-21]: https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-21
[coch-dec]: https://documentation.cochrane.org/emkb/editorial-manager-for-authors/new-and-returning-authors/update-an-existing-review/decision-frameworkfor-update-proposals
[g-best]: https://github.com/google/styleguide/blob/34f11c0910c344ce1bb620473c4fae281da95bd8/docguide/best_practices.md
[g-readme]: https://github.com/google/styleguide/blob/34f11c0910c344ce1bb620473c4fae281da95bd8/docguide/READMEs.md
[garner]: https://pmc.ncbi.nlm.nih.gov/articles/PMC4955793/
[gh-links]: https://github.com/github/docs/blob/4810584fb4e8cbac9a162cda0bdcad0b35de0dea/src/links/README.md
[gh-sched]: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule
[golangci]: https://golangci-lint.run/docs/product/roadmap/
[govuk]: https://github.com/alphagov/tech-docs-gem/blob/b5a387420717f7af88cd3420f5dcb04221311b8f/documentation/source/configure_project/page_expiry_and_review/index.html.md.erb
[k8s-banner]: https://github.com/kubernetes/website/blob/7e299f07554187bc46c7d46b854190d8d90c74e8/layouts/partials/version-banner.html
[madr]: https://github.com/adr/madr/blob/0aeec91ad7d208ecc1e8244b4d8b73ee11aeb26d/template/adr-template.md
[ms-adr]: https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record
[nygard]: https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions
[openai]: https://openai.com/index/harness-engineering/
[radar-bloat]: https://www.thoughtworks.com/radar/techniques/agent-instruction-bloat
[radar-faq]: https://www.thoughtworks.com/radar/faq
[radar-shared]: https://www.thoughtworks.com/radar/techniques/curated-shared-instructions-for-software-teams
[radar-sprawl]: https://www.thoughtworks.com/radar/techniques/ai-driven-documentation-sprawl
[rdg-tool]: https://github.com/rust-lang/rustc-dev-guide/blob/114f6badcde4a5ee302d80b79cb150a01ef35fc8/ci/date-check/src/main.rs
[rdg-wf]: https://github.com/rust-lang/rustc-dev-guide/blob/114f6badcde4a5ee302d80b79cb150a01ef35fc8/.github/workflows/date-check.yml
[ren-npm]: https://github.com/renovatebot/renovate/blob/11cc7e46057e8f55bfcd8088864f6505c0a2fa2c/lib/modules/manager/npm/index.ts
[ren-pep]: https://github.com/renovatebot/renovate/blob/11cc7e46057e8f55bfcd8088864f6505c0a2fa2c/lib/modules/manager/pep621/index.ts
[shoj]: https://pubmed.ncbi.nlm.nih.gov/17638714/
[swe]: https://abseil.io/resources/swe-book/html/ch10.html
[stale]: https://github.com/actions/stale/blob/ec121ca3e788b11c50bc075404c40757da46c68b/README.md
