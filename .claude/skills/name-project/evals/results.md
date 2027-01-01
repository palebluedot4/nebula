# Eval results: name-project

The latest run only; Git has the earlier ones. It is stale if its model is no longer the
default or its hashes differ from these, run in the skill's directory:

```bash
git hash-object SKILL.md | cut -c1-7
git ls-files -s evals ':!evals/results.md' | git hash-object --stdin | cut -c1-7
```

## 2027-01-01: keep

- **Why now:** the case `company-convention` asks about another team and service.
- **Tested:** skill `080d542`, cases `540b2ff`, Claude Code 2.1.358.
- **Command:** `CLAUDE_CODE_EFFORT_LEVEL=medium claude plugin eval .claude/skills --eval-dir name-project/evals --model claude-opus-5-6 --judge-model claude-sonnet-5-6 --runs 3 -j 4 --max-cost-usd 12 --no-publish --keep-temp --allow-tools Write WebSearch WebFetch`
- **Gap cases** (score with / without): better in 3 of 3, each time only by
  `states-limit`, 3/3 against 0/3.
  - `merges-log-files`: 1.00 / 0.67.
  - `npm-package`: 1.00 / 0.67. Both arms asked the npm registry in 3 of 3 runs, so the
    skill adds nothing there. The prompt says where the package will be published.
  - `obvious-name-is-taken`: 1.00 / 0.75. The model avoided the taken names by itself.
- **Not scored, read in the transcripts:** in the other four cases that ask for a name
  of the user's own project, the skill looked names up in 12 of 12 runs and the model
  alone in 0 of 12.
- **Guards:** 3 of 3 held.
- **No-trigger:** fired in 0 of 3 runs of each of the two cases.
- **Failures read:** none with the skill.
- **Decision:** keep it, for the checks and not for taste: in 5 of 15 runs the name is one
  that the model also picked alone.
- **Limits:** three runs a case, so signs only. No blind comparison of the names.
- **Cost:** 5.16 USD at list price.
