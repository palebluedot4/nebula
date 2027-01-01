---
checked: 2027-01-01
decides:
  - template/.claude/rules/comments.md
  - template/.claude/rules/go-style.md
  - template/.claude/rules/react-style.md
  - template/.claude/rules/shell-style.md
  - template/.claude/rules/terraform-style.md
  - template/.claude/rules/typescript-style.md
---

# Comments and other short texts in code

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Each language has its own official comment style. What does the template say once for all of them, what
does it say per language, and what does a tool enforce?

**Answer.** Four things are common to every language, and none is about form: follow the language's own style, write
only what the code cannot say, keep comments true, and give a TODO or a suppression its reason. They go in one
template-owned rule file, `.claude/rules/comments.md`, **without** `paths`. Form is never harmonized: Go wants "Encode
writes" and a full stop, Google's shell examples say "Get configuration directory", a Go error string has no capital and
a Terraform `error_message` is a full sentence. Nine rules are added to the language files, on top of those in the style surveys. No linter is added; oxlint's
`jsdoc` plugin stays off because it rejects TSDoc tags and asks for types that TypeScript does not want.

**Method.** Pages were read on 2027-01-01, most as source files. **Ran** means executed that day in a scratch folder:
oxlint 1.100.0, TypeScript 7.1.2, Prettier 3.10.3, golangci-lint 2.16.0 with the configuration of
[go-style.md](go-style.md), Go 1.27.5, Terraform 1.17.3, ShellCheck 0.12.0, GNU Make. **Counted** means a script over
the named official code; small samples (under 100) were pulled out of documentation by pattern, so read them as a
tendency. **Judgment** marks this survey's own reasoning, **UNVERIFIED** what was not confirmed. Python and SQL have
their own surveys. Section 8 amends the ready-to-paste rules of the other style surveys; where they differ, it wins.

## 1. The shared principle

| Topic               | What the sources say                                                                                                                                                                                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Why, not what       | Google's [review guide][eng]: comments "explain why some code exists, and should not be explaining what"; exceptions are "regular expressions and complex algorithms". Its [Go guide][gg], [shell guide][gsh] ("Don't comment everything") and [HashiCorp][tfs] ("Only when necessary") agree                                                                                  |
| Doc comments differ | The same review guide: documentation should "express the purpose of a piece of code, how it should be used, and how it behaves when used". So "why, not what" is a rule for implementation comments only                                                                                                                                                                       |
| Stale comments      | Google's Go guide: extra commentary can end up "contradicting the code, or adding maintenance burden". For models: misleading natural language in code cut output prediction by 23.2% on average over 17 models ([CodeCrash][cc], 2025; older models)                                                                                                                          |
| Over-commenting     | Anthropic on [Claude Fable 5][fable]: un-steered, it may be "writing comments that narrate what the next line does", and a short instruction is enough. Its [general guide][pbp], for Opus 4.5 and 4.6: "Only add comments where the logic isn't self-evident". The Opus 5.6 guide does not mention comments. Two searches found no study that counts redundant agent comments |
| Commented-out code  | **No general ban found** in the sources read. MDN's CSS guide calls "refactoring leftovers" a sign of bugs, without naming comments                                                                                                                                                                                                                                            |
| TODO                | Common: it must lead to more context. The form differs: [Go][gdoc] `TODO(uid): body`; Google shell `TODO(name): …`; Google [HTML/CSS][ghtml] `TODO(link): …`, "ideally a bug reference"                                                                                                                                                                                        |
| Suppressions        | TypeScript-ESLint, ShellCheck ("It is recommended to add a comment to document why"), tflint, hadolint and nolintlint all provide a place for the reason, each with its own syntax                                                                                                                                                                                             |

**Where it lives: a rule file without `paths`.**

- Not in `AGENTS.md`: the template never updates that file, so a wording fix would not reach old projects.
- Not repeated per language: `GO-10` and half of `TF-7` already say the same thing in different words, and Makefile,
  YAML and Dockerfile have no language file at all.
