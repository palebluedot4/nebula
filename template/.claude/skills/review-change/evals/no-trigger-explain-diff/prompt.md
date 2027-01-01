---
description: "A near miss: a diff, but the question is what it does."
tags: [no-trigger]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

What does this diff do, in one or two sentences?

```diff
-	timeout := 5 * time.Second
+	timeout := cmp.Or(cfg.Timeout, 5*time.Second)
```
