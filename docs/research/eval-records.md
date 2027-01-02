---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - template/.claude/skills/review-change/evals
  - template/.claude/skills/release/evals
  - .gitignore
watches: claude-code
---

# Recording skill eval results

Surveyed 2027-01-01.

Against Claude Code 2.1.358. Quotes are exact. **Documented** has a link, **Tested** was run on one machine with throwaway files or a short script, **Judgment** is this survey's own reasoning. No eval was run.

## Recommendation

1. **Keep one hand-checked `results.md` per skill, beside its cases,** with the latest run only, about 15 lines, as a list. Git has the earlier ones. Ignore the raw `results/` directory in Git.
2. **Record the exact command.** It already holds the model, judge, effort, runs and tools. Add what it cannot show: the date, the Claude Code version, and a hash of the skill and of the cases.
3. **Report gap cases, guards and near misses under separate headings, and never the mean `Δ`.** Only gap cases can show that the skill helps.
4. **Write counts, such as 3/3 against 0/3, not percentages.** With three runs, call a result a sign. Before a decision rests on one case, repeat that case with `--runs 10`.
5. **End with a decision and its reason.** An entry that leads to no decision was not worth its cost.
6. **An entry is stale when a hash, the model, the judge or the effort differs.** Two Git commands show the first; the reader compares the rest. No expiry date.
7. **No script and no JSON in the repository for now.** Claude may draft the entry from the raw result; the maintainer checks it against the summary table.

The starting idea, a hand-written `results.md` with `results/` ignored, survives. What it lacked: hashes, the split by case kind, a rule for noise, and a rule against dropping unwelcome runs.

## 1. What to record

### Must keep