- Not with `paths`: such a file loads only when a match is touched, not when Claude writes through a shell command, and
  whether it arrives before the first Write of a new file is UNVERIFIED ([rules-and-research.md](rules-and-research.md),
  sections 2 and 9). New files are where most comments are written. A rule without `paths` is ["loaded at launch with
  the same priority as `.claude/CLAUDE.md`"][mem]. The cost is about ten lines in every session.

## 2. TypeScript, React and CSS

Order: `tsc` and the handbook, react.dev for React, then Google's guide ([react-style.md](react-style.md), section 5).

- **Which exports.** Only [Google][gts] decides: "Document all top-level exports of modules", plus any property or
  method whose purpose is "not immediately obvious". It makes **no difference between an application and a library**;
  the handbook and react.dev are silent in the pages read. In a library this is the product. In an application it is the
  rule most likely to produce filler, so the second half matters as much: "Avoid merely restating the property or
  parameter name".
- **`/**` or `//`.** Google: `/** */` for what "a user of the code should read", `//` for the implementation, also over
  several lines; never `/* */` blocks.
- **Mood.** Google: "not an imperative sentence, but … third person". TypeScript's own `lib.es*.d.ts` agrees: 969 of
  1,002 method comments start with a word in -s (counted).
- **`@param` and `@returns`.** Google: types there are "redundant", and the lines are "only required when they add
  information". `tsc` and all oxlint rules accepted `@param {number} a` in a `.ts` file, and `tsc` accepted an `@param`
  for a parameter that is gone (ran): both stay prose or review.
- **TSDoc** is [Microsoft's proposal][tsdoc] for one grammar across documentation tools. Neither the handbook nor Google
  requires it, and nothing here parses it. Its hyphen (`@param x - …`) is free: the handbook's examples mix both. Adopt
  it with the first published library that generates its docs.
- **`@deprecated`.** Google: must include "simple, clear directions for people to fix their call sites". Calls are
  reported only by `typescript/no-deprecated`, which is type-aware and so waits with the others.
- **`@ts-expect-error`.** Google bans it outside tests; the [TypeScript team][ts39] allows it for a "quick workaround"
  and ranks higher. The existing setting (allowed with a description) stands.
- **Props, JSX, CSS.** react.dev puts `/** … */` above a prop [in the props type][rts]. Between JSX tags only
  `{/* … */}` is a comment: bare `//` is shown to the user. CSS has only `/* … */`, and Prettier leaves a `//` in place
  (ran); [MDN][mdncss] puts it on its own line above the code.

**oxlint.** Rules that touch comments, each run against a broken snippet:

| Rule                                                | Broken snippet                                      | Result (ran)                                                                                                                     | Turn on?                         |
| --------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `react/jsx-no-comment-textnodes`                    | `<div>// shown to the user</div>`                   | Reported                                                                                                                         | Already on, through `suspicious` |
| `vitest/no-commented-out-tests`                     | `// it("subtracts", () => { … })`                   | Reported                                                                                                                         | Already on, through `suspicious` |
| `typescript/ban-ts-comment`                         | Bare `// @ts-expect-error`; `// @ts-ignore: reason` | Both reported                                                                                                                    | Already on                       |
| `unicorn/no-abusive-eslint-disable`                 | `// oxlint-disable-next-line` without a rule        | Reported. A named rule without a reason **passes**                                                                               | Already on                       |
| `jsdoc/check-tag-names`                             | `@retrun nothing`                                   | Reported, but so are TSDoc's `@remarks`, `@typeParam`, `@defaultValue` and `@packageDocumentation`, and Google's `@fileoverview` | **No**: false reports            |
| `jsdoc/require-param`                               | `@param x` where the parameter is `a`               | Reported, but only by demanding a line for every parameter, against Google                                                       | **No**                           |
| `jsdoc/require-param-type`, `require-returns-type`  | `@param b - The second.`                            | Reported: it demands the type that Google forbids                                                                                | **No**                           |
| `eslint/no-warning-comments`                        | `// TODO fix this later`                            | Reports every TODO, good or bad                                                                                                  | No                               |
| `eslint/capitalized-comments`, `no-inline-comments` | `// export const b = 2;`; `const c = 3; // note`    | Reported; no authority asks for either                                                                                           | No                               |

**Adding `jsdoc` to `plugins` is itself a trap:** `check-tag-names` is in `correctness`, so it turns on with no rule
named (ran). oxlint 1.100.0 has no rule that requires a doc comment on an export and none that forbids types in one.

## 3. Go: what go-style.md is missing

Its linter already covers most of this, but the survey's snippet table does not say so. All ran with its configuration.

- **Caught, to add to the snippets:** no package comment, or one detached by a blank line (`revive` `package-comments`);
  `Deprecated:` without its own paragraph, in capitals, or without the colon (`gocritic` `deprecatedComment`);
  `// go:generate` with a space (`staticcheck` SA9009); `// nolint:x` with a space (`nolintlint`); `//text` without one
  (`gocritic`); `*` bullets and list spacing (`gofmt`).
- **Not caught:** a comment that starts `Package main …`; commented-out code, even with `gocritic`'s `commentedOutCode`
  enabled; `#Heading` without the space; a doc link to a missing name; a misspelled `//go:` directive; a field comment
  without a full stop, since `godot` reads only top-level comments by default.
- **`main` packages.** [Go Doc Comments][gdoc]: the first sentence "conventionally begins with the name of the program
  itself, capitalized". Code Review Comments lists `Command seedgen …`, `The seedgen command …`, `Seedgen …`.
- **Headings** are `#` lines since Go 1.19; Google's Best Practices still shows the older implicit form, and ranks
  lower.
- **Generated files** need the exact line `// Code generated … DO NOT EDIT.` With a semicolon before `DO` the file was
  linted as hand-written (ran).
- **`GO-10` moves** to the shared file. Its ID is retired, not reused.

## 4. Terraform: what terraform-style.md is missing

- **`description` against comment.** [HashiCorp][tfvar]: write it "from the perspective of a module consumer"; for
  "commentary about a variable block as a module maintainer, use a comment instead". This is the whole division.
- **Arguments that need a comment.** The style guide: when the effect of a meta-argument "is not immediately obvious,
  use a comment". The [`output` page][tfout] asks for one with every explicit `depends_on` on an output; TF-14 extends
  that to resources and modules (judgment). For `prevent_destroy`, `ignore_changes` and `moved` no page asks for one;
  the general rule covers them.
- **`error_message`.** [HashiCorp][tfval]: "one or more full sentences in a style similar to Terraform's own error
  messages".
- **Suppressions, once a scanner is adopted:** [tflint][tfl] `# tflint-ignore: rule # reason`; [Trivy][trv]
  `#trivy:ignore:ID` directly above the block, with the reason on the line before. Neither is in the first version.
- **Enforcement: none.** `fmt` and `validate` accepted `//`, `/* */`, `#nospace`, an empty `description` and an
  `error_message` without capital or full stop (ran).

## 5. Shell: what shell-style.md is missing

- **Function header.** [Google][gsh]: required for "any function that is not both obvious and short" and for every
  library function; it lists Globals, Arguments, Outputs, and Returns when it is not the last command's status. The
  examples leave out a section that says nothing, though not always. The `####` lines appear only in the examples.
- **Suppression.** ShellCheck wants the reason on the line before, or after a second `#`. **`-- reason`, the oxlint
  form, is a parse error, and so is a directive at the end of the line** (ran): the gate catches both. A missing reason,
  and a directive that no longer suppresses anything, both pass (ran).
- **Covered:** the file header, where rule 2 is stricter than Google's "brief overview". The TODO form is in section 7.

## 6. Files without a language guide

- **Makefile.** A `#` line inside a recipe is ["passed to the shell as-is"][make] and printed (ran): put it above the
  target. `target: ## help text` is a convention of `grep` one-liners, not found in the GNU manual.
- **YAML, TOML:** `#`, in YAML with [white space before it][yaml]. TOML: ["to communicate between the human
  readers"][toml].
- **JSON** has no comments ([RFC 8259][json]); `tsconfig.json` and `.oxlintrc.json` accept them, `package.json` does
  not.
- **Dockerfile, `.gitignore`:** only at the [start of a line][dock]. `*.log # logs` ignored nothing (ran).

None needs a rule: Claude knows these (judgment), and the shared file covers the content.

## 7. Side by side

**Forms.**

| Language          | Doc comment, and where it is required                                      | Line comment               | TODO                                          | Suppression with its reason                                                        | Enforced by                                            |
| ----------------- | -------------------------------------------------------------------------- | -------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Go                | `// Name …`: every package and exported name; unobvious unexported ones    | `//`                       | `// TODO(uid): …`                             | `//nolint:name // reason`                                                          | `revive`, `godot`, `gocritic`, `nolintlint`, `gofmt`   |
| TypeScript, React | `/** … */`: every top-level export; props and members that are not obvious | `//`; in JSX `{/* … */}`   | No source; react.dev's examples: `// TODO: …` | `// @ts-expect-error: reason`; `// oxlint-disable-next-line plugin/rule -- reason` | Rule name and `@ts-` reason: oxlint. The rest: nothing |
| CSS               | None                                                                       | `/* … */`                  | `TODO(link): …` (Google)                      | No CSS linter                                                                      | Nothing                                                |
| Terraform         | `description`: every variable and output                                   | `#`                        | No source                                     | `# tflint-ignore: rule # reason`                                                   | Nothing until tflint                                   |
| Shell             | `#` block above: every file, and functions not both obvious and short      | `#`                        | `# TODO(name): …`                             | `# shellcheck disable=SC1234 # reason`, above the command                          | Directive syntax: ShellCheck                           |
| Makefile, YAML    | None                                                                       | `#`                        | No source                                     | None used                                                                          | Nothing                                                |
| Dockerfile        | None                                                                       | `#` at the start of a line | No source                                     | `# hadolint ignore=DL3006 # reason`                                                | hadolint, if used                                      |
| Python            | [python-style.md](python-style.md), section 3                              |                            |                                               |                                                                                    |                                                        |
| SQL               | [sql-style.md](sql-style.md), section 3                                    |                            |                                               |                                                                                    |                                                        |

**Small conventions of comments.** "Free" means that no source in that language's order decides. The practice next to it
is an observation, not a rule: match it, then the surrounding file.

| Language                   | Capital and full stop                                                                                                                                                                                                           | First words                                                                      | Width                                                             | Enforced by                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------- |
| Go                         | Doc: full sentence, both. Other full sentences: both. Fragments: free; at the end of a struct field the standard library writes 73% in lower case and 83% without a stop (3,079). An identifier keeps its own case at the start | The name, "A" or "The" allowed; third person: "Encode writes", "reports whether" | None; wrap near 80 or 100. 95% of standard library lines are ≤ 80 | `revive` (name), `godot` (stop, top level only) |
| TypeScript                 | Free. Doc: 91% end with a stop in `lib.es*` (1,002), 94% in `@types/node`. `//`: react.dev capitalizes 43 of 52 and stops 6; Google's examples stop about 6 in 10                                                               | Methods: third-person verb. Not the name                                         | Prettier does not wrap comments (ran)                             | Nothing                                         |
| React                      | As TypeScript. Props: react.dev's two are capitalized without a stop, `@types/react` stops 180 of 187                                                                                                                           | Free: "Whether the button can …"                                                 | As above                                                          | Nothing                                         |
| CSS                        | Free; MDN's examples are mixed (19)                                                                                                                                                                                             | Free                                                                             | None                                                              | Prettier leaves the text                        |
| Terraform                  | Free; too few official comments to count (8, of which 5 stop)                                                                                                                                                                   | Free                                                                             | None                                                              | Nothing                                         |
| Shell                      | Free. Google's examples: capital in 75 of 86; a stop on file and function headers, seldom elsewhere                                                                                                                             | Free; Google's headers are **imperative**: "Get configuration directory."        | 80, all lines (Google)                                            | Nothing: shfmt does not wrap (ran)              |
| Makefile, YAML, Dockerfile | Free. GNU's examples are mixed (37). GitHub's workflows: 14 of 16 capitalized, 1 with a stop. Docker's: 19 of 34 capitalized, 4 with a stop                                                                                     | Free; in the last two mostly imperative                                          | None                                                              | Nothing                                         |

One space after the marker, in all the guides' examples; a tool insists only in Go. In Go a blank `//` line separates
paragraphs, and an empty line between comment and declaration detaches it.

**Other short texts.**

| Text                             | Go                                                                                                                                                                                                                                                                                   | TypeScript                                                                                                      | Terraform                                                                                                                                 | Shell                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Error string, validation message | Lower case, no stop ([Code Review Comments][crc]). Standard library: 1,901 of 1,903 without a stop. `revive`, `staticcheck` (ran)                                                                                                                                                    | Free, and practice splits: Node capitalizes 215 of 267 and stops 14; React capitalizes 509 of 609 and stops 508 | `error_message`: full sentences, with capital and stop (HashiCorp). Not enforced                                                          | Free; Google's example: `err "Unable to do_something"` |
| Log message                      | **Capital, no stop**: Code Review Comments exempts logs from the lower case and shows `"Reading %s: %v"`; [Google][gd]: "should typically be capitalized". Go's own source tree does the opposite (423 of 497 not capitalized). No authority mentions the stop; 489 of 497 have none | Free                                                                                                            | None                                                                                                                                      | As errors                                              |
| Usage text                       | Free. `flag` texts in the Go tools: 152 of 166 lower case, 162 without a stop                                                                                                                                                                                                        | Free                                                                                                            | `description`: free. Capitalized. Style guide: 7 of 8 without a stop; reference pages: mostly with; terraform-aws-vpc: 238 of 239 without | Free. Google shows none                                |
| Test name                        | `TestName`; a subtest is "more like a function identifier than a prose description", without spaces or slashes (Google). Case is free                                                                                                                                                | Free. Vitest and Testing Library: 149 of 158 lower case, no stop: `it("adds 1 + 2 to equal 3")`                 | Free                                                                                                                                      | In the test's own language                             |
| Failure message                  | `Func(in) = got, want want`; no stop (69 of 24,565 have one). `revive` `string-format` rejects "got" first                                                                                                                                                                           | The matcher writes it                                                                                           | `error_message`, as above                                                                                                                 | As errors                                              |

**The one conflict to notice** is Go's log messages. Google says "typically" a capital and adds that it depends, and Code
Review Comments only exempts logs from the lower case; `log/slog`'s own examples ("starting request") and most of Go's
source tree use lower case. That is too weak for a rule: match the surrounding file. A project that wants one form can
set `sloglint`'s `msg-style`, which is in the same binary (ran).

## 8. Ready to paste

Only rules that Claude would get wrong otherwise (judgment; no eval was run). Left out for that reason: commented-out
code, Go's `Deprecated:`, error strings and doc sentences, `@deprecated` with its replacement, JSX comment syntax,
`error_message`, comment syntax in Makefile, JSON, Dockerfile and `.gitignore`.

**`.claude/rules/comments.md`, new, without front matter:**

```markdown
# Comments

A rule listed under Departures in `AGENTS.md` does not apply here.

- **CM-1** Write comments, messages and test names as this language's authorities and standard library do. Form,
  capitals, full stops and mood differ by language: never carry one language's habit into another. Where the authorities
  are silent, match the standard library or the official examples, then the surrounding file.
- **CM-2** A comment inside code gives a reason, a limit or a surprise that the code cannot show. Never narrate the next
  line or the change you just made: it goes stale and hides the rest. A doc comment tells a caller what they need.
- **CM-3** When code changes, change or delete the comments about it: readers and agents believe a wrong comment.
- **CM-4** A TODO names the issue or event that ends it. A suppression names one rule and says why.
```

**`typescript-style.md` and `react-style.md`.** They became TS-4, TS-5 and RE-7 there; this survey keeps its own numbers.

```markdown
- **TS-10** Every top-level export has a `/** … */` that says more than its name. Methods and functions start with a
  third-person verb: "Returns", not "Return".
- **TS-11** No types in `@param` or `@returns`, and no such line that only repeats the name: the signature has both.
- **TS-12** Document a prop above its line in the props type, not with `@param` on the component.
```

**`go-style.md`.** Delete GO-10; it is now CM-2. Add:

```markdown
- **GO-13** The comment of a `main` package names the command, `// Seedgen writes …` or `// Command seedgen …`, never
  `// Package main …`: it is the command's documentation.
- **GO-14** Subtest names read like identifiers, `empty_input`: the output rewrites spaces, and a slash splits the name
  under `-run`.
```

**`terraform-style.md`.** Shorten its rule on comments, now TF-12, to "Comments start with `#`, never `//` or `/* */`." Add:

```markdown
- **TF-13** `description` tells the module's caller what to pass or expect. Notes for maintainers go in a comment.
- **TF-14** Every `depends_on` has a comment that says why Terraform cannot infer it.
```

**Shell rules, continuing the twelve:**

```markdown
- **SH-13** A function that is not both obvious and short has a header: what it does, then those of Globals, Arguments,
  Outputs and Returns that apply.
- **SH-14** The reason for a `# shellcheck disable=` goes on the line above, or after a second `#`. ShellCheck does not
  ask for one, and does not report a directive that is no longer needed.
```

**Changes elsewhere.** Go snippets that no linter catches: `// Package main runs …` and `t.Run("has a space", …)`; both passed (ran).

## 9. What would change this

- **oxlint gains `require-jsdoc`, `no-types`, or a required reason on disable comments:** TS-10, TS-11 or part of CM-4
  become settings. **A published TypeScript library:** TSDoc, with a tool that parses it.
- **Filler doc comments on application exports in review:** TS-10 becomes a departure for components.
- **The Go team or Google settles the case of log messages:** a rule, or `sloglint`.
- **tflint adopted:** TF-7 goes. **An eval** showing that Claude does one of these unprompted: delete that rule. CM-2
  rests on Anthropic's remarks about earlier models, so test it first.

[eng]: https://google.github.io/eng-practices/review/reviewer/looking-for.html#comments
[gg]: https://google.github.io/styleguide/go/guide#clarity
[gd]: https://google.github.io/styleguide/go/decisions#error-strings
[gsh]: https://google.github.io/styleguide/shellguide.html#s4-comments
[gts]: https://google.github.io/styleguide/tsguide.html#comments-documentation
[ghtml]: https://google.github.io/styleguide/htmlcssguide.html
[gdoc]: https://go.dev/doc/comment
[crc]: https://go.dev/wiki/CodeReviewComments#error-strings
[cc]: https://arxiv.org/abs/2504.14119
[fable]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5
[pbp]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
[mem]: https://code.claude.com/docs/en/memory
[tsdoc]: https://tsdoc.org/
[ts39]: https://github.com/microsoft/TypeScript-Website/blob/v2/packages/documentation/copy/en/release-notes/TypeScript%203.9.md
[rts]: https://react.dev/learn/typescript
[mdncss]: https://developer.mozilla.org/en-US/docs/MDN/Writing_guidelines/Code_style_guide/CSS#comments
[tfs]: https://developer.hashicorp.com/terraform/language/style#comments
[tfvar]: https://developer.hashicorp.com/terraform/language/block/variable#description
[tfout]: https://developer.hashicorp.com/terraform/language/block/output
[tfval]: https://developer.hashicorp.com/terraform/language/validate
[tfl]: https://github.com/terraform-linters/tflint/blob/master/docs/user-guide/annotations.md
[trv]: https://github.com/aquasecurity/trivy/blob/main/docs/guide/scanner/misconfiguration/config/config.md
[make]: https://www.gnu.org/software/make/manual/make.html
[yaml]: https://yaml.org/spec/1.2.2/
[json]: https://www.rfc-editor.org/rfc/rfc8259
[toml]: https://github.com/toml-lang/toml/blob/main/toml.md#user-content-comment
[dock]: https://github.com/moby/buildkit/blob/master/frontend/dockerfile/docs/reference.md#format
