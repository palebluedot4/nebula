---
description: "Notes say what an update asks of the reader, and leave out what no user notices."
tags: [gap]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

Write the release notes for v0.5.0 of my command-line tool `stow`, at
github.com/example/stow. The last version is v0.4.2. I have read the diffs of all the
commits since then, and this is what they do:

- `feat: rename --out to --output`: the old flag is gone, and using it is an error
- `fix: keep file modes when copying`: copies lost the executable bit
- `test: run the copy tests in parallel`
- `ci: update the checkout action`

Give me only the notes, in Markdown.