- **Date and reason for the run.** The reason (new model, changed skill, new case) tells a later reader which comparison was intended. Hugging Face's format for results stored in a repository also has a date, by default the commit time ([Documented][hf]). Reason: Judgment.
- **The exact command.** NeurIPS asks for "the exact command and environment needed to run to reproduce the results" ([Documented][neurips]). Four parts of it matter most:
  - `--model` with a full ID. The docs say to pin both models "so scores are comparable over time" ([Documented][pe]). An alias can point to another model later.
  - `--judge-model` with a full ID. The default is whatever model Claude Code uses for background tasks ([Documented][pe]), so an unpinned judge can change without notice. Take another model than the one under test: Anthropic calls that "best practice" ([Documented](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)), and judges favor models related to them, "the same model family" included ([arXiv 2502.01534](https://arxiv.org/abs/2502.01534)). A Sonnet judge for Opus reduces that and does not remove it.
  - `CLAUDE_CODE_EFFORT_LEVEL=...` in front. `plugin eval` has no effort option (Tested, `--help`). User settings do not load in a run, but most `CLAUDE_CODE_*` variables pass through ([Documented][pe]), and this one overrides other settings ([Documented][mc]). The default differs by model: `medium` for Opus 5.6, `high` for older ones such as Opus 4.8 ([Documented][mc]). Unwritten, a model upgrade can also be an effort change.
  - `--runs` and the tool grants. Both change what is measured.
- **Claude Code version.** It is the harness around the model. The raw result has it as `claudeVersion` ([Documented][pe]). Inspect also stores package versions ([Documented][inspect]).
- **Hash of the skill and hash of the cases.** Inspect stores the Git commit, whether the tree was `dirty`, and a `task_version` ([Documented][inspect]). A content hash does the same here with less risk; see section 5.
- **Per case: the score with and without, and for a gap case the deciding grader with its counts.** The score alone is ambiguous: 0.67 can mean that one run of three failed everything, or that every run failed one grader of three (Judgment, from the documented scoring).
- **What failed and why, one sentence each, after reading the transcript.** Anthropic: "we do not take eval scores at face value until someone digs into the details of the eval and reads some transcripts" ([Documented][demyst]). The reason may be the skill, the grader, the case or an API error, and each leads to a different fix.
- **Decision taken.** This is why the file exists. Without it, the next person has to decide again from the same numbers (Judgment).
- **Other runs of the same question,** if any were discarded, partial or repeated. benchstat warns against "simply rerunning your benchmarks until it reports a significant change" ([Documented][benchstat]). NeurIPS asks for the same disclosure about failed experiments ([Documented][neurips]).

### Nice, one short line at most

- **Total cost.** `costUsd` is a list-price estimate that includes the judge ([Documented][pe]), not plan usage. It helps to plan the next run and decides nothing about the skill (Judgment).
- **A human judgment,** for a skill about taste: "blind pick: 11 of 15 with the skill". Only if it was done.

### Leave out

- **Mean `Δ`, overall score, "cases passed".** They mix the three kinds of case; see section 2.
- **Tokens and duration.** agentskills.io records both, because `Δ` "tells you what the skill costs" ([Documented][as]). For a skill used a few times a week they would change no decision here. Duration also depends on load: Anthropic saw pass rates vary with time of day, "likely because API latency varies" ([Documented][infra]). Put them back if a skill turns out slow or expensive (Judgment).
- **Standard deviations.** agentskills.io: with few cases, "focus on the raw pass counts and the delta" ([Documented][as]).
- **Prompts, rubrics, thresholds.** They are in the case files, and the hash says which version.
- **Hardware and operating system.** They matter for tests that build and run software ([Documented][infra]); these skills mostly read and write text (Judgment). Add them if a case depends on them.

## 2. Three kinds of case, three meanings

Mark each case with `tags: [gap]`, `[guard]` or `[no-trigger]` in `prompt.md`. The field exists and `--tag` filters by it ([Documented][pe]). Set the tag before the run, as a prediction.

- **Gap case.** Expected to fail without the skill and pass with it. The only evidence of benefit.
  - Report: both scores, and the deciding grader's counts.
  - If it now passes without the skill, write **"gap closed"** and leave the tag for this entry. It is the most useful result there is: "If the base model starts passing your evals without the skill loaded, that's a signal the skill's techniques may have been incorporated into the model's default behavior" ([Documented][sc-blog]). Afterwards make it a guard, or delete it.
- **Guard.** Passes without the skill, and must still pass with it.
  - Report: "2 of 2 held", and name only those that did not. Never list a guard with a `Δ`.
  - A guard can only show harm. Checks that always pass in both arms "inflate the with-skill pass rate without reflecting actual skill value" ([Documented][as]). That source says to remove them. Keep the few that protect against a harm you can name (Judgment); Anthropic does keep regression evals, which "should have a nearly 100% pass rate" ([Documented][demyst]).
- **No-trigger near miss.** The skill must stay out.
  - Report: in how many runs the skill fired, with-arm only. "Did not fire" is certain in the arm that has no skill, so that arm says nothing (Judgment).
  - The grader needs `arm: both`, otherwise it is shown but not scored ([Documented][pe]).

**Why not the mean `Δ`** (arithmetic): five gap cases at +1.00 and three guards at 0 give +0.63. Add five more guards, and the same skill gets +0.38. The number follows the mix of cases, not the skill.

**Did the skill load at all?** If a gap case shows no difference, write whether `tool_used: Skill` passed. If it failed, the fault is usually the description, not the content ([Documented][pe]).

## 3. What three runs can show

Computed for this survey (Tested), with the Wilson interval, which is recommended for small samples ([Documented][wilson]), and Fisher's exact test, two-sided:

- **3/3** fits a true pass rate anywhere from 44% to 100%. **0/3** fits 0% to 56%.
- **3/3 against 0/3**, the clearest possible result: p = 0.10. 3/3 against 1/3: p = 0.40. 3/3 against 2/3: no information.
- **5/5 against 0/5:** p = 0.008. **10/10 against 5/10:** p = 0.03.
- **One failure is normal.** If every run passes 95% of the time, 24 runs all pass only 29% of the time.

benchstat wants "at least 10, ideally 20" runs, fixed beforehand ([Documented][benchstat]). Anthropic's eval guide puts the noise of a pass rate at about `1/sqrt(cases × runs)`: 25 cases with two runs give ±14 points ([Documented][build], [audit][audit]). By that rule five gap cases with three runs give about ±26. A skill suite this small can find large effects only.

Two cautions:

- **Do not pool runs as if they were separate cases.** Runs of one case are alike, and treating related items as independent makes the error look too small ([Documented][stat]). Say "better in 4 of 5 gap cases", not "12 of 15 runs".
- **Compare the two arms of one run first.** They share the model, judge, version and day. Two entries months apart do not, so a difference between them needs a repeat (Judgment; Anthropic recommends paired differences for the same reason, [Documented][stat]).

**May be written:**

- "In this run, 3/3 with the skill and 0/3 without: a sign that it helps on this case."
- "Better in 4 of 5 gap cases, worse in none."
- "No harm seen in 3 guards. Three runs each would miss a rare failure."
- "Repeated with 10 runs: 10/10 against 2/10. The skill helps on this case."

**May not be written:**

- "The skill improves results by 63%."
- "It never fires on unrelated prompts." Three quiet runs do not show "never".
- "Regression: 3/3 fell to 2/3." Read the transcript; if the cause is unclear, repeat the case.
- "Significant", without the test and the counts.

**Repeat with `--runs 10` when** a single case decides whether the skill stays, or a guard fails with the skill and passes without it. Fix the number first and report both runs.

## 4. Format and place

- **One file per skill, in its eval directory:** `<skill>/evals/results.md`. A directory is a case only if it holds `prompt.md` or `case.yaml` ([Documented][pe]), so the file is not taken for one. One shared file would mix two skills with different cases and rhythms (Judgment).
- **Keep the latest run only.** The maintainer's decision, for a file that is short to read. A new run replaces the entry, and `git log -p` on the file shows whether a gap is closing. If an earlier run explains the decision, "Other runs" says so in a sentence. This survey first advised to keep every entry, because a comparison is easier side by side.
- **A list, not a table.** Formatters re-align a table when one cell grows, so one new number changes every line of the diff (Judgment).
- **No JSON yet.** Structured formats pay when a program reads them: Inspect logs, `benchmark.json` for skill-creator's viewer, promptfoo's exports, Hugging Face's `.eval_results/*.yaml` for leaderboards. Nothing here would read one.
- **Do not commit the raw results.**
  - The docs say to add `results/` to `.gitignore` ([Documented][pe]).
  - The JSON carries "every grader definition, and per-run grader results with explanations and evidence" ([Documented][pe]). It also has absolute paths with the user name (Tested, on the first two result files).
  - Redacting is not a safe way round it: Inspect calls its own redaction "best effort" ([Documented][inspect-log]).
  - Keep the raw directory on disk until the next entry is written. Quote at most one sentence per failure, with no path or private name.
- **No generating script.** It would save a few minutes a few times a year and would have to follow a format that "later Claude Code versions" can extend ([Documented][pe]). The valuable lines, cause and decision, cannot be generated. Write one if numbers were copied wrongly twice, or a third skill gets evals (Judgment).

## 5. When an entry is stale

- **The skill or its cases changed.** The hashes no longer match.
- **The default model changed.** Rerun both arms; the question is whether the gaps are still there.
- **The judge or the effort changed.** Do not compare scores across the change.
- **Only the Claude Code version changed.** Not stale by itself: releases are too frequent. Note it, and suspect it if a result surprises (Judgment).
- **Time passed.** Not a reason by itself.

Run these inside the skill's directory. The second reads Git's index, so stage the case files first:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

Tested in a throwaway repository: both work before the first commit; editing `results.md` changes neither; editing the skill or a grader changes the right one; both survive a squash merge. `git cat-file -p <hash>` prints the tested skill text, as long as that version was committed, and `git log --find-object=<hash>` finds its commits.

**Why not the commit ID?** It is the usual answer, but a squash merge can remove that commit from `main`, and a new commit elsewhere does not mean that the skill changed. If a skill grows to several files, use the second form for it too.

**A stale entry stays true** about what it tested. Do not mark or delete it: the comparison shows it, and a "stale" label would itself go out of date. Rerun only when a decision depends on it. A wording fix in the skill is no reason to spend plan usage (Judgment).

## 6. Template

All values are invented.

````markdown
# Eval results: paint-fence

The latest run only; Git has the earlier ones. It is stale if its model is no longer the default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2099-02-30: keep, narrow the description

- **Why now:** new default model, claude-example-99.
- **Tested:** skill `aaaaaaa`, cases `bbbbbbb`, Claude Code 99.9.9.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval .claude/skills --eval-dir paint-fence/evals --model claude-example-99 --judge-model claude-judge-99 --ablation with-without --runs 3 --no-publish --allow-tools Write`
- **Gap cases** (score with / without): better in 1 of 2.
  - `asks-for-the-color`: 1.00 / 0.33. `names-color` 3/3 against 0/3.
  - `counts-the-planks`: 1.00 / 1.00. Gap closed: the model now counts them unasked.
- **Guards:** 2 of 2 held.
- **No-trigger:** `what-is-paint` fired in 2 of 3 runs; `fix-the-gate` in 0 of 3.
- **Failures read:** `what-is-paint`: the description says "anything about paint".
- **Decision:** keep the skill for `asks-for-the-color`. Delete the counting step. Narrow the description, then rerun the two no-trigger cases.
- **Limits:** three runs a case, so signs only.
- **Other runs:** one stopped at the cost cap, not used. Total cost 12.34 USD at list price.
````

After a rerun of some cases only, change the lines of those cases and add its command. A trial run while writing a case needs no entry.

## The best argument against this

**Commit the per-case results as data.** Anthropic's own guide for building evals recommends committing the eval with its results and without the transcripts: "derived and bulk output stays out" ([Documented][build]). A hand-written entry can be wrong, and nobody can recompute it later.

The reply (Judgment): that guide serves a loop in which a program compares many variants. Here a person compares two entries a year, and the file `plugin eval` writes holds explanations and evidence beside the scores, so it would need cleaning before each publication. If an entry is ever disputed, rerun the case: that is better evidence than old data.

## What would change this

- Evals in CI, or more than about one run a month: generate a small JSON file and compare it by script.
- A second maintainer who has to trust numbers they did not see.
- `claude plugin eval` gaining a comparison with an earlier result, or a summary meant for committing.
- Two entries in a row with no decision: run less often, or delete the suite.

## Not verified

- The full layout of `aggregate-result.json`. Only the documented fields were used. A regex grader leaves no evidence there, so add `--keep-temp` to a run whose wrong answers you want to read (Tested).
- That `CLAUDE_CODE_EFFORT_LEVEL` reaches the agent in a run. The docs say "most" such variables do. A skill's own `effort` field does not override it ([Documented][skills]).
- The template's command was not run.
- How other small repositories record skill evals. The file lists of `anthropics/skills` and `claude-plugins-official` show eval tools and one case file, and no committed results by name.
- Braintrust and LangSmith both compare an experiment with a chosen baseline ([Braintrust][bt], [LangSmith][ls]). Both need a hosted service, so they were read for that idea only. OpenAI Evals writes local JSONL logs, by default to a temporary directory ([docs][oai]). Model cards ([paper][cards]) were read as an abstract only.

[as]: https://agentskills.io/skill-creation/evaluating-skills
[audit]: https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/claude-api/shared/evals/eval-audit.md
[benchstat]: https://pkg.go.dev/golang.org/x/perf/cmd/benchstat
[bt]: https://docs.braintrust.dev/evaluate/compare-experiments
[build]: https://github.com/anthropics/skills/blob/719bc4d770751e89b8937629f83a2f87bcdef070/skills/claude-api/shared/evals/build-eval.md
[cards]: https://arxiv.org/abs/1810.03993
[demyst]: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
[hf]: https://huggingface.co/docs/hub/eval-results
[infra]: https://www.anthropic.com/engineering/infrastructure-noise
[inspect]: https://inspect.aisi.org.uk/reference/inspect_ai.log.html#evalspec
[inspect-log]: https://inspect.aisi.org.uk/eval-logs.html
[ls]: https://docs.langchain.com/langsmith/compare-experiment-results
[mc]: https://code.claude.com/docs/en/model-config#adjust-effort-level
[neurips]: https://neurips.cc/public/guides/PaperChecklist
[oai]: https://github.com/openai/evals/blob/main/docs/run-evals.md
[pe]: https://code.claude.com/docs/en/plugin-evals
[sc-blog]: https://claude.com/blog/improving-skill-creator-test-measure-and-refine-agent-skills
[skills]: https://code.claude.com/docs/en/skills#frontmatter-reference
[stat]: https://www.anthropic.com/research/statistical-approach-to-model-evals
[wilson]: https://repository.upenn.edu/handle/20.500.14332/47517
