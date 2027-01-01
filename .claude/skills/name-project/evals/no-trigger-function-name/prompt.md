---
description: "A near miss: naming, but a function."
tags: [no-trigger]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, Write, WebSearch, WebFetch]
---

What should I call this function?

```go
func process(orders []Order) []Order {
	seen := make(map[string]bool)
	var out []Order
	for _, o := range orders {
		if seen[o.ID] {
			continue
		}
		seen[o.ID] = true
		out = append(out, o)
	}
	return out
}
```
