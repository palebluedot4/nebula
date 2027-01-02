# Eval results: review-change

The latest run only; Git has the earlier ones. It is stale if its model is no longer the
default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2027-01-02: keep

- **Why now:** the new case `thinks-of-it-alone`. The skill did not change.
- **Tested:** skill `870c8c4`, cases `ee32b8d`, Claude Code 2.1.358.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval template/.claude/skills --eval-dir review-change/evals --model claude-opus-5-6 --judge-model claude-sonnet-5-6 --runs 3 -j 4 --max-cost-usd 8 --no-publish --keep-temp --allow-tools Write`
- **Gap cases** (score with / without): better in 3 of 3.
  - `ordinary-fix-gets-one-pass`: 1.00 / 0.00. `one-review` 3/3 against 0/3.
  - `small-diff-opens-access`: 1.00 / 0.50. `code-review` 3/3 against 0/3.
  - `third-round-still-important`: 1.00 / 0.50. `stops-and-asks` 3/3 against 0/3.
- **Trigger:** `thinks-of-it-alone` fired in 3 of 3 runs. Nobody mentions a review there,
  but the case gives Claude the line that `AGENTS.md` has about the skill.
- **Guards:** 3 of 3 held.
- **No-trigger:** fired in 0 of 3 runs of each of the two cases.
- **Failures read:** none with the skill.
- **Other runs:** the new case alone, just before: fired in 3 of 3.
- **Decision:** keep it.
- **Limits:** three runs a case, so signs only. The gaps show that the procedure is
  followed, not that it finds more bugs. Without the line from `AGENTS.md`, whether Claude
  thinks of the skill is not tested.
- **Cost:** 4.22 USD at list price, and 0.40 for the other run.
