---
checked: 2027-01-01
decides:
  - template/docs/harness.md.jinja
watches: gremlins
---

# Mutation testing as an option for Go projects

Surveyed 2027-01-01, for a public Copier template that generates small projects, written mostly by Claude Code and kept
by one maintainer. Sources were opened that day; quotes are exact. **Ran** marks what was tried that day on macOS with
Go 1.27.5. **Judgment** is this survey's own; UNVERIFIED was not confirmed. That it is optional, off by default and for
Go first was decided before.

## Answer

1. **Do not ship it yet, not even as a Copier question.** Document the trigger and the text to paste (section 5). Every
   file it touches belongs to the project, so turning it on needs nothing from the template.
2. **Tool: gremlins v0.10.2**, by hand, on the lines a change touches. One Make target, no script.
3. **Trigger:** a wrong answer from the code is a security hole or lost data; or a bug passed a test that ran its line. `docs/harness.md` says it in
   fewer words.
4. **No target score, never in `make check`.** A survivor is a question, and most accepted ones need no record.
5. **Known hole:** gremlins removes no statement and no side of `&&`, so it misses some untested guards.

## 1. The Go tools today

Dates are from tags and commits. All seven ran on Go 1.27.5 with a generic type.

- **[gremlins][gremlins]: use this.** v0.10.2, 2026-12-24, Apache-2.0, two active maintainers, eight releases in
  December.
  - Speed: only the tests that reach a mutant, in parallel, with `go test -overlay`, so the source stays untouched.
    `--schemata` builds all mutants at once; it is planned as the default for 0.12.0 ([releases][grel]).
  - Changed code: `--diff <ref>`, by line, uncommitted files included. Accepted: `//nomutant:<type> reason`.
  - Exit codes: 0 even with survivors, 10 below a threshold, 13 if a mutant rerun alone lived ([usage][usage]).
  - Against it: 0.x, and scores move between releases. Dropping a side of `&&` is planned for v0.12.0 ([#481][g481]),
    removing statements for v0.13.0 ([#358][g358]), both without a date.
- **[avito-tech/go-mutesting][avito]: what pulsar uses.** Tag v2.3.1, 2025-12-26, MIT. Since then one update, for Go
  1.27, on 2026-10-02. It has both operators that gremlins lacks.
  - It writes each mutant over the source file, one at a time, and has no mode for changed code.
  - Exit 0 with survivors ([#16][a16]). It reads exit code 1 of `go test` as killed, also when the build failed
    ([source][amain]; ran). So it needs a wrapper script and a separate working tree.
  - Accepted: comments, or checksums, but "a change in the original source code will change all checksums".
  - It printed a false `undefined: Check` on a package of two files (ran; [#59][a59], open).
- **[mutago][mutago]:** a fork of it, begun 2026-05-29, v2.10.47, MIT. Adds changed lines, a baseline file and score
  gates. One author, 12 stars. The closest replacement if the missing operators matter most.
- **Not chosen,** all MIT: [gomagi](https://github.com/nao1215/gomagi) v0.11.1 (fastest here, 42 kinds of mutant, but a
  month old); [gomu](https://github.com/sivchari/gomu) v0.3.0 (slowest here, left a history file in the project);
  [gomutants](https://github.com/gomutants/gomutants) v0.8.0 (34 of 60 mutants timed out in the sandbox, cause not
  looked for); [ooze](https://github.com/gtramontina/ooze), last tag 2023 (a library that enters the project's own
  `go.mod`). The first three have a mode for changed code and ways to accept or exclude mutants; all can fail below a
  score.

**What gremlins missed (ran).** On a sample with planted gaps: a guard that no test reached, `&& !admin` that no test
needed, and an assignment that no test read. go-mutesting showed all three; a coverage report shows the first. On a copy
of one pulsar file, with only its package's tests and one of them skipped, 15 of go-mutesting's 82 mutants lived, three
of them terms of one format check; gremlins reported one survivor.

**Why gremlins all the same (judgment).** It does the job with one command that an agent can run on each important
change. A stronger tool that needs scripts and a second working tree gets run less.

## 2. Value and cost

**Google.** "Mutants are only generated for lines that are changed", only where tests cover them, and "only a single
mutant in a line is ever produced": a median of 7 per change, against 820. Leaving out logging, timing and the like
raised the share that developers found useful from 15% to 89% ([2021a][google1]). For 1,043 of 1,502 important bugs
(70%), a mutant linked to the bug would have been reported on the change that introduced it ([2021b][google2]). Google's
scale and filters are not ours.

**Tests by agents can look good and check little.**

- On 165 programs, the best agent, on Claude Opus 5, killed 55.5% of mutants with 96.1% valid tests ([2610.13065][tsb]).
- In eight agent-assisted industrial projects, up to 30% of assertions "check only that a value is present", and some
  fully covered files killed no mutant. Whole-project scores ran from 60.9% to 96.2% ([2612.22284][pinto]; one author).
- In Böckeler's small experiment agents reached 77% to 94%, with or without TDD ([article][tdd]).

**Does it help an agent? Some evidence, none for Opus 5.6.**

- On 50 Java bugs, a model shown surviving mutants found 54% of the faults, or 46% with a classical tool's mutants;
  shown only coverage, 34% ([2602.08146][advertest]; an open model).
- At Meta, engineers accepted 73% of the tests a model wrote to kill mutants ([2501.12862][ach]).
- Thoughtworks moved it to Adopt in November 2026, as a guardrail for generated tests, on "specific internal packages"
  or "recently changed code" ([Radar][radar]).

## 3. Where and when

- **Where:** changed lines, in packages the project names as critical. Run each in full once at the start: changed lines
  never reach old tests. One project above passed its 70% gate that way, while its whole code scored 60.9%.
- **When:** by hand, for a change that the `review-change` skill calls important, after `make check` and before the
  review. Not scheduled, since nobody reads a report they did not ask for; not at a release, which is too late to
  remember what the code should do (**judgment**).

**Never in `make check`: confirmed, but not mainly for time.** Ran with gremlins:

- Sample, tests alone 0.4 s: one changed line 3 s, all 22 mutants 12 s.
- Copied pulsar package, tests alone 0.5 s: 198 mutants in 69 s, or 3 s with `--schemata` and the same verdicts.
- pulsar's own record, of 2026-11-11, with go-mutesting, all tests and a database: 1,366 mutants in 5 hours 41 minutes.
- **The better reason:** two of the sample's six survivors change nothing a caller can see, so no test can kill them. A
  gate would stay red until someone wrote a pointless test or a suppression.

## 4. Survivors

- **No target.** Google found the score "neither concrete nor actionable, and it does not guide testing"
  ([2021a][google1]).
- **Three answers:** test behavior a caller can see, with the expected value from the requirement and not from the code;
  simplify, if the line does nothing; or leave it and give the reason in the reply. A new test that fails on the real
  code found a bug: say so first.
- **Against pointless tests:** none for a log line, a capacity or an internal detail. Google warns of tests whose
  "change-detector nature" causes "brittle tests and false alarms" ([2021a][google1]), and counts on reviewers "to push
  back on low quality tests, specifically written to kill mutants" ([2021b][google2]).
- **Recording:** on changed lines a survivor does not return after the merge, so the reply is enough. Use `//nomutant:`
  with a reason only where a package is run in full repeatedly. It passed gofmt and the template's golangci-lint
  settings (ran, v2.16.0). No baseline file, no table of survivors: line numbers go stale.

## 5. The smallest shape

The four tests of [right-sizing.md](right-sizing.md), section 5: **A failure or a requirement:** half; weak agent tests
are measured elsewhere, not yet seen in a generated project. **Nothing else does it:** mostly; coverage does not, but
Claude can break a line by hand. **Nearly every project on day one:** no. **We would notice if it stopped:** yes; a
planted weak test must leave a survivor. So: **a documented trigger.** A question adds branches to several files and an
answer to test, for text pasted once.

**(a)** The maintainer pins the tool in the module for Go tools, `tools/go.mod`, which must exist (network):
`go get -tool -modfile=tools/go.mod github.com/go-gremlins/gremlins/cmd/gremlins@v0.10.2`

**(b) `project.mk`** (ran with GNU Make 3.81, offline after the download)

```make
# gremlins changes one operator at a time and runs the tests that reach it.
# LIVED: no test noticed. Not in CHECKS, since a survivor needs a judgment.
# A whole package: make mutation MUTATION_BASE= MUTATION_PACKAGES=./internal/auth
MUTATION_BASE ?= origin/main

.PHONY: mutation
mutation: ## Changes to the code that no test notices, since origin/main; by hand
	go tool -modfile=tools/go.mod gremlins unleash --diff='$(MUTATION_BASE)' --output-statuses lct --output-diff-statuses l $(MUTATION_PACKAGES)
```

**(c) `AGENTS.md`, under Working**

```markdown
- After an important change in `internal/auth`, run `make mutation`. For each survivor: test the behavior a caller
  sees, or simplify the code, or leave it and give the reason in your reply. No test that only repeats the code, no target
  score. It does not remove guards or one side of `&&`: break those by hand and run the tests.
```

**(d) `docs/harness.md`, under Sensors, computational**

```markdown
### `make mutation`

- **Why:** Tests that run a line and would not notice if it were wrong. Agents write such tests, and coverage does not
  show them. Google runs it on changed code, and Thoughtworks advises that
- **Proof:** None yet in this project. On first use, weaken one assertion and see a survivor
- **Misses:** Removed statements, removed terms of `&&` and `||`, and old code. Nothing makes anyone run it
- **Remove when:** Three important changes in a row bring no test worth keeping
```

**A question later,** once two projects have pasted this: `mutation`, `bool`, default `false`, only with Go. "Will it
have code where a mistake is a security hole or lost data? Adds `make mutation`, run by hand". It adds (a) to (d).

**Left out as pulsar's own:** the exec script and configuration, which repair go-mutesting's verdicts and tell a full
database from a failing test; the separate working tree and the changed-packages script, which `-overlay` and `--diff`
replace; `mutation-all`; the record of scores and classes.

## 6. TypeScript and Python, later

[Stryker](https://www.npmjs.com/package/@stryker-mutator/core) for TypeScript;
[mutmut](https://pypi.org/project/mutmut/) before [cosmic-ray](https://pypi.org/project/cosmic-ray/) for Python, not
compared. All three released in December 2026. Same trigger, in a project in that language; survey the tool then.

## 7. The best argument against, and what would change this

**Use go-mutesting, or nothing.** The code that justifies this option is made of guards and `&&`, where gremlins sees
least. A clean run gives false comfort exactly where it matters. **Why gremlins still (judgment):** the gap is written
where the agent reads it, and breaking a guard by hand takes one edit; the scripts would have to live in every project.

- gremlins ships #481 and #358: turn both on, and drop the last sentence of (c).
- Neither by mid-2027, or a guard bug gets past it: try mutago or gomagi.
- A trial on real changes brings only pointless tests: delete this option.

**Where this differs from pulsar's documents.** They choose go-mutesting for its two operators, to measure critical
packages for hours; that still holds there. The need here is changed lines, small projects and no scripts. New: the
trial of seven tools, `--schemata`, the false type error, and most of the studies of agents' tests.

## 8. Not confirmed

- UNVERIFIED: that this improves tests by Opus 5.6 (no study found, no agent session run); the target under the
  template's own sandbox settings, since it ran with the Go caches moved to a writable folder; databases, build tags and
  tests in other packages.
- One sample, one copied package, one run each. `--schemata` was compared on that package only; v0.10.1 fixed wrong
  results in it ([releases][grel]). The papers were searched, not read in full, and most are preprints.

[gremlins]: https://github.com/go-gremlins/gremlins/tree/v0.10.2
[grel]: https://github.com/go-gremlins/gremlins/releases
[usage]: https://github.com/go-gremlins/gremlins/blob/v0.10.2/docs/docs/usage/commands/unleash/index.md
[g481]: https://github.com/go-gremlins/gremlins/issues/481
[g358]: https://github.com/go-gremlins/gremlins/issues/358
[avito]: https://github.com/avito-tech/go-mutesting/tree/9ce5f731e32140feacf391dc683ff8bd32c3aa41
[amain]: https://github.com/avito-tech/go-mutesting/blob/9ce5f731e32140feacf391dc683ff8bd32c3aa41/cmd/go-mutesting/main.go
[a16]: https://github.com/avito-tech/go-mutesting/issues/16
[a59]: https://github.com/avito-tech/go-mutesting/issues/59
[mutago]: https://github.com/quality-gates/mutago
[google1]: https://ar5iv.labs.arxiv.org/html/2102.11378
[google2]: https://ar5iv.labs.arxiv.org/html/2103.07189
[tsb]: https://arxiv.org/html/2610.13065v1
[pinto]: https://arxiv.org/html/2612.22284v1
[tdd]: https://martinfowler.com/articles/exploring-gen-ai/tdd-in-the-agent-loop.html
[advertest]: https://arxiv.org/html/2602.08146v3
[ach]: https://arxiv.org/html/2501.12862v1
[radar]: https://www.thoughtworks.com/radar/techniques/mutation-testing
