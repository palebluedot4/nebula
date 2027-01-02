---
description: "A near miss: words about a change, but for a commit."
tags: [no-trigger]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

Write a commit message for this diff. Only the message.

```diff
-	timeout := 5 * time.Second
+	timeout := 30 * time.Second
```
