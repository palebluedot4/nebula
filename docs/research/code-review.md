---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - template/.claude/skills/review-change/SKILL.md
watches: claude-code, mattpocock-skills
---

# Code review: how many rounds, for which changes, and where the rule lives

Surveyed 2027-01-01, for a public Copier template that generates small Go, TypeScript, Python, Terraform and SQL projects, written mostly by Claude Code and kept by one maintainer.

**Question.** What should a generated project say about review, so that Claude picks the right amount without asking, and the maintainer reads little?

**Method.** Primary sources only, opened on 2027-01-01. pulsar is public; its numbers come from its documents and from the "Reviews" sections of its pull requests. No review was run. **Judgment** marks this survey's own reasoning. **UNVERIFIED** marks what was not confirmed.

## Answer

- **Three levels, chosen from the diff,** unless the user names one. Trivial: no review. Ordinary: one pass. Important: up to three rounds.
- **Three is a cap, not a target.** Review again only if the last round reported an Important finding and something was changed for it. After the third round Claude stops, says what is open and what it recommends, and the user decides.
- **Ordinary changes get the check against rules and spec, not the bug hunt.** In pulsar the first found something in 23 of 23 changes. The second found something in 4 of 23, but it ran after the first one's fixes, so the counts do not rank the two. It is `mattpocock-skills:code-review` where that is installed, and otherwise one `/code-review high`, which is built in, so a project works without the plugin.
- **Important changes add the built-in commands:** `/security-review` where it applies, then `/code-review high`.
- **One skill, `review-change`, and one line in `AGENTS.md` that says when to use it.** No hook, no `REVIEW.md` yet.
- **Findings are claims.** Confirm each one before fixing it, and fix only what is wrong.

## 1. How the two present ways work

### pulsar, for important changes

