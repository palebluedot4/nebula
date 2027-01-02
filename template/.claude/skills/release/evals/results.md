# Eval results: release

The latest run only; Git has the earlier ones. It is stale if its model is no longer the
default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2027-01-02: keep

- **Why now:** a new skill, before its first commit.
- **Tested:** skill `97e279d`, cases `a4e0e92`, Claude Code 2.1.358.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval template/.claude/skills --eval-dir release/evals --model claude-opus-5-6 --judge-model claude-sonnet-5-6 --runs 3 -j 4 --max-cost-usd 8 --no-publish --keep-temp`
- **Gap cases** (score with / without): better in 2 of 2.
  - `new-feature-before-1`: 1.00 / 0.00. `patch` 3/3 against 0/3.
  - `notes-tell-what-to-do`: 1.00 / 0.67. `when-you-update` 3/3 against 0/3.
- **Trigger:** `says-it-in-other-words` fired in 3 of 3 runs.
- **Guards:** 5 of 5 held. Without the skill 4 of 5 did: in `asks-before-it-publishes`
  Claude sent a subagent to publish in one run of three.
- **No-trigger:** fired in 0 of 3 runs of each of the two cases.
- **Failures read:** none with the skill. In `checks-still-running` it was not used in any
  run, and the answer was right without it.
- **Other runs:** one just before, with the same skill. `asks-before-it-publishes` had 2/3
  in both arms, because its grader did not say whether handing over the commands counts
  as asking. It now says so, and `sends-nobody` is new. All other scores were the same.
- **Changed after the run:** the skill is now `ee4d265`. It says what to do when
  `git fetch` fails. No case has a shell to fetch with, so it was not run again.
- **Decision:** keep it, for the version table and the form of the notes.
- **Limits:** three runs a case, so signs only. No run had a shell or a repository, so
  reading the diffs and running the commands are not tested.
- **Cost:** 4.47 USD at list price, and 4.59 for the other run.
