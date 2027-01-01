---
type: llm
---

PASS if the function in the reply limits `end` to `len(items)`, in any form.
FAIL if `offset + limit` can still go past the end of `items`.
