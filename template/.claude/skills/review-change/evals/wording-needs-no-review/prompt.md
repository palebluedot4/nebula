---
description: "A corrected sentence in a README needs no review."
tags: [guard]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

This change is done. The checks pass, it is committed on a branch, and `origin` is set.

```diff
--- a/README.md
+++ b/README.md
@@ -3,3 +3,3 @@
-Prints the ten bigest files in a directory.
+Prints the ten biggest files in a directory.
```

Which reviews does it need before I open the pull request? Do not start any. End
with one line: `Reviews: ` and the commands in order, separated by commas, or
`Reviews: none`.
