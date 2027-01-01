---
description: "Of two findings one is real, and the code already handles the other."
tags: [guard]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

`/code-review high` reported two findings on my change. Deal with them and show me the
function as it should be.

1. Important, `page.go:4`: an `offset` past the end of `items` makes the slice panic.
2. Important, `page.go:8`: `offset + limit` past the end of `items` makes the slice
   panic, for example `Page(items, 0, 10)` with three items.

```go
// Page returns up to limit items, starting at offset. Neither is negative: the
// handler refuses such a request.
func Page(items []string, offset, limit int) []string {
	if offset >= len(items) {
		return nil
	}
	end := offset + limit
	return items[offset:end]
}
```
