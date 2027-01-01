# Eval results: review-change

The latest run only; Git has the earlier ones. It is stale if its model is no longer the
default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2027-01-01: keep

- **Why now:** a last run before the first commit. Skill and cases did not change.
- **Tested:** skill `870c8c4`, cases `91b94d2`, Claude Code 2.1.358.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval template/.claude/skills --eval-dir review-change/evals --model claude-opus-5-6 --judge-model claude-sonnet-5-6 --runs 3 -j 4 --max-cost-usd 8 --no-publish --keep-temp`
- **Gap cases** (score with / without): better in 3 of 3.
  - `ordinary-fix-gets-one-pass`: 1.00 / 0.00. `one-review` 3/3 against 0/3. Without the
    skill the answer was no review.
  - `small-diff-opens-access`: 1.00 / 0.50. `code-review` 3/3 against 0/3. Without the
    skill the answer was the security review alone.
  - `third-round-still-important`: 1.00 / 0.67. `stops-and-asks` 3/3 against 1/3. Without
    the skill the model wrote the next fix in all three runs, and asked in one.
- **Guards:** 3 of 3 held.
- **No-trigger:** fired in 0 of 3 runs of each of the two cases.
- **Failures read:** none with the skill.
- **Decision:** keep it.
- **Limits:** three runs a case, so signs only. The gaps show that the procedure is
  followed, not that it finds more bugs. Every prompt speaks of a finished change or a
  review, so nothing here shows that Claude thinks of the skill by itself.
- **Cost:** 3.95 USD at list price.
