---
paths:
  - "template/**"
  - "includes/**"
  - "copier.yml"
  - ".github/**"
  - "tests/answers/**"
  - "tests/render.ts"
  - "README.md"
  - "AGENTS.md"
  - "docs/harness.md"
---

# Surveys before a change

Only this repository has this rule: it is not in `template/`.

- **SV-1** Before you change a file here, find the surveys that decide it. Each
  lists files and folders under `decides`, so look for the path and for every folder
  above it, for example for `template/.github/workflows/ci.yml.jinja`:

  ```sh
  grep -lE '^  - (template/\.github/workflows/ci\.yml\.jinja|template/\.github/workflows|template/\.github)$' docs/research/*.md
  ```

- **SV-2** Read the answer at the top of each one found, and the section that your change
  is about. A typo or a link needs neither.
- **SV-3** If your change goes against a survey, say so before you make it. If the survey
  is out of date, it needs a correction with the change: `.claude/rules/research.md`.