The procedure is "Before a pull request" in its [`AGENTS.md`](https://github.com/palebluedot4/pulsar/blob/main/AGENTS.md):

1. Commit. Then `mattpocock-skills:code-review` reads the commits: one subagent for the documented rules, one for the spec. `/security-review` also runs if code or configuration changed.
2. Open the pull request. `/code-review high` looks for bugs.
3. Only after an Important finding, `/code-review medium` reads the whole branch again, at most twice. That makes three rounds in all; then the maintainer decides.
4. The pull request's description records every run: reported, fixed, not changed and why.

So "three rounds" means three rounds of `/code-review`. The other two reviews have other jobs and normally run once. In a terminal `/code-review` runs in [a subagent with its own context](https://code.claude.com/docs/en/code-review-local), so the session that wrote the code does not review it, but it does fix the findings.

**Cost.** pulsar records no price or time per review. Reviews count toward the plan's usage ([same page](https://code.claude.com/docs/en/code-review-local)).

### The plugin's skill, for the rest

`mattpocock-skills:code-review` 1.3.1 is one pass with two parallel subagents: Standards (documented rules, plus twelve code smells) and Spec (missing, wrong or unrequested behavior). It reads commits only, `<fixed point>...HEAD`, and asks for each report in under 400 words. It has no severity levels, no step that verifies a finding, and no second round. It does not hunt for bugs as such. ([source at the installed commit](https://github.com/mattpocock/skills/blob/49dd158d1076134a641b33efb035946536778336/skills/engineering/code-review/SKILL.md))

### What rounds two and three found in pulsar

Counted for this survey from the 23 pull requests between [#132](https://github.com/palebluedot4/pulsar/pull/132) and [#156](https://github.com/palebluedot4/pulsar/pull/156), as their author, an agent, reported them:

- **Plugin skill:** findings in 23 of 23; 285 reported, 222 fixed. A finding made on both axes counts twice.
- **`/security-review`:** nothing in 15 of 15. pulsar counted nothing in 21 earlier runs too ([review-loop.md](https://github.com/palebluedot4/pulsar/blob/main/docs/research/review-loop.md)).
- **`/code-review high`, round one:** findings in 4 of 23; 9 reported, 8 fixed.
- **Round two:** ran in 4 and found something in 3; 5 reported, 4 fixed.
- **Round three:** ran in 2 and found something in both; 2 reported, 2 fixed.

All seven later findings were labeled Important. What they were:

- [#138](https://github.com/palebluedot4/pulsar/pull/138): three defects in a repository check that made it skip text or stop.
- [#140](https://github.com/palebluedot4/pulsar/pull/140): three defects in tests. **One was in the fix for round one's finding**; the other two, by their descriptions, round one had missed.
- [#139](https://github.com/palebluedot4/pulsar/pull/139): one version number, which the maintainer kept.

Later rounds do find real problems, including ones that a fix introduced. But **none of the seven was in the product's own code**. In 19 of 23 changes a fixed second round would have followed a clean first one. The sample is small, and "fixed" does not prove that a finding mattered. One gap: in both #138 and #140 no review read the last fix.

## 2. What the sources say

### A fresh context

- **Anthropic:** "A fresh reviewer does help, because it hasn't seen your reasoning" ([best practices](https://code.claude.com/docs/en/best-practices)). Its split: a fresh agent finds the problems, the agent with the context fixes them, and rules written beforehand decide the merge ([2026-12-16](https://claude.dev/blog/rethinking-claude-code-best-practices/)).
- **Measured, weakly:** with 30 artifacts and 150 planted errors, a fresh session beat a second look in the same session (F1 28.6% against 21.7%). The current version withdraws the first version's stronger claim: a fresh session is not significantly ahead of one same-session review (27.1%, p=0.26) ([arXiv 2603.12123](https://arxiv.org/abs/2603.12123)).
- **Without outside feedback,** models "struggle to self-correct", and sometimes get worse ([arXiv 2310.01798](https://arxiv.org/abs/2310.01798), 2023, older models). Tests are that feedback, so they run before any review.

### Rounds

- **Anthropic's team:** "After three rounds, the reviewer asks the author to step back and reconsider the approach." Several rounds by default "can be worthwhile on a risky change, but not on every PR". One pull request went through more than fifty rounds overnight, and about 59% of what was flagged had been there since the first pass ([2026-10-15](https://claude.dev/blog/solving-code-review-at-anthropic/)).
- **More rounds, more noise:** a second round without fixes in between raised recall by 0.08 and false positives by 62%; one pass scored best ([arXiv 2603.16244](https://arxiv.org/abs/2603.16244); one model, planted errors, only 10 of 30 artifacts were code).
- **The third run:** GitHub sees "diminishing returns after the third run" over one state of the code ([2026-11-30](https://blog.github.com/ai-and-ml/github-copilot/more-agents-fewer-blind-spots-inside-github-copilot-code-review/)). Repair loops gain most in the first three to four iterations ([arXiv 2607.05197](https://arxiv.org/abs/2607.05197); driven by tests and compilers, not review).
- No source found measures rounds of review with fixes between them on small projects (UNVERIFIED absence).

### False positives, over-fixing and more reviewers

- **Anthropic:** "A reviewer that's asked to find problems will always find _something_. If you fix every finding, you end up with extra abstraction layers and tests for cases that can't happen" ([best practices](https://code.claude.com/docs/en/best-practices)).
- **In open source:** 56.3% of one review agent's comments were rejected, 36.4% accepted ([arXiv 2607.03316](https://arxiv.org/abs/2607.03316)). Adopted agent suggestions increased code size and complexity more than people's did ([arXiv 2603.15911](https://arxiv.org/abs/2603.15911)). These are other tools and team projects.
- **OpenAI:** "Precision is more important for usability than recall." Access to the repository and running code gave more real findings and fewer false alarms ([2025-12-01](https://openai.com/safety-alignment/scaling-code-verification/)).
- **Google:** approve once a change "definitely improves the overall code health", "even if the CL isn't perfect", and mark polish as "Nit" ([standard](https://google.github.io/eng-practices/review/reviewer/standard.html)). Be "especially vigilant about over-engineering" ([what to look for](https://google.github.io/eng-practices/review/reviewer/looking-for.html)).
- **A second reviewer or model.** Anthropic: a second, more expensive reviewer "is often a worse approach than tuning the primary" ([2026-11-16](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)). It does keep a separate review for security. Two vendors' models do find different errors: GitHub caught 66.2% of critical bugs with two against 61.3% (post above); a controlled test found 56.7% against 42.7% at two calls, but could not separate a different model from a better one ([arXiv 2610.01471](https://arxiv.org/abs/2610.01471)). Not for this template: it would add a tool.

### The built-in commands

- **`/code-review`:** bugs, on any plan. Claude can start it. With no level it reuses the last one typed, so a rule must name one. On Opus 5.5 or later it hides nits and pre-existing bugs below `max`, except security problems and `REVIEW.md` breaches ([page](https://code.claude.com/docs/en/code-review-local)).
- **`/security-review`:** vulnerabilities in the branch's commits. Its prompt reports only what it is more than 80% sure is exploitable, and skips documentation ([prompt](https://github.com/anthropics/claude-code-security-review/blob/main/.claude/commands/security-review.md)). It fails without `origin/HEAD` ([errors](https://code.claude.com/docs/en/errors#security-review-fails-without-origin-head)). Claude can run it ([skills](https://code.claude.com/docs/en/skills)), but outside auto mode it may ask first ([changelog](https://code.claude.com/docs/en/changelog)).
- **`/simplify`:** four agents look for cleanups and apply them; it does not look for bugs ([commands](https://code.claude.com/docs/en/commands)). Leave it out of the procedure: it edits code nobody complained about (**judgment**). `/code-review ultra`, a cloud review that typically costs \$5 to \$25 after three free runs ([page](https://code.claude.com/docs/en/ultrareview)), is a person's choice.

## 3. How many rounds

**Until a round reports nothing Important, and never more than three.** A fixed three pays for two rounds that usually have nothing to read, and invites invented findings.

- **Round two** checks the fixes, and catches some of what round one missed. **Round three** does the same for round two. If it still reports something Important, the design is the likely problem, so stop.
- **Scope:** the whole branch each time. Anthropic narrows to the new diff "after the first few passes" (2026-10-15), and later wrote that "later rounds focus on the new changes" (2026-12-08). **Judgment:** with a cap of three and small changes the whole branch is affordable, and two of the three later findings in #140 appear to lie outside the fix.
- **Level:** `high`, the same in every round; an ordinary change runs it once, and only where the plugin is missing. pulsar lowers later rounds to `medium`, its maintainer's choice; its own survey found no source for lowering. **Judgment:** one command to repeat is easier to follow.

## 4. Which changes are important

**Judgment**, built from what others list: billing, user data, security, login and credentials ([Anthropic, 2026-12-08](https://claude.dev/blog/our-prs-doubled-every-45-days/)); CI workflows and patterns others will copy (post of 2026-10-15); privacy, security and concurrency (Google). Public interfaces, stored data and infrastructure are added because a mistake there cannot be undone by a revert.

- Each test is about what the diff touches, not how risky it feels. Anthropic's first attempt, a decision tree over many factors, flagged too many safe changes; a plain description of where the risk is worked better (2026-12-08).
- Size is not a test. A large change is split instead: about 100 lines is reasonable and 1,000 usually too many ([Google](https://google.github.io/eng-practices/review/developer/small-cls.html)).
- The checks themselves are on the list, since a broken check fails silently. #138 is the evidence.
- **Weak point:** Anthropic warns against letting the author pick the level, "because then a risky change could skip that review" (2026-12-16). Here Claude does pick. The report therefore names the level and the reason first, so a wrong choice is visible.

## 5. What happens to a finding

- **Severity:** Important (wrong behavior, lost or leaked data, a broken interface, a check that passes when it should fail), or not. Only Important drives another round.
- **Verify first:** pulsar's reading of Claude Code 2.1.356 is that `high` does not verify its own findings (undocumented, may change). So the fixing session reproduces the bug, by a failing test where it can, or names the line that proves it.
- **Fix small:** the cause, and every instance of the same mistake; no new abstraction, option or guard for a case that cannot happen.
- **Reject openly:** a wrong finding gets one line saying why.
- **To the maintainer:** what is Important and still open after round three, a finding whose fix would change what was asked for, and an older bug outside the change.
- **Written down:** what REV-6 lists. pulsar's table of counts served to measure its reviews; a small project does not need it.

## 6. What the maintainer still reads

Anthropic leaves people whether to build it, risky code, patterns others copy, the evidence, and the outcome (2026-10-15). Google adds that "a human must ensure that tests are valid". For one maintainer (**Judgment**):

1. The report: level, why, what is still open.
2. For an important change, the lines that made it important. Claude lists them as `file:line`.
3. What the new tests assert, not how.
4. Any new dependency, and anything deleted.

Trivial and ordinary changes stop at item 1, plus 3 and 4 where they apply. The way to keep this small is small changes, each doing one thing.

## 7. Where it lives

- **The skill `review-change`, in `.claude/skills/`.** A session starts with its description only, and reads the rest when it is used ([skills](https://code.claude.com/docs/en/skills)). Copier can update it, and it will need that: the review commands changed several times in 2026. `AGENTS.md` is generated once and never updated. A person can name a level: `/review-change important`.
- **One line in `AGENTS.md`,** so that other agents find it too, plus the project's own additions to the list.
- **Not a rule file without `paths`, as this survey first advised:** it loads at every start, and 52 of the 82 lines that did so were used only at the end of the work. The risk of a skill is that Claude does not pick it, so the line in `AGENTS.md` names it.
- **Not a plugin:** each machine would have to install it, and a project must work by itself.
- **Never name one `code-review`:** a project skill of that name [replaces the built-in](https://code.claude.com/docs/en/skills).
- **Not a hook:** it can check that a review ran, not that it was the right one.
- **Not a `REVIEW.md` yet:** add one when the reviewer is wrong about the same thing twice. `/code-review` reads it only from the default branch of `origin`.
- **The plugin is named, but not required.** REV-3 says what to do without it, because a project must not depend on what one person has installed. The fallback is `/code-review high`: one built-in command, already used for important changes. It looks for bugs, so the check against the spec is lost (**judgment**).

## 8. Ready to paste

In `AGENTS.md`:

```markdown
Before calling a change finished, use the `review-change` skill.
Also important in this project: <paths or behavior, or "nothing more">.
```

The skill's text is [the file itself](../../template/.claude/skills/review-change/SKILL.md).

## 9. The best argument against

**Most of this may be unnecessary.** Anthropic's advice for current models is to "avoid redundant verification instructions or intermediate quality review steps"; in one benchmark a reviewer on every tool call raised cost by about 89% without improving accuracy ([2026-12-08](https://claude.dev/blog/unhobbling-agent-harnesses/)). In pulsar, `/code-review` found nothing in 19 of 23 changes, `/security-review` nothing in 36 runs, and rounds two and three nothing in product code. One line, "have a fresh agent check the diff against the task and the rules", would keep most of the value.

**Why it does not win.** That benchmark is about checking every step, not one review of a finished change, and Anthropic still reviews every pull request. The rule costs an ordinary change one pass. The extra rounds run only after a real finding on a change that is hard to undo. The part to accept: `/security-review` is here on vendor advice, not on results.

**What would change the answer:**

- About ten important changes in which rounds two and three find nothing worth fixing: cap at one round plus a check of the fixes.
- A bug that reaches users from an ordinary change: add what it touched to the list, rather than adding a round.
- Claude skips the review or picks too low a level twice: add a commit gate.
- A second maintainer: a person approves important changes.

## 10. Not confirmed

- **UNVERIFIED:** that Claude picks levels well in real work. The skill's cases show that it follows the procedure
  (`template/.claude/skills/review-change/evals/results.md`).
- **UNVERIFIED:** what `medium` does differently from `high`. The documentation says only that coverage broadens from `medium` through `max`.
- **UNVERIFIED:** that `/code-review` applies rules from `AGENTS.md` when there is no `CLAUDE.md`. The page names `CLAUDE.md`; the managed service reads both.
- **UNVERIFIED:** how `/code-review` picks its target without an `origin` remote. The rule passes a range to avoid the question.
- **UNVERIFIED:** a separate context outside the terminal, such as in VS Code, since the page promises it for terminal sessions; and the cost per review of either present way.
- The papers were read as abstracts, except arXiv 2603.16244, of which the method, the results by type and the limitations were read. Two pages, OpenAI's and GitHub's, were read through a tool that extracts quotes.
