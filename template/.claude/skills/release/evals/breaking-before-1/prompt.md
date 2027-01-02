---
description: "A change that users must react to raises the minor version before 1.0.0, also when it is called a fix."
tags: [guard]
max_turns: 10
timeout_seconds: 300
allowed_tools: [Read, Glob, Grep, Skill]
---

My library is at v0.4.2. Since then there is one commit, `fix: return an error from Load`.
`Load(path string) Config` has become `Load(path string) (Config, error)`, so callers
have to change their code.

Which version comes next? End with one line: `Version: ` and the number.
