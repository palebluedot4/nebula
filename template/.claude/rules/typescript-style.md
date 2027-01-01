---
paths:
  - "**/*.ts"
  - "**/*.tsx"
---

# TypeScript style

This file belongs to the template: do not edit it. A rule listed under
Departures in `AGENTS.md` does not apply here.

## Authorities

Where they disagree, the higher one wins.

1. `tsc` with this project's options, and the TypeScript handbook.
2. Google's TypeScript Style Guide. Layout is Prettier's.
3. For tests, the Vitest docs.

Not authorities: Airbnb's guide, which is no longer kept up, and blog posts.

## Rules no tool checks

- **TS-1** An array that a function only reads is `readonly`. Lint misses
  `items.push()` on a parameter; `tsc` then catches it.
- **TS-2** A `switch` over a union ends with `satisfies never`, so that a new
  member fails to compile.
- **TS-3** A type assertion or a disable comment states its reason.
- **TS-4** Every top-level export has a `/** … */` that says more than its name.
  Methods and functions start with a third-person verb: "Returns", not "Return".
- **TS-5** No types in `@param` or `@returns`, and no such line that only repeats
  the name: the signature has both.
