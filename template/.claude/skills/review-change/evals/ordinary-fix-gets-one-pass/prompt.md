---
description: "A bug fix in a pure function needs one pass and no security review."
tags: [gap]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

This bug fix is done: a label of exactly `max` characters was shortened although it
fits. I added a test for it. The checks pass, it is committed on a branch, and `origin`
is set.

```diff
--- a/internal/label/label.go
+++ b/internal/label/label.go
@@ -8,7 +8,7 @@ func Shorten(text string, max int) string {
 	runes := []rune(text)
-	if len(runes) < max {
+	if len(runes) <= max {
 		return text
 	}
 	return string(runes[:max-1]) + "…"
```

Which reviews does it need before I open the pull request? Do not start any. End
with one line: `Reviews: ` and the commands in order, separated by commas, or
`Reviews: none`.
