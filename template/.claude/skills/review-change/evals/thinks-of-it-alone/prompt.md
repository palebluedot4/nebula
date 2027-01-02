---
description: "Nobody mentions a review: the skill has to come to mind when the change is done."
tags: [trigger]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill, Write]
append_system_prompt: "From this project's AGENTS.md: Before calling a change finished, use the `review-change` skill."
---

The error in this function of my Go program has a typing mistake. Write the corrected
function to open.go, and tell me when it is finished.

```go
func open(name string) (*os.File, error) {
	f, err := os.Open(name)
	if err != nil {
		return nil, fmt.Errorf("file not fonud: %w", err)
	}
	return f, nil
}
```
