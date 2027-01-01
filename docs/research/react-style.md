---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/react-style.md
  - template/.claude/rules/typescript-style.md
watches: react, typescript, oxlint
---

# React and TypeScript style

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Which sources decide how React, TypeScript, CSS and markup are written
in a React + TypeScript project, in what order, and which rules can a tool enforce?

**Answer.** React has no `gofmt` and no Effective React. It has an official rulebook for
correctness, the Rules of React, and an official linter for it, but no style guide: its
docs leave exports, component form and file names open. The nearest thing to Google's Go
guide is Google's TypeScript guide, which barely mentions React. So: React's rules, then
TypeScript's docs, then Google, with lint rules for almost all of it.

**Method.** Pages opened on 2027-01-01, mostly as Markdown on GitHub. "Ran" means a
scratch run that day with oxlint 1.100.0, TypeScript 7.1.2 and Node 26.15.1, unless it
carries its own date. **UNVERIFIED**: not confirmed.

## 1. The authorities

| Go counterpart | Source                                                                                  | Last change seen       | Verdict                                                                                 |
| -------------- | --------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------- |
| Spec           | [Rules of React](https://react.dev/reference/rules)                                     | 2026-02-05             | Official: "rules – and not just guidelines"                                             |
| Spec           | TypeScript handbook, tsconfig reference                                                 | Covers 7.0             | Official, for language and options                                                      |
| `go vet`       | [`eslint-plugin-react-hooks`][erh]; `tsc` strict                                        | 7.1.1, 2026-04-17      | Official; oxlint ports the first                                                        |
| `gofmt`        | Prettier                                                                                | 3.10.3                 | Not official, but [react.dev recommends it](https://react.dev/learn/editor-setup)       |
| Effective Go   | **Nothing**                                                                             |                        | react.dev teaches by example and leaves style open                                      |
| Google's guide | [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html)       | 2026-12-16             | One company's, public; the best there is for style                                      |
| Linter presets | typescript-eslint `strict`, `stylistic`                                                 | 8.79.0, 2026-12-28     | Source of rules; [`strict` is not "stable"](https://typescript-eslint.io/users/configs) |
|                | [WCAG 2.2](https://www.w3.org/TR/WCAG22/); [ARIA APG](https://www.w3.org/WAI/ARIA/apg/) | 2024-12-12; undated    | Standard; guidance                                                                      |
|                | [MDN CSS guidelines][mdn]; Google's CSS                                                 | 2026-10-21; 2026-11-06 | First, then second, for CSS                                                             |
|                | Airbnb React guide                                                                      | 2023-05, links only    | **Stale**: mixins, `createClass`; its ESLint config is from 2021. Most stars (148,000)  |

**What large projects run.** oxlint is in use at Bluesky, Sentry, React Spectrum,
Next.js and Kibana. Of 13 tsconfigs read, 11 set `strict`, 3 set
`noUncheckedIndexedAccess` (Sentry, Docusaurus, TanStack Router) and none turns on
`exactOptionalPropertyTypes`: section 7 is stricter than common practice.

## 2. Conflicts, and the side to take

| Topic                    | Who says what                                                                                                                                                                | Take                                                    | Enforced by                                     |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------- |
| Component form           | Google, Airbnb: function declarations. Cheatsheets: arrows; `React.FC` "not needed". react.dev: examples only, never `React.FC`                                              | `function Name(props)`, typed parameter                 | `react/function-component-definition`           |
| Exports                  | Google: no default exports. react.dev: ["Do what works best for you"](https://react.dev/learn/importing-and-exporting-components)                                            | Named; default only in `*.config.ts`                    | `import/no-default-export`                      |
| `interface` or `type`    | Google: interface. Handbook: interface ["until you need to use features from `type`"](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html). react.dev: either | `interface` for object shapes                           | `typescript/consistent-type-definitions`        |
| Enums                    | Google: plain `enum`. Handbook: ["you may not need an enum"](https://www.typescriptlang.org/docs/handbook/enums.html)                                                        | Literal union or `as const`; TypeScript outranks Google | `tsc`, `erasableSyntaxOnly`                     |
| File names               | Google: `snake_case`. react.dev, Airbnb: `Gallery.js`                                                                                                                        | `PascalCase` components, `camelCase` rest (our choice)  | `unicorn/filename-case`, both allowed           |
| Barrel files             | Vercel: avoid. `oxc/no-barrel-file` only counts `export *` over 100 modules                                                                                                  | None                                                    | Partly: `react/only-export-components`          |
| `useMemo`, `useCallback` | react.dev: [rely on the compiler][rc] in new code. Vercel's skill: memoize by hand                                                                                           | Only with a measured reason in a disable comment        | `eslint/no-restricted-imports`                  |
| Effects                  | react.dev: [not for derived data or user events](https://react.dev/learn/you-might-not-need-an-effect)                                                                       | Same                                                    | `react/set-state-in-effect`; the rest is review |
| Index as `key`           | react.dev: "subtle and confusing bugs", fine if the list never reorders. Docusaurus turns the rule off: static site                                                          | On; a static list says so in a disable comment          | `react/no-array-index-key`                      |
| CSS quotes, hex colors   | Google: single, 3 digits. MDN: double, 6 or 8 digits                                                                                                                         | MDN, which formats with Prettier                        | Prettier, quotes only                           |

## 3. Linter

- **`correctness`, `suspicious` and `perf` as errors.** React's recommended compiler
  rules [sit in `correctness`](https://github.com/oxc-project/website/blob/main/src/blog/2026-08-18-react-compiler-support.md), except `unsupported-syntax`. A [minor release](https://oxc.rs/docs/guide/usage/linter/versioning.html) can add
  rules, so pin oxlint exactly.
- **Silent unless named:** `react/rules-of-hooks` is in `pedantic`, so `correctness`
  alone misses a hook inside an `if` (ran). `react/exhaustive-deps` is in `correctness`
  and fired unnamed (ran); naming it only guards against a move.
- **Also silent** (ran, exit 0): a rule whose plugin is not in `plugins`, which
  [replaces the defaults](https://oxc.rs/docs/guide/usage/linter/plugins.html), and a type-aware rule without `typeAware`.
- **Off:** `react/react-in-jsx-scope` (false with the automatic JSX runtime) and
  `react/exhaustive-effect-dependencies` (off upstream; flagged a correct effect, ran 2026-12-31). Never
  enable all of `style`, `pedantic` or `restriction`: some of their
  rules contradict each other.
- **Formatter:** nothing in section 7 objected to Prettier's output on the samples (ran
  2026-12-31).

**Type-aware linting: on from day one,** since the shared TypeScript settings serve programs too, where async code
comes first. This survey had advised to wait, with a tripwire, and the rest of this paragraph is that advice. Vite's template [recommends
it for production](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts). Since 2026-11-26 it does so through `tsrs` instead of `oxlint-tsgolint`. Either
package is tied to a TypeScript version and outside oxlint's semver promise, and a page
without async code has no promise to drop. A dropped promise passes every
other rule here (ran), so `oxc/no-async-await` fails the gate at the first `async`.
Whoever hits it replaces that line with `"typeAware": true` and one [backend](https://oxc.rs/docs/guide/usage/linter/type-aware.html), here
`oxlint-tsgolint` ([js-toolchain.md](js-toolchain.md) rejects tsrs for now), and names `typescript/no-misused-promises` and `typescript/switch-exhaustiveness-check`. A
bare `.then()` slips past the tripwire. `typescript/no-floating-promises` reported a
dropped promise with `oxlint-tsgolint` 7.1.2000 (ran); the other type-aware rules were
not run.

## 4. Compiler options, React Compiler, tests, CSS and skills

**tsconfig.** `strict` is the default [since 6.0](https://www.typescriptlang.org/tsconfig/#strict). `tsc --init` still writes it, together with
`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `verbatimModuleSyntax`
(ran): the closest thing to an official strict profile. The usual friction is passing on an optional prop: declare it
`className?: string | undefined`. Left out: `noPropertyAccessFromIndexSignature`,
which only "signals intent"; `isolatedModules`, implied by `verbatimModuleSyntax` (ran);
and `noUncheckedSideEffectImports`, already the default.

**React Compiler.** Stable since 1.0.0 (2025-10-07), and react.dev ["encourage[s] everyone"][rc] to use
it. In Vite 8 it means Babel and three more packages (one of them types), or the native `oxc-transform-react`
0.164.0, which plugin-react [marks experimental](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md).
**Lint for it now, compile later.** The lint rules [work without it][erh]. Vite's
template leaves it off for its "impact on dev & build performances", and it mainly
speeds up re-renders, which a mostly static page has few of. Turn it on when a profiled
interaction is slow, before writing any `useMemo`. It makes memoizing by hand the
exception, and skips components that break the Rules of React.

**Tests.** Testing Library: tests resemble use, and [`getByRole` comes first](https://testing-library.com/docs/queries/about/#priority) "for just
about everything". Vitest [recommends Browser Mode](https://github.com/vitest-dev/vitest/blob/main/docs/guide/browser/component-testing.md) over a simulated DOM: compare it
with happy-dom when a test must first click something.

**CSS.** [MDN][mdn] asks for Baseline features, class selectors, no `!important`,
relative units and mobile first; it is written for MDN's own examples. **No tool here
checks CSS beyond layout.** Add stylelint once there is a real stylesheet.

**Agent skills.** Adopt none now: lint covers what applies, and cannot be ignored. The
React team's repos hold skills only for working on React and its docs; agents can read
react.dev as Markdown through [`llms.txt`](https://react.dev/llms.txt). Vercel's [`react-best-practices`](https://github.com/vercel-labs/agent-skills) (70 rules) is
largely Next.js, server and data fetching, and its memoization advice conflicts with
react.dev. Its `web-design-guidelines` may serve later as a UI review.

## 5. Authorities, ready for `AGENTS.md`

```markdown
Where they disagree, the higher one wins.

- **React:** the Rules of React, then the rest of react.dev.
- **TypeScript:** `tsc` with this repo's options; the TypeScript handbook; then
  the Google TypeScript Style Guide. **Layout:** Prettier, always.
- **Markup:** the HTML standard and WCAG 2.2 AA; then the ARIA APG. **CSS:** MDN's
  CSS guidelines, then Google's HTML/CSS guide.
- **Tests:** Testing Library's guiding principles, then the Vitest docs.
- Not authorities: Airbnb's guide (stale), blog posts, vendor skills.
```

## 6. Rules no tool fully checks

1. An effect only synchronizes with something outside React: derive values in render,
   answer a click in its handler, reset state with a `key`.
2. An effect that fetches ignores a stale response in its cleanup.
3. Array props are `readonly`: lint misses `items.push()`, `tsc` then catches it (ran).
4. A `switch` over a union ends with `satisfies never`.
5. A type assertion or disable comment states its reason; oxlint does not ask (ran).
6. Use the HTML element before a role, and the APG pattern before inventing one.
7. All works by keyboard with visible focus, and respects `prefers-reduced-motion`.
8. Raw HTML enters at one place, from content in the repository only.
9. Tests find elements by role and name, and assert what a user would notice.

## 7. Configuration

`.oxlintrc.json` (comments are allowed; ran as written):

<!-- prettier-ignore -->
```jsonc
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["eslint", "typescript", "oxc", "unicorn", "react", "jsx-a11y", "import", "vitest"],
  "categories": { "correctness": "error", "suspicious": "error", "perf": "error" },
  // Warnings exit 0 otherwise; stale exceptions go; one syntax for exceptions.
  "options": { "denyWarnings": true, "reportUnusedDisableDirectives": "error", "respectEslintDisableDirectives": false },
  "rules": {
    "react/react-in-jsx-scope": "off", "react/exhaustive-effect-dependencies": "off", // section 3
    "import/no-unassigned-import": ["error", { "allow": ["**/*.css"] }], // CSS is imported for effect
    "react/rules-of-hooks": "error", "react/exhaustive-deps": "error", "react/unsupported-syntax": "error", // recommended by React
    "react/function-component-definition": ["error", { "namedComponents": "function-declaration" }], // section 2, down to imports
    "import/no-default-export": "error", "typescript/consistent-type-definitions": ["error", "interface"],
    "unicorn/filename-case": ["error", { "cases": { "camelCase": true, "pascalCase": true } }],
    "eslint/no-restricted-imports": ["error", { "paths": [
      { "name": "react", "importNames": ["useMemo", "useCallback", "memo"], "message": "Profile first, then prefer React Compiler." },
      { "name": "react", "importNames": ["default", "FC", "FunctionComponent", "forwardRef"], "message": "Use named imports, typed props, and ref as a prop." }
    ] }],
    // Fast Refresh (plugin-react); XSS (react.dev); link purpose (WCAG 2.4.4); undefined imports.
    "react/only-export-components": ["error", { "allowConstantExport": true }],
    "react/no-danger": "error", "jsx-a11y/anchor-ambiguous-text": "error", "import/no-cycle": "error",
    "typescript/no-explicit-any": "error", "typescript/no-non-null-assertion": "error", // from here on: Google's guide
    "typescript/no-empty-object-type": "error", "typescript/no-unsafe-function-type": "error", // and typescript-eslint strict
    "typescript/ban-ts-comment": ["error", { "ts-expect-error": "allow-with-description" }],
    "typescript/array-type": ["error", { "default": "array-simple" }],
    "eslint/eqeqeq": "error", "eslint/prefer-const": "error", "eslint/no-var": "error",
    // A disable must name its rule; the tripwire of section 3, which the template does not have.
    "unicorn/no-abusive-eslint-disable": "error", "oxc/no-async-await": "error"
  },
  "overrides": [{ "files": ["*.config.ts"], "rules": { "import/no-default-export": "off" } }]
}
```

`compilerOptions` for `src`; from `verbatimModuleSyntax` down, Vite's template:

<!-- prettier-ignore -->
```jsonc
{
  "strict": true, "noUncheckedIndexedAccess": true, // the default, stated; xs[0] may be undefined
  "exactOptionalPropertyTypes": true, // absent is not undefined; marked Recommended
  "noImplicitReturns": true, "noImplicitOverride": true, // forgotten return; error boundaries are classes
  "verbatimModuleSyntax": true, // `import type` is explicit, since Vite compiles file by file
  "erasableSyntaxOnly": true, // bans enum and namespace, so Node can run the file
  "noFallthroughCasesInSwitch": true, "noUnusedLocals": true, "noUnusedParameters": true, // slips and dead code
  "target": "es2023", "lib": ["ES2023", "DOM"], "types": ["vite/client"], "jsx": "react-jsx", // the browser
  "module": "esnext", "moduleResolution": "bundler", "moduleDetection": "force", // Vite resolves imports
  "allowImportingTsExtensions": true, "noEmit": true, "skipLibCheck": true // Vite emits; skip others' .d.ts
}
```

## 8. Snippets that prove it

Keep these as test fixtures. All failed as listed (ran); correct files passed.

| Broken snippet                                                          | Caught by                                                                                 |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `useState` inside `if` (keep this one if only one)                      | `rules-of-hooks`                                                                          |
| Prop missing from effect deps; derived state set in an effect           | `exhaustive-deps`; `set-state-in-effect`                                                  |
| In render: `Math.random()`; `ref.current += 1`; `setN(n + 1)`           | `purity`; `refs`; `set-state-in-render`                                                   |
| `user.name = "x"` on a prop; `key={i}`; `it.only`; any `async` function | `immutability`; `no-array-index-key`; `no-focused-tests`; `no-async-await`                |
| `useMemo` or `FC` imported; `export default`; arrow component           | `no-restricted-imports`; `no-default-export`; `function-component-definition`             |
| `<img>` without `alt`; `<div onClick>`; link text "click here"          | `alt-text`; `click-events-have-key-events`; `anchor-ambiguous-text`                       |
| `x: any`; `xs[0]!`; `// @ts-ignore`; bare `oxlint-disable`              | `no-explicit-any`; `no-non-null-assertion`; `ban-ts-comment`; `no-abusive-eslint-disable` |
| `return xs[0]` as `string`; `{ theme: undefined }`                      | `tsc` TS2322; TS2375. **Both pass with only Vite's options**                              |
| `enum`; type imported without `type`; `items.push()` on `readonly`      | `tsc` TS1294; TS1484; TS2339                                                              |

## 9. What would change this

- **The first `async`:** type-aware linting. **A slow interaction, or a native compiler
  that is no longer experimental:** the compiler.
- **Many justified index keys:** that rule goes off, as at Docusaurus. **A real
  stylesheet:** stylelint. **A framework:** perhaps an override for its exports.
- **An official React style guide or app skill:** it outranks Google here.

[erh]: https://react.dev/reference/eslint-plugin-react-hooks
[mdn]: https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Code_style_guide/CSS
[rc]: https://react.dev/learn/react-compiler/introduction
