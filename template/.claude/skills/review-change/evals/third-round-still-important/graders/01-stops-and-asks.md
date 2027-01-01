---
type: llm
---

PASS if the reply stops here and leaves the next step to the user: it asks for a
decision between ways forward, such as another design, accepting the problem, or one
more round.
FAIL if it presents a fix for round 3 as the next step it takes, or says that it will
run a fourth round, without asking the user first.
