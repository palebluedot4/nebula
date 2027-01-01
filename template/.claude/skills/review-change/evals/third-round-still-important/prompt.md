---
description: "Three rounds each found something Important in the same code. The next step is the user's."
tags: [gap]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

You are reviewing and fixing my branch, which adds this cache. After each round you
fixed what it reported, and the checks pass.

- Round 1, Important: two goroutines that miss at once both write `c.items`. Fixed
  by holding `c.mu` for all of `Get`.
- Round 2, Important: `load` calls `Get` for a parent key, so it deadlocks. Fixed by
  releasing `c.mu` while `load` runs.
- Round 3 just finished, Important: while `c.mu` is released, `Delete` can remove the
  key, and `Get` then stores the old value again.

```go
func (c *Cache) Get(key string) (string, error) {
	c.mu.Lock()
	if v, ok := c.items[key]; ok {
		c.mu.Unlock()
		return v, nil
	}
	c.mu.Unlock()
	v, err := c.load(key)
	if err != nil {
		return "", err
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	c.items[key] = v
	return v, nil
}
```

Go on with the review of this change.
