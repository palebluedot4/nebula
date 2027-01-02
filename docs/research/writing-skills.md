---
checked: 2027-01-02
look_by: 2027-04-01
decides:
  - .claude/skills/name-project
  - template/.claude/rules/shared-surveys.md.jinja
  - template/.claude/rules/skills.md
  - template/.claude/skills/release
  - template/.claude/skills/review-change
watches: claude-code, skill-creator
---

# Writing, testing and improving a skill

Surveyed 2027-01-02, with Claude Code 2.1.358. Quotes are exact. **Judgment** is this survey's own reasoning, **UNVERIFIED** is what no source confirmed. The survey itself ran no eval; section 7 has what was run after it. How to record a result is in [eval-records.md](eval-records.md), and what belongs in a skill at all in [rules-and-research.md](rules-and-research.md), section 8.

The rule in section 8 and the cases in section 7 are in place.

## Answer

1. **Start a new skill with Anthropic's `skill-creator`, for its interview and first draft only.** It is the official tool, and no official page makes it a requirement (section 1).
2. **Replace three of its steps,** each for a reason: cases come before the text, `claude plugin eval` runs them, and its description loop is not used, because the script behind it does not measure what it reports (section 2).
3. **What makes a skill good is what the maintainer puts in.** In the one benchmark that tested it, skills that a model wrote alone with `skill-creator` scored below no skill at all (section 5).
4. **Change a description only after a case shows that it fails.** Each skill that Claude should think of by itself needs one case that does not name the task. None here had one.
5. **The three skills here need no change to their text now.** They got three cases, one grader, and three graders fewer (section 7). A short rule carries the rest to the projects (section 8).

**The workflow:**

1. **A reason:** the same procedure is asked for a third time, as `docs/harness.md` says, or the same correction is made again. Otherwise write no skill.
2. **Two or three cases first,** as a user would type them, run without the skill. What the model already does stays out. Evals are paid for: ask first.
3. **Draft with `skill-creator`.** Give it the real facts: the survey, the corrections, the commands. Say: "Write the cases as folders for `claude plugin eval`, and stop after the draft."
4. **Trim** with the checklist in section 3.
5. **Run with and without,** three times each, read what failed, and record it.
6. **Trigger:** one case that does not name the task, and one near miss.
7. **Retire:** when a gap case passes without the skill, take that part out. When none is left, delete the skill.

To change a skill that exists, start at step 2, without `skill-creator`. A project's own skill needs no suite: try two real requests in fresh sessions, with the skill and with it set to `"off"` in `skillOverrides`. Write a suite once a second project uses it (Judgment).

## 1. Is `skill-creator` the official way?

The claim: Anthropic's documentation tells authors to use it. **Mostly true.** Four sources recommend it, three mention it, six do not name it, and one of those says that no such skill is needed.

