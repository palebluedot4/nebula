---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/go-style.md
  - template/.golangci.yml
watches: go, golangci-lint
---

# Go style

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Which sources decide how Go is written in a generated project, in what order, what does a tool
enforce, and which rules are left for an agent to read?

**Answer.** The language and its tools first; then the Go project's own review pages; then Google's guide; and
Effective Go last, because it now says that it "is not actively updated" and two of its examples contradict the newer
pages. One golangci-lint file enforces most of it, including two rules that are often kept as prose or not at
all: "failed to" in wrapped errors, and test messages without the function's name. Thirteen prose rules remain, two of them from
[comments.md](comments.md).

**Method.** Pages were read on 2027-01-01 as source files on GitHub. **Ran** means executed that day in a scratch
folder with Go 1.27.5 and golangci-lint 2.16.0 (release binary, checksum verified). **Judgment** marks this survey's
own reasoning, **UNVERIFIED** what was not confirmed. The existing projects' configurations and texts were read; their
code was not linted.

## 1. The authorities

"Last change" is the last commit to the file; the note says when that was only cosmetic.

| Source                                 | Last change                                      | What it says of itself and the others                                                                                                                                            | Verdict                                    |
| -------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| [Spec][spec], [release notes][rel]     | With each release; 1.27.5 is current             | Defines the language                                                                                                                                                             | **In, 1st**                                |
| `gofmt`, `go vet`, `go fix`            | Go 1.27                                          | Since [1.26][go126] `go fix` is "the home of Go's modernizers", on "the exact same Go analysis framework as go vet"                                                              | **In, 1st**; golangci-lint runs the checks |
| [Go Doc Comments][doc]                 | 2026-12-08                                       | "Every exported (capitalized) name should have a doc comment"                                                                                                                    | **In, 2nd**                                |
| [Code Review Comments][crc]            | 2026-09-01, cosmetic; text 2025-03-10            | "a laundry list of common style issues, not a comprehensive style guide"; "a supplement to Effective Go"; links Google's "longer" guide                                          | **In, 2nd**                                |
| [Test Comments][test]                  | 2025-11-04, cosmetic                             | "a supplement to Go Code Review Comments, but is targeted specifically to test code"                                                                                             | **In, 2nd**                                |
| [Package names][pkg] post              | 2015-02-04; markup 2026-09-30                    | Expands on Effective Go's naming section                                                                                                                                         | **In, 2nd**, for that topic; mostly linted |
| [Organizing a Go module][layout]       | 2023-09-20                                       | "some guidelines"                                                                                                                                                                | **In, 2nd**, for that topic                |
| Google [Guide][gg]                     | 2026-11-06, cosmetic; text 2026-03-18 or earlier | "normative and canonical"; "definitive"; expands on Effective Go, "a common baseline"                                                                                            | **In, 3rd**                                |
| Google [Decisions][gd]                 | 2026-12-07                                       | "normative but not canonical", "subordinate to the core style guide"                                                                                                             | **In, 3rd**, after the Guide               |
| Google [Best Practices][gb]            | 2026-10-30                                       | "not canonical"; "may not apply in every circumstance"                                                                                                                           | **In, 3rd**, after Decisions               |
| [Effective Go][eg]                     | 2026-04-09: the new note, and `new(expr)`        | "written for Go's release in 2009 and is not actively updated … it does not cover significant changes to the language (generics), ecosystem (modules), or libraries added since" | **In, last**                               |
| [Uber's guide][uber]                   | 2026-04-15, a typo                               | "conventions in Go code that we follow at Uber"; builds on Effective Go and Code Review Comments                                                                                 | **Out**: see below                         |
| [Modern Go Guidelines][jb] (JetBrains) | Covers Go 1.27                                   | "guidelines for code agents"; covers "everything targeted by the `modernize` analyzer"                                                                                           | **Out**: `modernize` is the check itself   |

- **Is Effective Go dated? Yes, by its own words.** The first note, of January 2022, said "There are no plans to update
  it". In [issue 28782][freeze], open since 2018, its author asked to "freeze it and start something new", and said that
  it does not cover "how to write modern, trendy, stylistic, library-aware code".
- **Nothing official replaced it.** The [Go FAQ][faq] still says: "There is no explicit style guide". A search on
  2027-01-01 found no successor from the Go team.
- **Why last, when others call it the baseline (judgment).** Its topics that nobody else covers, such as embedding and
  `defer`, still hold, and last place keeps them. Placed right after the tools, as is common, it would win the two conflicts in
  section 2 where the newer pages disagree with it.
- **Why the Go project's pages above Google's (judgment).** They speak for the language, Google's for one codebase, with
  advice on Bazel, protocol buffers and an internal logger. Google's is by far the better maintained, so where a Go
  page only permits what Google decides, take Google.
- **Why not Uber's.** It differs from the sources above on assertions, line length, size hints and names (section 2) and
  recommends `golint`, which it also calls "now-deprecated". What is good in it, such as handling an error once, is in
  Google's too.

## 2. Conflicts, and the side to take

| Topic                  | Who says what                                                                                                                                                                                                   | Take                                                              | Enforced by                                  |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------- |
| Return an interface    | Effective Go: for a type that only implements one, "the constructor should return an interface value". Code Review Comments: "return concrete (usually pointer or struct) types". Google: same, with exceptions | Concrete                                                          | GO-4; later `iface`                          |
| `recover`              | Effective Go shows a server that recovers so that other goroutines go on. Google: "resist the temptation to recover panics to avoid crashes"; `net/http` doing so was "a historical mistake"                    | Google                                                            | GO-5                                         |
| `%w` or `%v`           | [Go blog][wrap]: "Do not wrap an error when doing so would expose implementation details". Google: "a nuanced decision". Uber: `%w` is "a good default". `errorlint` in golangci-lint reports every `%v`        | By whether callers may match it; `errorlint`'s `errorf` check off | GO-1                                         |
| Where `%w` goes        | Google: at the end; since 2026-03-18, a sentinel first: `"%w: invalid header"`                                                                                                                                  | Both                                                              | GO-1                                         |
| Subtests, shared setup | Test Comments: different logic, same setup, "might also make sense" as subtests. Google, since 2026-12-06: separate functions; dependent steps "in one test body without `t.Run`"                               | Google: it decides, the other permits                             | GO-12; `tparallel`                           |
| Assertion libraries    | Test Comments: "Avoid". Google: `testing` is "the only testing framework permitted". The FAQ agrees. Uber's examples use testify                                                                                | None                                                              | `depguard`, `forbidigo`; GO-11               |
| Line length            | Uber: soft limit of 99. Google: "no fixed line length". Code Review Comments: "no rigid line length limit"                                                                                                      | None; so no `lll`, no `golines`                                   | Nothing to enforce                           |
| Size hints             | Uber: "Specify container capacity where possible". Google: "Most code does not need a size hint"                                                                                                                | Google; so no `prealloc`                                          | GO-8                                         |
| Import groups          | Code Review Comments: standard library first. Google: project and third-party packages share one group. Many projects split them with `local-prefixes`                                                          | Two groups; no setting that differs by project                    | `goimports`                                  |
| Package names          | Google: avoid `model`, `util`, `helper`. Go's layout page has `internal/model/` in its server example. Code Review Comments: avoid `api`, `types`                                                               | Name what it provides; that tree is an illustration               | `revive` `package-naming`; not `model`       |
| Global names           | Uber: `_defaultPort`. All others: MixedCaps                                                                                                                                                                     | MixedCaps                                                         | Review; `revive` passed `_defaultPort` (ran) |

**No conflict:** receiver type ("when in doubt, use a pointer", and do not mix), `context.Context` as first parameter
and never a field, lower-case error strings, doc comments on every exported name, table tests for cases of one shape. Code Review Comments and Google agree.

## 3. Linter

**Version.** golangci-lint [2.16.0][gcl], of 2026-12-09, is the latest. Pin it exactly, since a release can add checks.

**Comparing the two existing configurations.**

| Group                                                                                                                                                                                                                             | Goes to                                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| In both: the `standard` set, `copyloopvar`, `gocritic`, `modernize`, `nakedret`, `perfsprint`, `predeclared`, `revive`, `unconvert`, `usestdlibvars`, `misspell`, `nolintlint`, `thelper`, `tparallel`, `usetesting`, `goimports` | Baseline                                                                                                                     |
| In pulsar, and an authority asks for it: `containedctx`, `noctx`, `errorlint`, `nilnil`, `godot`, `depguard` on testify, `forbidigo` on `reflect.DeepEqual`                                                                       | Baseline                                                                                                                     |
| In pulsar, finds bugs or bad names, silent otherwise: `nilerr`, `errname`, `bodyclose`, `durationcheck`, `fatcontext`                                                                                                             | Baseline (judgment)                                                                                                          |
| In pulsar, fits a network service: `gosec` with its preset, `sloglint` settings, `contextcheck`, `exhaustive`, `errchkjson`, `reassign`, `exptostd`                                                                               | Project. `gosec` alone needed 35 directives there, and `contextcheck` 3 for false reports                                    |
| In the other: `paralleltest`, `wastedassign`, its own `revive` list, no `unused` in one folder                                                                                                                                    | Project. No authority asks for the first; `ineffassign` overlaps the second; the rest follows from that repository's purpose |

**What the baseline changes in both.**

- `revive` gets `package-naming` and `string-format`. Naming any rule **silently drops revive's defaults** unless
  `enable-default-rules` is set: without it, a missing doc comment and `UserId` passed (ran). `package-naming` must be named,
  because `var-naming` no longer looks at packages ([revive 1.17.1][revive]).
- `errorlint` keeps its comparison and assertion checks, but not `errorf`. With it, golangci-lint rejects
  `fmt.Errorf("%w: %v", ErrCorrupt, err)` (ran), which is Google's own form. The linter's README has it off by default
  because a wrapped error becomes "part of your API".
- `modernize` without `omitzero`. The [Go 1.28 draft notes][go128] remove that analyzer "because it deletes omitempty
  tags, which were ignored in encoding/json but are read in encoding/json/v2"; 2.16.0 still has it (ran).

**Formatter: `gofmt` and `goimports`.** Both are needed: only `gofmt` simplified `[]T{T{1}}` and only `goimports` split
the imports (ran). `gofumpt` is a valid subset of `gofmt`'s output, but its extra rules rest on no authority, and in
pulsar's survey of 30 configurations 12 enable it, against 17 and 21 for these two. `golines` broke a call into ten
lines (ran), against Google's "prefer refactoring instead of splitting it". `gci` repeats `goimports`.

**`modernize` and `go fix` overlap almost entirely.** `go fix` rewrote
and `modernize` reported the same eight samples (ran). Only `go fix` in 1.27 has
`buildtag`, `hostport` and `inline`, which golangci-lint's `govet` covers; only `modernize` has `importcomment`,
`reflecttypeassert` and `slicesclip`. So `modernize` is the gate, and `go fix ./...` is run by hand after a Go upgrade.
Neither goes past the go line in `go.mod`. A separate `go vet` step is redundant: `govet` enables all of its
analyzers but `loopclosure`, which Go 1.22 made moot (ran). `copyloopvar` stays: it caught `i := i` in a three-clause loop, which `modernize` missed (ran).

**No `extends`.** golangci-lint's [reference configuration][ref] has no such option, so the template owns the whole
file. A project adds linters after a comment at the end of the list, and puts its exceptions where the examples below it
are: `disable` wins over `enable`, and a rule under `exclusions` with `text` turns off one message (ran). An update
merges around them, and conflicts only if the template changes the same examples, so it must leave those alone. They are
not beside the comment at the end of the list, nor after `warn-unused`: projects from before v0.1.4 may have lines of
their own there, and would get a conflict (ran). Ran with `git merge-file`: a template change
elsewhere in the list merged cleanly; one at the same end conflicted, so the template must insert in the middle.

## 4. Text for `AGENTS.md`

Short, because the template never updates that file. The order itself lives in the rules file.

```markdown
- **Go style:** `make check` decides what a tool can decide. The rest is in `.claude/rules/go-style.md`: the
  authorities in order, and the rules no tool checks. Where both are silent, match the package you are in.
```

## 5. `.claude/rules/go-style.md`

Headings and lists only, since the file is edited often and a re-aligned table makes a large diff. It carries no link to
this survey and no date. This survey names the rule file instead, and rests on Go 1.27 and golangci-lint 2.16.0. Every rule from GO-1 to GO-12 but GO-7 has a snippet that passes section 6 (ran). The snippets are not
kept as tests: run them again when golangci-lint changes.

```markdown
---
paths: ["**/*.go"]
---

# Go style

A rule listed under Departures in `AGENTS.md` does not apply here.

## Authorities

Where they disagree, the higher one wins.

1. The language spec; `gofmt`, `go vet` and `go fix`, run through golangci-lint.
2. go.dev/doc/comment, Go Code Review Comments and Go Test Comments; go.dev/doc/modules/layout and
   go.dev/blog/package-names for their topics.
3. Google's Go Style Guide: Guide, then Decisions, then Best Practices.
4. Effective Go, where the others are silent: it is no longer updated.

Not authorities: Uber's guide, blog posts, other projects' code.

## Rules no tool checks

- **GO-1** Wrap with `%w` only an error that callers may match, otherwise use `%v`: `%w` makes it part of the API. `%w`
  goes last, `"load config: %w"`, but a sentinel goes first, `"%w: bad header"`, so that the category is read first.
- **GO-2** Add only what the wrapped error lacks: `os` errors already name the path. Nothing to add: `return err`.
- **GO-3** Log an error or return it, never both: each caller would log it again.
- **GO-4** No interface before a second implementation or a caller that needs one, and never only for a mock. The
  package that uses it declares it; constructors return the concrete type, so that methods can be added later.
- **GO-5** `recover` only turns this package's own panic into an error. Going on after an unknown panic runs on state
  that may be corrupt.
- **GO-6** No `Get` prefix: `Count()`. For slow or failing work, `Fetch` or `Compute`, which warn the caller.
- **GO-7** One command: `main.go` at the root, other packages in `internal/`. `cmd/<name>/` only for a server, several
  commands, or commands beside a library. Split packages by what they provide, not by layer.
- **GO-8** A size hint only when the final size is known, not for an upper bound: it wastes memory and claims a
  measurement. An empty slice is `var s []T`; `[]T{}` only where `nil` would be encoded as `null`.
- **GO-9** Optional settings are a struct parameter. Functional options only when most callers pass none: they cost
  much more code.
- **GO-10** Retired: it is CM-2 in `comments.md`, which loads always.
- **GO-11** Only the `Test` function decides pass or fail: no `assertEqual`, no `checkX(t, …)`. Shared validation returns
  an error or a diff; helpers with `t` do setup. Otherwise the failure loses its context.
- **GO-12** Each subtest runs alone under `-run`. Steps that depend on each other share one body without `t.Run`; cases
  with different logic are separate `Test` functions.
```

**Sources.** GO-1: [Go blog][wrap] and Best Practices, "Placement of %w". GO-2, 3: Best Practices, "Adding information
to errors", "Logging errors". GO-4: Code Review Comments, "Interfaces"; Best Practices, "Interfaces". GO-5: Best
Practices, "Program checks and panics". GO-6: Decisions, "Getters". GO-7: the [layout page][layout]; Best Practices,
"Util packages"; "not by layer" is judgment. GO-8: Best Practices, "Size hints"; Code Review Comments, "Declaring Empty
Slices". GO-9: Best Practices, "Option structure", "Variadic options". GO-10: Guide, "Clarity". GO-11: Best Practices,
"Leave testing to the `Test` function". GO-12: Decisions, "Subtests".

**Left out because Claude gets it right unprompted (judgment, no eval was run):** MixedCaps, initialisms, receiver
names, early return, context first, lower-case error strings, no `panic` for errors, pointer or value receivers,
`crypto/rand`, named results, goroutine lifetimes, few generics, `%q`, name length by scope. Lint covers the first six
anyway. Left out because lint does it: "failed to", `Func(in) = got, want`, `t.Helper`, `t.Context()`, new idioms.

## 6. `.golangci.yml`

<!-- prettier-ignore -->
```yaml
version: "2"

# An allowlist, never `default: all`: a release that adds linters must not turn a green gate red.
linters:
  # This project's exceptions replace the examples here, each with its reason.
  # disable:
  #   - godot # a whole linter
  default: standard
  enable:
    - bodyclose # bugs; silent where there is nothing to check
    - containedctx
    - copyloopvar
    - depguard
    - durationcheck
    - errname
    - errorlint
    - fatcontext
    - forbidigo
    - gocritic
    - godot
    - misspell
    - modernize
    - nakedret
    - nilerr
    - nilnil
    - noctx
    - nolintlint
    - perfsprint
    - predeclared
    - revive
    - thelper
    - tparallel
    - unconvert
    - usestdlibvars
    - usetesting
    # This project's own linters go below this line.
  exclusions:
    # rules:
    #   - path: ^examples/ # a linter, in one directory
    #     linters: [unused]
    #   - linters: [revive] # one message of a linter
    #     text: "^exported:"
    warn-unused: true
  settings:
    depguard:
      rules:
        assertions:
          deny:
            - { pkg: github.com/stretchr/testify, desc: "compare with == or go-cmp; see Go Test Comments" }
    errorlint: { errorf: false } # %v is a legitimate choice: GO-1
    forbidigo:
      forbid:
        - { pattern: '^reflect\.DeepEqual$', msg: "use cmp.Diff from github.com/google/go-cmp" }
    misspell: { locale: US }
    modernize: { disable: [omitzero] } # deletes omitempty, which encoding/json/v2 reads
    nolintlint: { require-explanation: true, require-specific: true }
    revive:
      enable-default-rules: true # naming a rule drops the defaults otherwise
      rules:
        - name: package-naming
          arguments: [{ check-extra-bad-name: true }]
        - name: string-format
          arguments:
            - ['fmt.Errorf[0]', '!/^(failed to|unable to|could not|couldn.t) .*%[vw]$/', 'name the action: "load config: %w"']
            - ['t.Errorf[0],t.Fatalf[0]', '!/^(got|expected|want) /', 'write "Func(%v) = %v, want %v"']

formatters:
  enable: [gofmt, goimports]
```

`errcheck` reports a bare `defer f.Close()` (ran). Keep that: "Do not discard errors using `_` variables" (Code Review
Comments), and for a file that was written, `Close` is where the loss shows. A read-only file takes a reasoned `nolint`.

`usetesting` keeps its defaults. `context-background: true` also reports a `context.Background()` inside `t.Cleanup`, and
`--fix` writes `t.Context()` there, which is canceled before a cleanup runs (ran): the tests stay green and the cleanup
fails.

**Later, each with its trigger.** All are in the same binary, but no existing project runs them.

- `iface` with `opaque`: caught the constructor of GO-4 (ran). Add it when a review finds such an interface again.
- `recvcheck`: caught mixed receivers (ran). Add it at the first mixed type.
- Go 1.28's `scannererr` and `sqlrowserr`: they come with `go vet`; nothing to configure.

## 7. Snippets that prove it

Ran against the file in section 6; a small correct module with a table test passed it with no report. Nine full runs,
five of them without a cache, gave the same 45 findings. One earlier run missed one of the two `t.Errorf` lines, cause
unknown: look into it if a test ever flakes. `tests/gate.test.ts` keeps one snippet for each kind of mistake, not one per rule.

| Broken snippet                                                                             | Caught by                                                             |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| `fmt.Errorf("failed to load config: %w", err)` (keep this one if only one)                 | `revive` `string-format`                                              |
| `t.Errorf("got %d, want %d", …)`; `t.Errorf("expected 5, got %d", …)`                      | `revive` `string-format`                                              |
| `err == io.ErrUnexpectedEOF`; `err.(*os.PathError)`                                        | `errorlint`                                                           |
| `if err := f(); err != nil { return nil }`; `return nil, nil`; bare `os.Remove(p)`         | `nilerr`; `nilnil`; `errcheck`                                        |
| Context in a struct; context as second parameter; `http.Get(u)`                            | `containedctx`; `revive` `context-as-argument`; `noctx`               |
| `package util`, `api`, `models` or `http`; `UserId`; `MAX_LEN`; `func (this *T)`           | `revive` `package-naming`; `var-naming`; `receiver-naming`            |
| Exported function without a comment; "Returns one."; comment without a period              | `revive` `exported`, twice; `godot`                                   |
| `errors.New("Parse failed.")`; `else` after `return`; a variable named `len`               | `revive` `error-strings`; `indent-error-flow`; `redefines-builtin-id` |
| `i := 0; i < n; i++`; `interface{}`; `errors.As(err, &pe)`; `wg.Add(1)` with `go func`     | `modernize` `rangeint`; `any`; `errorsastype`; `waitgroupgo`          |
| `fmt.Sprintf("%d", n)`; naked return in 32 lines; `i := i` in a loop                       | `perfsprint`; `nakedret`; `copyloopvar`                               |
| testify imported; `reflect.DeepEqual`; helper without `t.Helper()`                         | `depguard`; `forbidigo`; `thelper`                                    |
| `os.Setenv` in a test; only the subtest parallel; `t.Fatal` in a goroutine                 | `usetesting`; `tparallel`; `govet`                                    |
| Bare `//nolint`; "Colour"                                                                  | `nolintlint`; `misspell`                                              |
| **Expected misses:** a snippet for each of GO-1 to GO-6 and GO-8 to GO-12; `package model` | Nothing, as intended                                                  |

## 8. What would change this

- **The Go team publishes a style guide,** or closes issue 28782 by moving Effective Go to the blog: revise section 1.
- **Go 1.28,** expected in February 2027: re-run section 7. If golangci-lint then drops `omitzero`, so does the config.
- **Workspace-defined vet checks,** in preview in 1.28 and planned for 1.29: a home for a project's own rules.
- **A public library** instead of a program: GO-1 and GO-4 matter more; consider `iface` from the start.
- **One rule departed from in two projects,** or a linter that catches what one describes: delete the rule.
- **An eval** showing that Claude follows a rule without being told: delete it too. None was tested so.

[spec]: https://go.dev/ref/spec
[rel]: https://go.dev/doc/devel/release
[go126]: https://go.dev/doc/go1.26#go-command
[go128]: https://go.dev/doc/go1.28
[doc]: https://go.dev/doc/comment
[crc]: https://go.dev/wiki/CodeReviewComments
[test]: https://go.dev/wiki/TestComments
[pkg]: https://go.dev/blog/package-names
[layout]: https://go.dev/doc/modules/layout
[gg]: https://google.github.io/styleguide/go/guide
[gd]: https://google.github.io/styleguide/go/decisions
[gb]: https://google.github.io/styleguide/go/best-practices
[eg]: https://go.dev/doc/effective_go
[freeze]: https://go.dev/issue/28782
[faq]: https://go.dev/doc/faq#Is_there_a_Go_programming_style_guide
[wrap]: https://go.dev/blog/go1.13-errors#whether-to-wrap
[uber]: https://github.com/uber-go/guide/blob/master/style.md
[jb]: https://github.com/JetBrains/go-modern-guidelines
[gcl]: https://golangci-lint.run/docs/product/changelog/#v2160
[ref]: https://github.com/golangci/golangci-lint/blob/v2.16.0/.golangci.reference.yml
[revive]: https://github.com/mgechev/revive/blob/v1.17.1/RULES_DESCRIPTIONS.md#var-naming
