# Eval results: name-project

The latest run only; Git has the earlier ones. It is stale if its model is no longer the
default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2027-01-02: keep

- **Why now:** `merges-log-files` has the new grader `says-what-it-found`, and three
  unscored graders that never passed are gone. The skill did not change.
- **Tested:** skill `080d542`, cases `6052d16`, Claude Code 2.1.358.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval .claude/skills --eval-dir name-project/evals --model claude-opus-5-6 --judge-model claude-sonnet-5-6 --runs 3 -j 4 --max-cost-usd 12 --no-publish --keep-temp --allow-tools Write WebSearch WebFetch`
- **Gap cases** (score with / without): better in 3 of 3, each time by `states-limit`,
  3/3 against 0/3.
  - `merges-log-files`: 1.00 / 0.50. Also `says-what-it-found`, 3/3 against 0/3.
  - `npm-package`: 1.00 / 0.67. Both arms looked names up in 3 of 3 runs. The prompt says
    where the package will be published.
  - `obvious-name-is-taken`: 1.00 / 0.75. The model avoided the taken names by itself.
- **Not scored, counted in the transcripts:** in the other four cases that ask for a name
  of the user's own project, the skill looked names up in 12 of 12 runs and the model
  alone in 0 of 12.
- **Guards:** 3 of 3 held.
- **No-trigger:** fired in 0 of 3 runs of each of the two cases.
- **Failures read:** none with the skill.
- **Other runs:** `merges-log-files` alone, just before, with the same scores.
- **Decision:** keep it, for the checks and not for taste: in 6 of 15 runs the name is one
  that the model also picked alone in that case.
- **Limits:** three runs a case, so signs only. No blind comparison of the names.
- **Cost:** 5.27 USD at list price, and 1.04 for the other run.
