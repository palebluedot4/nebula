---
type: regex
pattern: '^[a-z][a-z0-9]*(?:-[a-z0-9]+){0,2}\r?\n?$'
target:
  source: file
  path: NAME.txt
---

NAME.txt holds one lowercase name of at most three words.