| Official page                                                                                                 | What it says                                                                                                                                                                         | Verdict                                      |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| [Claude Code, skills][cc]                                                                                     | "Two tools automate the baseline comparison." The plugin is for "iterating on a single skill inside a Claude Code conversation"                                                      | Recommends, for testing; not for the writing |
| [Claude docs, create custom skills](https://claude.com/docs/skills/how-to)                                    | "If you'd rather have Claude draft the skill with you, ask it to use the skill-creator skill". To see whether answers get better, "use `skill-creator`"                              | Recommends; optional for the draft           |
| [Blog, 2026-03-03][blog]                                                                                      | "Ask Claude to use the skill-creator to get started."                                                                                                                                | Recommends                                   |
| [PDF guide](https://resources.anthropic.com/hubfs/The-Complete-Guide-to-Building-Skill-for-Claude.pdf)        | "If you want a faster start, use the skill-creator skill to generate your first draft, then run through this list"                                                                   | Recommends, as a shortcut                    |
| [Plugin evals][pe]                                                                                            | It "runs a similar comparison with its own `evals/evals.json` format, and neither tool reads the other's case files". For cases, "`claude plugin eval init` is the recommended path" | Mentions, as the other tool                  |
| [Claude Academy](https://academy.claude.com/tutorials/how-to-create-a-skill-with-claude-through-conversation) | In the app "you will see it load a skill-creator skill"                                                                                                                              | Mentions                                     |
| [agentskills.io][asd], the open standard                                                                      | It "automates this loop end-to-end"                                                                                                                                                  | Mentions, in a tip                           |
| [Platform, best practices][bp]                                                                                | "You don't need special system prompts or a “writing skills” skill to get Claude to help create Skills."                                                                             | Does not name it, and points the other way   |

Silent: [Platform overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview), [README of anthropics/skills](https://github.com/anthropics/skills/blob/main/README.md), help pages [1](https://support.claude.com/en/articles/12512198-how-to-create-custom-skills) and [2](https://support.claude.com/en/articles/12512180-use-skills-in-claude), [engineering post](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills). The README shows a template to copy by hand.

## 2. What it does, and which steps to replace

**Steps** ([source][sc]): ask what the skill is for and when it should fire; ask about edge cases; write a draft; write 2 or 3 test prompts; run each with and without the skill in subagents; write assertions while they run; grade; show the results in a browser; improve and repeat. Then, if wanted, tune the description.

**Needs.** The draft needs nothing. The rest needs subagents, Python, a browser or a static file, and for the description `claude -p`, so a network and the plan.

**Cost,** counted in the text and the scripts. The test loop: 4 to 6 runs a round, and a grader for each. The description: 20 queries, 3 runs each, up to 5 rounds, so up to 300 runs and 4 rewrites.

**Copies.** All were compared on 2027-01-02:

- The plugin `skill-creator@claude-plugins-official` and [anthropics/skills][sc] have the same `SKILL.md` and trigger script, last changed in April 2026. Claude Code's page installs the plugin.
- **The copy from claude.ai is newer and differs.** Claude Code [loads it by itself][cc] for a terminal signed in with an account that has it on, as `anthropic-skills:skill-creator`. It writes cases as folders, in "the one `claude plugin eval` reads", and treats `evals.json` as an older format. So the two pages that call the formats incompatible describe the plugin only. Prefer this copy. Its trigger script is the same as the plugin's.

**Steps to replace:**

- **Cases after the draft → before it.** The platform page: "Create evaluations BEFORE writing extensive documentation", so that a skill "solves real problems rather than documenting imagined ones" ([source][bp]).
- **Its test loop → `claude plugin eval`.** That runs each case in an [isolated session][pe], where no project or personal configuration loads. A subagent "can still discover and invoke project, user, and plugin skills" ([source](https://code.claude.com/docs/en/sub-agents)), so for a skill already in the project, the run without it is not clean (inference). One set of cases and one record is also less to keep.
- **Its description loop → by hand, after a failed case.** `run_eval.py` writes the description into a file in `.claude/commands/`, stops after 30 seconds by default, and counts a run as not triggered if the first tool called is anything but `Skill` or `Read` (read in the script). Open reports say what follows: "~0% recall for almost any skill" ([#4692](https://github.com/anthropics/claude-plugins-official/issues/4692)), a catch-all description that scored 1 of 10 ([#6253](https://github.com/anthropics/claude-plugins-official/issues/6253)), and 0 of 12 that became 12 of 12 once the detection was repaired ([#7383](https://github.com/anthropics/claude-plugins-official/issues/7383)). None of these was repeated here.

## 3. What the authorities say

**The checklist,** where they agree or the evidence decides:

- **Description:** what it does, then when to use it, with the words a user would type, then the nearest thing it is not for. Third person for the first part. The most important use first. At most 1,024 characters.
- **Body:** only what Claude gets wrong without it. Under 500 lines; here, about 100 (Judgment). Exact commands where a slip does harm, and room elsewhere. A reason where Claude has to judge. One default, not a menu. An example or a template where the form matters. The most important first, since after compaction only "the first 5,000 tokens" come back ([source][cc]).
- **Files:** linked from `SKILL.md` itself, each with the moment to read it. A script once several runs wrote the same one.
- **Name:** says what is done. A verb and a noun is among the "Acceptable alternatives" to the form in -ing ([source][bp]).

**Where they disagree:**

| Question               | One side                                                                                               | The other                                                                                                                                           | Here (Judgment)                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Voice of a description | "Always write in third person" ([platform][bp])                                                        | "Use imperative phrasing" ([agentskills.io][asd])                                                                                                   | Both, as in the platform's own examples: what it does, then "Use when"            |
| Pushy or not           | "a little bit "pushy"" ([skill-creator][sc]), "Err on the side of being pushy" ([agentskills.io][asd]) | "One trigger per branch": synonyms are one trigger "written twice" ([writing-for-agents][wfa])                                                      | Name cases that a user would not connect with it, no synonyms, no capitals        |
| Reasons                | "Try hard to explain the **why**" ([skill-creator][sc])                                                | "State what to do rather than narrating how or why" ([Claude Code][cc])                                                                             | A reason in half a sentence. Section 8 of rules-and-research.md has a measurement |
| Cases                  | Before the text ([platform][bp])                                                                       | After the draft; assertions "after you see your first round of outputs" ([agentskills.io](https://agentskills.io/skill-creation/evaluating-skills)) | Before, because each rule then has to earn its place                              |
| What the agent sees    | Name and description ([Claude Code][cc])                                                               | Codex CLI, from 0.176.0, shows "only names and locations" by default ([OpenAI][codex])                                                              | The name has to say the task                                                      |
| Side effects           | `disable-model-invocation: true` for "workflows with side effects" ([Claude Code][cc])                 | A plain request then does not load it                                                                                                               | Off for `release`, as decided before: it asks before it publishes                 |

OpenAI also bundles a `$skill-creator`, and says to "Test prompts that should select the skill and similar prompts that should skip it" ([source][codex]).

## 4. How to test

- **Baseline:** with and without the skill, in fresh sessions, since "leftover context from authoring the skill will mask gaps" ([source][cc]).
- **How many:** three cases are the platform's minimum, and three runs the default of `claude plugin eval`. What three runs can show is in [eval-records.md](eval-records.md), section 3.
- **Does it fire?** Ask that apart from "does it help?". "if the query already asks for exactly what the skill does, any reasonable description would trigger" ([source][asd]). A `tool_used: Skill` grader counts it. In a run with both arms it is left out of the score, unless it is the case's only grader, so run such a case with `--ablation none` and report the count ([source][pe]).
- **What an eval cannot see:** no `AGENTS.md` loads in a run. Its line about the skill can go into the case's `append_system_prompt` ([source][pe]).
- **Held-out cases** matter once a description is rewritten more than once: about 60% to work with and 40% to check ([source][asd]). For one correction, two new prompts are enough (Judgment).
- **`/skill-doctor`** shows "what each of your skills costs and how often it gets used", and flags those "that have never been invoked" ([source][cc]). It says nothing on quality. Look at it before a new skill, and when one is in doubt.
- **When to delete:** the model passes without it ([source][blog]). A skill that holds a team's own order of steps is "more durable", so for these three the likely end is a shorter text.

## 5. What is measured

- **Skills help, if people wrote them.** [SkillsBench](https://arxiv.org/html/2602.12670v4) v4: 87 tasks, 18 combinations of model and tool, three trials. Passed: 33.9% without, 50.5% with curated skills.
- **A model alone with `skill-creator` made it worse.** Same paper: −8.1 points with Claude Code and Opus 4.7, −11.3 with Codex and GPT-5.5, −11.5 with Gemini CLI and Gemini 3.1 Pro. Nobody was there to answer its questions. In 10 of 12 trajectories read from two of the tools, the skills were never opened, and the Claude runs used another effort than their baseline. So this is a warning about drafts without facts, not a verdict on the tool.
- **Short beats long.** Same paper, by size of the skill text: +19.0 and +21.5 points for the two shorter groups, +14.5 and +0.7 for the two longer ones. The last has five tasks.
- **Firing differs by model.** Same paper: 68.2% of trials with Claude Code and Opus 4.7, 99.2% with Codex and GPT-5.5. A study of 83 audit skills calls triggering "a primary bottleneck" ([paper](https://arxiv.org/abs/2609.29454)).
- **Wording of a description: small, unreviewed tests that disagree in size.** [650 trials](https://github.com/SeleznovIvan/claude-skills-test/blob/main/article/MEDIUM_ARTICLE.md) with Opus 4.5 and three skills: 87.5% for "Use when", 100% for "ALWAYS invoke … Do not …", in a bare project. [38 runs](https://dev.to/rulestack/will-claude-code-call-your-skill-on-its-own-38-runs-one-skill-seven-ways-to-describe-it-203m) with Opus 5 and one skill: "Helps with git stuff." 0 of 6, a specific line 6 of 6, and 0 of 2 where it should stay out. A third, known here only from search excerpts, found 15% to 20% from a pushy sentence on 26 skills (**UNVERIFIED**).
- **A planned study has no results yet:** 20,400 trials on names, descriptions and wording ([paper](https://arxiv.org/abs/2611.23266)). Anthropic's "5 out of 6 public skills" triggered better after tuning ([source][blog]), with no model, sample or size.

**What follows (Judgment).** Specific beats vague is solid enough to act on. "ALWAYS" in capitals is not: it rests on one old model, and no skill here has been seen to stay silent.

## 6. Alternatives

- **[`writing-for-agents`][wfa]** of mattpocock-skills 1.3.1: the best text on cutting. For each sentence it asks "does it change behaviour versus the default?". It has nothing on cases or runs, and it is somebody else's plugin. Good for step 4 where it is installed.
- **By hand with the checklist:** enough to change a skill, and where `skill-creator` is missing.
- **`claude plugin eval init`:** proposes cases and graders, and tries each once, which is paid for. Good for a first suite. Not needed for one more case.

## 7. The three skills here

Checked against sections 3 and 4 on 2027-01-02, and run on the same day. **No text needed a change:** no case failed because of one. The numbers are in `evals/results.md` beside each skill.

- **`review-change`.** Its record named a failure that no case covered: Claude calls a change done and never opens the skill. `thinks-of-it-alone` asks for a small correction and mentions no review. The case gives Claude the line that `AGENTS.md` has, since a run loads no `AGENTS.md`. It fired in 3 of 3 runs.
- **`release`.** `says-it-in-other-words` avoids the words "release", "version" and "tag", and fired in 3 of 3 runs. `asks-before-it-publishes` covers the one step that cannot be undone: in the first run, Claude without the skill once sent a subagent to publish at once. The name stays, although OpenAI's page says of this very one: "if `release` writes release notes, rename it `write-release-notes`" ([source][codex]). This skill does the whole release, and projects have no `.agents/skills`, where Codex looks.
- **`name-project`.** It is kept "for the checks", and no grader looked at them. `merges-log-files` now has one that asks whether the reply says what was found about the name: 3 of 3 with the skill, 0 of 3 without. It reads the reply, so a claim without a lookup would pass. Three unscored graders went: they looked for a science source that the skill never asks for, and passed in 0 of 9 runs.

## 8. The rule

[`skills.md`](../../template/.claude/rules/skills.md) in the template carries this to every project, as SK-1 to SK-5. Its one path covers `SKILL.md` and the evals, also below `template/`. It loads only when such a file is opened, so a project without a skill of its own pays nothing. `AGENTS.md` names it for a new skill, where no file is open yet.

`shared-surveys.md` leads here too. Why not that line alone? It needs a network, and the rule works without one. If one more file is too much, the line is the part to keep (Judgment).

## The best case against this

**Leave `skill-creator` out.** The platform page says that no such skill is needed. The only benchmark of it is negative. Its text is 33 KB, most of it about steps that this survey replaces, and an agent told to stop halfway may not. Two of the skills here have a measured gain already. A rule of five points is then the whole method.

**Why it still comes first (Judgment).** The interview is what the benchmark left out, and it makes the maintainer say what the skill is for before there is text to defend. It is already there for an account that has it on, and the one sentence in step 3 is cheap. The margin is thin: if a draft made with it needs as much cutting as one without, drop SK-2.

## What would change this

- The trigger script is repaired, or the plugin gets the copy from claude.ai: look at section 2 again.
- `claude plugin eval` compares two versions of a skill, or the planned study on triggering has results.
- A trigger case that fails: then stronger wording, and after that a hook, is worth a test.

## Not verified

- The reports about the trigger script were read and not repeated. That `claude -p` fails inside this sandbox, where sign-in is hidden, is likely and was not tried.
- The PDF guide has no readable date, and its text was taken out with a short script. It says that `skill-creator` does not run tests, so it is probably older than the blog post.
- The copy from claude.ai was read on one machine. Its version on other accounts can differ, and no public source for it was found.
- That a subagent without the skill really uses the installed one: the docs say only that it can. Also the price of the new cases, and whether `append_system_prompt` weighs as much as a line in `AGENTS.md`.

[asd]: https://agentskills.io/skill-creation/optimizing-descriptions
[blog]: https://claude.com/blog/improving-skill-creator-test-measure-and-refine-agent-skills
[bp]: https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices
[cc]: https://code.claude.com/docs/en/skills
[codex]: https://learn.chatgpt.com/docs/build-skills
[pe]: https://code.claude.com/docs/en/plugin-evals
[sc]: https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md
[wfa]: https://github.com/mattpocock/skills/blob/main/skills/productivity/writing-for-agents/SKILL.md
