---
checked: 2027-01-01
look_by: 2027-07-01
decides:
  - template/.claude/rules/python-style.md
  - template/.ruff.base.toml
  - template/.pyright.base.json
  - template/pyproject.toml.jinja
watches: ruff, pyright, python
---

# Python style

Surveyed 2027-01-01. A dated record: re-check versions before acting on it.

**Question.** Which sources decide how Python is written in a generated project, in what order, what does a tool
enforce, and what is left for an agent to read?

**Answer.** Python's own documentation first, because it alone says what is current; then PEP 8 and PEP 257 for
style; then the typing documentation; then Google's guide for what the others leave open. `ruff format` decides
layout and is not argued with. One ruff and pyright baseline enforces most of it, including three imports that it
bans. Thirteen rules remain in prose, because no rule in ruff or pyright catches them. Where no source decides,
this survey makes no rule of its own: match the standard library, then the surrounding file.

**Method.** Sources read on 2027-01-01, mostly as raw files from their repositories; dates are last commits.
**Ran** means executed that day with Python 3.15.3, ruff 0.17.8, pyright 1.1.414 and pytest 9.2.0. **Judgment**
marks this survey's own reasoning, **UNVERIFIED** what was not confirmed. "Project A" (solutions run by an online
judge) and "project B" (an application) are the two existing projects compared.

## 1. The authorities

| Source                                                                                                                                                                                              | Status, last change                   | What it says about its own standing                                                                                                  | Verdict                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Language reference](https://docs.python.org/3/reference/introduction.html)                                                                                                                         | Official, for 3.15.3; 2026-12-29      | Here you find "the precise rules about a particular area of the language"                                                            | **In, 1st**                                                                                                                                       |
| [Standard library docs](https://docs.python.org/3/library/), [`typing`](https://docs.python.org/3/library/typing.html) included                                                                     | Official; 2026-12-30                  | Marks what is deprecated and what replaces it                                                                                        | **In, 1st**                                                                                                                                       |
| [PEP 8](https://peps.python.org/pep-0008/)                                                                                                                                                          | Active; 2025-04-04                    | "coding conventions for the Python code comprising the standard library"; "project-specific guides take precedence for that project" | **In, 2nd**                                                                                                                                       |
| [PEP 257](https://peps.python.org/pep-0257/)                                                                                                                                                        | Active, Informational; 2024-04-17     | "conventions, not laws or syntax"                                                                                                    | **In, 2nd**, for docstrings                                                                                                                       |
| [Typing best practices](https://typing.python.org/en/latest/reference/best_practices.html) and [modernizing guide](https://typing.python.org/en/latest/guides/modernizing.html)                     | Current; 2025-11-19, 2026-07-22       | "a good default set of recommendations to fall back to"                                                                              | **In, 3rd**                                                                                                                                       |
| [Typing spec](https://typing.python.org/en/latest/spec/meta.html)                                                                                                                                   | Run by the Typing Council; 2026-12-15 | "a specification for the Python type system"                                                                                         | Out of the list: it binds type checkers, and pyright applies it                                                                                   |
| [Google Python Style Guide](https://google.github.io/styleguide/pyguide.html)                                                                                                                       | One company's, public; 2026-12-31     | "a list of _dos and don'ts_ for Python programs"                                                                                     | **In, last**; the only detailed one                                                                                                               |
| [Tutorial](https://docs.python.org/3/tutorial/controlflow.html#intermezzo-coding-style), [FAQ](https://docs.python.org/3/faq/programming.html), [glossary](https://docs.python.org/3/glossary.html) | Official; 2026-12-19, 2026-12-12      | The Tutorial sends the reader to PEP 8 as "the style guide that most projects adhere to"                                             | **In, 1st**, where they state an idiom: a dataclass is "the idiomatic approach" to a record; asking forgiveness is a "common Python coding style" |
| [PEP 20](https://peps.python.org/pep-0020/)                                                                                                                                                         | Active, Informational; 2025-02-01     | "guiding principles for Python's design"                                                                                             | Out: aphorisms cannot settle a conflict                                                                                                           |
| [ruff's docs](https://docs.astral.sh/ruff/formatter/)                                                                                                                                               | 0.17.8, 2026-12-17                    | The formatter's goal is "_not_ to innovate on code style"                                                                            | A tool, not an authority; its formatter owns layout                                                                                               |
| [pytest's good practices](https://docs.pytest.org/en/stable/explanation/goodpractices.html)                                                                                                         | 9.2.0; 2026-12-18                     | On strict options: "you should enable them if you can"                                                                               | **In**, for tests                                                                                                                                 |
| [Packaging guide](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/)                                                                                                    | Maintained by the PyPA; 2026-12-24    | Compares `src` and flat layouts, without a ruling                                                                                    | **In**, for `pyproject.toml` and layout                                                                                                           |

**Why the documentation outranks PEP 8.** They seldom compete, but only the documentation follows each release. The
same reason puts it above accepted PEPs, which "usually are not kept up-to-date once a feature has been fully
implemented" ([What's New](https://docs.python.org/3/whatsnew/3.15.html)), and above the typing site, whose best
practices still say to use `TypeAlias`, which the library docs [deprecated in
3.12](https://docs.python.org/3/library/typing.html#typing.TypeAlias).

**Newer than most habits.** ruff 0.16 raised its default set from 59 rules to
[413](https://astral.sh/blog/ruff-v0.16.0). It now also sorts rules into categories such as `correctness` and
`pedantic`, [in preview only](https://docs.astral.sh/ruff/linter/#rule-categories).

## 2. Conflicts, and the side to take

| Topic                                | Who says what                                                                                                           | Take                                                       | Enforced by                                                                                                                                                                 |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Line length                          | PEP 8: 79, up to 99 if a team agrees. Google: 80. ruff: 88                                                              | 88, the formatter's default                                | `ruff format`. `E501` off: the formatter leaves long comments and strings, so formatted code can still fail it (ran, on project A's config). `W505` checks comments instead |
| Quotes                               | PEP 8: "Pick a rule and stick to it". Google: consistent within a file                                                  | Double, the default                                        | `ruff format`                                                                                                                                                               |
| Names or modules                     | Google: modules only, except typing names. PEP 8: importing a class is "usually okay"                                   | Either; PEP 8 is higher                                    | `F403` stops `*`                                                                                                                                                            |
| Relative imports                     | PEP 8: absolute "recommended", explicit relative "acceptable". Google: never                                            | Absolute                                                   | `TID252`                                                                                                                                                                    |
| Imports inside functions             | PEP 8, FAQ: top of the file. Python 3.15 has [`lazy import`](https://docs.python.org/3/whatsnew/3.15.html)              | Top; `lazy` when a start-up was measured as slow           | `PLC0415`                                                                                                                                                                   |
| `if TYPE_CHECKING:`                  | ruff's `TC001`-`TC003` ask for it. Google: "discouraged"                                                                | None                                                       | `TID251`; `TC` not selected                                                                                                                                                 |
| `Optional`                           | Typing docs: shorthand, `None` last. Google: `\|` "recommended", `Optional` allowed                                     | `X \| None`                                                | `UP007`, `UP045`, `RUF036`                                                                                                                                                  |
| Aliases, generics                    | Library docs, Google on aliases: `type X = …`. Typing best practices: `TypeAlias`. Google's generics example: `TypeVar` | `type X = …`, `class Box[T]`                               | `UP040`, `UP046`, `UP047`                                                                                                                                                   |
| `from __future__ import annotations` | Google: encouraged until unneeded. Typing docs: "unnecessary starting with Python 3.14"                                 | Banned                                                     | `TID251`; no `UP` rule reports it (ran)                                                                                                                                     |
| Return type                          | Typing docs: concrete. Google's example returns `Sequence`                                                              | Abstract in, concrete out                                  | Prose, PY-5                                                                                                                                                                 |
| `Any`                                | Google: use it where a type "should not be expressed". Typing docs: `object` when anything is accepted                  | `object`, narrowed                                         | `TID251` on `typing.Any`                                                                                                                                                    |
| Broad `except`                       | PEP 8: `except Exception` for all program errors. Google: only to re-raise or at an isolation point                     | Google's; PEP 8 describes the spelling, not when to use it | `BLE001`; the rest is PY-3                                                                                                                                                  |
| Exception messages                   | ruff's `TRY003` wants a class per message. Google: `raise ValueError(f'…')`                                             | Google's                                                   | `TRY003` off                                                                                                                                                                |
| `assert`                             | Google: never to validate; pytest needs it                                                                              | Tests only                                                 | `S101`, off in `tests/`                                                                                                                                                     |
| Comprehensions                       | Library docs: allowed with several `for`. Google: one `for`, one filter. No higher source rules on style                | Google's                                                   | Prose, PY-7                                                                                                                                                                 |
| Test style                           | pytest: functions and `assert`. Google also shows `unittest`                                                            | pytest                                                     | `PT009`, `PT027`                                                                                                                                                            |

`ruff format` rewrites `except (A, B):` as `except A, B:` for Python 3.14 and later (ran). That is correct syntax:
do not "repair" it. Google's `pylint` is replaced by ruff, already in use.

## 3. Comments, docstrings and messages

What needs one, and what it says:

| Topic                          | Who says what                                                                                                                                     | Take                                                                                                                                                                                                 | Enforced by                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Which objects need a docstring | PEP 257: everything public, `__init__` too. Google: public API, nontrivial size or non-obvious logic                                              | PEP 257 is higher: every public module, class, function, method and `__init__`. On other magic methods no source rules; the standard library documents 13 of 253 `__repr__` (ran), so they stay free | `D1`, without `D105`                                                                |
| Private helpers                | PEP 8: no docstring needed, but "a comment that describes what the method does" after the `def`. Google: a docstring if nontrivial or non-obvious | PEP 8 is higher: at least that comment; a docstring does the same job                                                                                                                                | Nothing; `D1` skips `_names` (ran)                                                  |
| Overrides, overloads           | Google: `@override` replaces the docstring                                                                                                        | Same; an `@overload` has none                                                                                                                                                                        | `D102` accepts it (ran); `D418`                                                     |
| Tests                          | Google: not required; one that adds nothing "should not be used"                                                                                  | Only for an unusual setup                                                                                                                                                                            | `D` off in `tests/`                                                                 |
| Scripts                        | PEP 257: "usable as its 'usage' message"                                                                                                          | The module docstring, passed to `argparse`                                                                                                                                                           | `D100` that it exists                                                               |
| Sections                       | PEP 257: no format. Google: `Args:`, `Returns:`, `Raises:`, omitted when name and signature are enough                                            | Google's, only when they add something                                                                                                                                                               | `convention = "google"`; `D417` once `Args:` exists. `:param x:` passes (ran): PY-9 |
| Types in the text              | Google: only "if the code does not contain a corresponding type annotation"                                                                       | Never, since everything is annotated                                                                                                                                                                 | `limit (int):` passes (ran): PY-9                                                   |
| `#` comments                   | PEP 8: ones that contradict the code "are worse than no comments". Google: "never describe the code"                                              | Say why                                                                                                                                                                                              | PY-10                                                                               |
| Commented-out code             | Neither guide. ruff: "dead code"                                                                                                                  | None                                                                                                                                                                                                 | `ERA001`                                                                            |
| TODO                           | Google: `# TODO(link): text`, not a person's name; the older `# TODO: link - text` is "discouraged"                                               | Google's, with a full `https://` link or `#123`                                                                                                                                                      | `TD`, without `TD002`, which asks for an author. PY-12                              |
| Silencing a check              | Typing spec: codes in `# type: ignore[…]` are optional for checkers. Google: explain it unless the name is clear                                  | Rule and reason: `# noqa: S101 - why`, `# pyright: ignore[rule] - why` (both ran)                                                                                                                    | Rule: `PGH003`, `PGH004`. Stale: `RUF100`, pyright. Reason: PY-13                   |

**The small conventions.** "Sampled" counts Python 3.15.3's standard library (485 files, without tests, `idlelib` and
encoding tables; ran). It shows habit, not a rule.

| Kind                    | First letter                                 | Final period        | Source                                                                                                            | Enforced by                                                         |
| ----------------------- | -------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Docstring summary       | Upper; an identifier keeps its case          | Yes, or `?`, `!`    | PEP 257: "a phrase ending in a period". Google allows all three marks. Sampled: 95% upper, 87% period             | `D403`, which passes `json.loads …` and `row_count …` (ran); `D415` |
| Its mood                | "Return", not "Returns"                      |                     | PEP 257: "as a command". Google: either, consistent in a file. PEP 257 is higher. Sampled: 1,192 to 243           | `D401`; the Google convention turns it off, so name it (ran)        |
| `Args:` entry           | Upper                                        | Yes                 | No rule; Google's examples                                                                                        | Nothing (ran)                                                       |
| Comment on its own line | Upper; "never alter the case of identifiers" | Yes, full sentences | PEP 8. Sampled: 70% upper, 41% period                                                                             | Nothing: PY-10                                                      |
| Comment after code      | Upper                                        | No, if a fragment   | PEP 8 on case. **No rule on the period**: PEP 8's examples have none. Sampled: 7% period                          | Nothing: PY-10                                                      |
| Exception message       | Mostly lower                                 | No                  | **No source decides**; Google's examples vary. Sampled (3,030): 53% lower, 37% upper, 6% period                   | Nothing: PY-11                                                      |
| `assert` message        | Mostly lower                                 | No                  | No source. Sampled (110): 60% lower, 32% upper, 5% period                                                         | As above                                                            |
| `argparse` help         | Either                                       | Seldom              | No source. Sampled (209): 46% lower, 53% upper, 17% period. `argparse`'s own is "show this help message and exit" | As above                                                            |
| Log message             | Either                                       | No                  | No source; the logging HOWTO mixes both. Sampled (97): 26% lower, 39% upper, 35% start with a value; 6% period    | As above                                                            |

- **Messages get no house rule.** PEP 8 says that "consistency within one module or function is the most important", so
  PY-11 records the habit and then defers to the file.
- **`EM` does not help:** it only asks for the text in a variable first. `D400` is stricter than `D415` and is off
  under the Google convention, as is `D404`, whose case ("This function …") `D401` reports too (ran).
- **Blank lines:** one after the summary (`D205`), none before or after a function's docstring (`D201`, `D202`), one
  after a class's, which `ruff format` inserts (ran). Two spaces before a comment after code and one after `#` are the
  formatter's work too (ran).
- **Width:** Google wraps comments at 80. PEP 8 is higher: a longer code line is fine "provided that comments and
  docstrings are still wrapped at 72 characters". The standard library keeps 79% of its comment lines within 72 (ran).
  The formatter does not wrap them, so `W505` with `max-doc-length = 72` checks them. It passes long links, `noqa`
  reasons and comments after code (ran).
- **`ERA` is on despite noise:** 35 reports on pytest's source, by this survey's reading about a third dead code and
  the rest examples in comments (ran). Put an example in a docstring.
- **`TD003` must recognize the link.** `TODO(https://…)` and `TODO(#123)` pass; Google's own `TODO(example.com/12345)`
  and `TODO(ABC-123)` do not (ran). The risk is an agent that invents a link, hence PY-12.
- **Off:** `FIX`, which bans every TODO, and `DOC`, which compares sections with the code but is in preview and asks
  for `Returns:` everywhere.

## 4. The configuration, and why

**Versions.** Python 3.15.3 (2026-12-08), ruff 0.17.8 (2026-12-17), pyright 1.1.414 (2026-09-10), pytest 9.2.0
(2026-10-27). Pin tools exactly: ruff's [minor releases](https://docs.astral.sh/ruff/versioning/) may promote and
change rules.

**The two existing configs.** Both use pyright strict, ruff's default layout and the same core families. Neither
ruff config catches a blind `except Exception`, a bare `# noqa`, an f-string in a logging call, `Any`, or a missing return type
(ran).

| Setting                                                  | Project A | Project B                          | Baseline                                          |
| -------------------------------------------------------- | --------- | ---------------------------------- | ------------------------------------------------- |
| `E F I N UP A B C4 SIM PIE PERF FURB RUF`                | yes       | yes                                | yes                                               |
| `W D PT RET TRY S`                                       | no        | yes                                | yes                                               |
| `BLE ANN PGH ERA TD G LOG TID PLC PLE PLW ASYNC PYI T10` | no        | no                                 | **new**                                           |
| `E501`                                                   | on        | off                                | off                                               |
| `W191`, `D206`, `D300` ignored                           | no        | yes                                | not needed: no formatter warning without it (ran) |
| pyright beyond strict                                    | no        | no                                 | **three settings**                                |
| pytest                                                   | none      | strict markers, config and `xfail` | `strict = true`, `importlib`                      |

**One project only.** `N802`, `N803`, `A002` off and `builtins` (the judge owns those names); no `D` where the code
may hold no prose; `allowed-confusables` for a non-English interface; excluded third-party folders; type stubs.
`DTZ` belongs to a project that stores or compares times: ruff took most of it out of its defaults in 0.17.0.

**Why not `ALL`.** ruff: it "will implicitly enable new rules whenever you upgrade", and it holds rules that
contradict each other. On pytest's own source (about 39,700 lines) `ALL` gave 5,654 reports, ruff's defaults 243
(ran). **Why not the defaults alone:** they leave out `S101`, `PGH003`, `TRY300`, `G004` and `PLC0415` (ran), and
they change with a minor release.

**Left out:** `TC` (section 2); `PTH`, `EM` and `ARG`, which ruff itself files under `pedantic` almost
entirely; `COM` and `Q`, which overlap with the formatter; `S603` and `S607`, which report ordinary subprocess
calls. ruff says of `S603`: "Prone to false positives".

**pyright.** Strict leaves twelve checks off. Two are worth having: `reportImplicitOverride` (Google relies on
`@override` too) and `reportUnnecessaryTypeIgnoreComment` (stale exceptions go). `enableTypeIgnoreComments = false`
leaves one syntax for exceptions, and `PGH003` makes it name its rule.

**A project's exceptions.** `extend` takes the template's rules in, and the project's `ignore` and
`extend-per-file-ignores` add to them. Its `select` would replace the template's `select` and `ignore` both, and its
`per-file-ignores` the template's (ran, ruff 0.17.8). In pyright, "Top-level keys within this configuration
overwrite top-level keys in the base configuration"
([docs](https://github.com/microsoft/pyright/blob/main/docs/configuration.md)), and each check is such a key (ran for
`reportImplicitOverride`, pyright 1.1.414).

**pytest.** `strict = true` is [new in 9.0](https://docs.pytest.org/en/stable/explanation/goodpractices.html#using-pytest-s-strict-mode) and covers markers, config keys, duplicate test IDs and `xfail`. pytest
recommends it only with a pinned version, which the template has, and `importlib` mode "for new projects".

## 5. What stays in prose

The thirteen rules are in section 6(b), with one or more snippets each in section 8. With every ruff rule and preview on,
and every pyright check on, no report named the fault (ran), so each is a real gap today.

**Dropped, because Claude does them anyway (judgment, UNVERIFIED: no agent session was run):** f-strings, `with`, `pathlib`, `enumerate` and
`zip`, `is None`, no mutable defaults, truth tests, generators, context managers, `snake_case`, import groups, the main guard, `deque` for queues, `tmp_path`, plain
`assert` in tests. Most also have a lint rule. Project A's rules on short names, index variables and recursion depth
belong to that project.

**Idiomatic, not translated.** Lint covers part of it: `UP`, `FURB`, `C4`, `PERF` and `SIM` modernize what they know.
Every rule and check passed these habits from other languages (ran): an error value returned beside the result (Go),
a class of `@staticmethod`s and a getter for a plain attribute (TypeScript, Java), and `if not path.exists()` before
the read. PY-2, PY-3 and PY-8 name them. That a strong model still writes them is judgment, UNVERIFIED.

**The newest idiom is limited by pyright too.** Two forms that Python 3.15.3 runs are rejected by pyright 1.1.414 (ran):
`[*row for row in rows]` and `frozendict({"a": 1})`. No ruff rule proposes the first, not even in preview (ran). Until
pyright accepts them, use `itertools.chain.from_iterable` and a plain `dict` typed as `Mapping`.

## 6. Text ready to paste

**(a) `AGENTS.md`**

Short, because the template never updates that file. The order itself lives in the rules file.

```markdown
- **Python style:** `make check` decides what a tool can decide. The rest is in `.claude/rules/python-style.md`: the
  authorities in order, and the rules no tool checks.
```

**(b) `.claude/rules/python-style.md`**

```markdown
---
paths: ["**/*.py", "**/*.pyi"]
---

# Python style

A rule listed under Departures in `AGENTS.md` does not apply here.

## Authorities

Where they disagree, the higher one wins. The project's configuration comes before all of them.

1. The language reference and the standard library documentation, for the version in `pyproject.toml`; the Tutorial,
   FAQ and glossary where they state an idiom.
2. PEP 8, and PEP 257 for docstrings.
3. The typing documentation's best practices.
4. The Google Python Style Guide.

Layout is `ruff format`'s. For tests, the pytest documentation; for packaging, the Python Packaging User Guide. Where
no source decides, match the standard library, then the surrounding file. Not authorities: PEP 20, PEPs that are already
implemented, blog posts.

Write Python as a maintainer of its standard library would, never a pattern carried over from another language. The
rules below are the ones that ruff and pyright cannot see.

## Language

- **PY-1** Use the newest form that the Python version in `pyproject.toml` allows, and nothing for older ones: no
  `typing_extensions`, no fallback import, no version check. That version may be newer than you remember, so read its
  What's New before you write a helper or rule a feature out. If pyright rejects a form that is valid, use the older
  form; do not silence it. (standard library documentation)

## Errors

- **PY-2** Try the operation and catch its exception; do not ask first. `if path.exists():` before a read is a race and
  says everything twice. The `try` body holds only the call that can fail, and what follows goes in `else`. (glossary,
  EAFP; PEP 8)
- **PY-3** Report failure by raising, never with an error value or a `(result, error)` pair. A handler re-raises, or
  does something that the caller can tell from success: logging and then returning `None`, `0` or an empty list turns a
  failure into wrong data. (Google 2.4)

## Types

- **PY-4** Data from outside (JSON, environment, HTTP) is `object` until it is checked, once, where it enters, and
  leaves that function as a dataclass, the idiomatic record. `cast` only right after the check that proves it: pyright
  believes a wrong `cast`. (Tutorial 9.7; typing best practices)
- **PY-5** Parameters take the abstract type (`Iterable`, `Sequence`, `Mapping`); returns give the concrete one
  (`list`, `dict`). Callers can then pass anything that works and use all they get. (typing best practices)
- **PY-6** Branch over an enum or a union with `match` and no `case _`. pyright reports a missing case there, and says
  nothing about an `if` chain.

## Structure

- **PY-7** A comprehension has one `for` and at most one `if`; anything more is a loop. To flatten, use
  `itertools.chain.from_iterable`. (Google 2.7)
- **PY-8** Start with functions in a module. Write a class only when it holds state; no `@staticmethod`, no getter that
  only returns an attribute. Nest a function only when it uses a local variable of the outer one. (Google 2.6, 2.17,
  3.15)

## Comments, docstrings and messages

- **PY-9** A docstring says what the signature cannot: units, side effects, what is raised and when. Use `Args:`,
  `Returns:` and `Raises:`, never `:param:`, and leave them out when they would only repeat the names. Never repeat a
  type: the annotation is checked, the copy goes stale. (PEP 257; Google 3.8.3)
- **PY-10** A `#` comment on its own line is a sentence with a period; after code, a fragment without one. Both start
  with a capital, unless an identifier comes first. (PEP 8; Google 3.8.5)
- **PY-11** No guide decides the form of messages. Match the standard library, then the surrounding file: messages end
  without a period, and those of exceptions and `assert` mostly start in lower case.
- **PY-12** Write `# TODO(https://…): Do this when that ships.` only with a link that exists; never invent one to pass
  the check. Without a link, finish the work or say in your answer what is left. (Google 3.12)
- **PY-13** Fix the code before you silence a check. If you must, name the rule and give the reason on the same line:
  `# noqa: S101 - the caller has checked it`. (Google 2.1)
```

**(c) `pyproject.toml`** (project and build tables left out; ran as written)

```toml
[dependency-groups]
# The template takes pyright from npm: the package on PyPI is a wrapper that
# downloads that one, and every project has pnpm already.
dev = ["pytest==9.2.0", "ruff==0.17.8"]

[tool.ruff]
# Prettier owns Markdown; ruff would format its code blocks too.
extend-exclude = ["*.md"]

[tool.ruff.lint]
select = [
  "F", "E", "W", "PLE", "PLW", "B", "ASYNC", "T10", "RUF", # mistakes
  "BLE", "TRY", "G", "LOG", "S", # errors, logging, security
  "I", "TID", "PLC", "N", "A", # imports and names
  "ANN", "PYI", "UP", "FURB", # types and current idiom
  "C4", "PIE", "PERF", "RET", "SIM", # simpler code
  "D", "D401", # docstrings; the Google convention alone turns D401 off
  "PT", # tests
  "ERA", "TD", "PGH", # dead code, TODO form, exceptions that name no rule
]
ignore = [
  "E501", # the formatter owns line length; W505 checks comments
  "D105", # no source asks for docstrings on magic methods
  "TRY003", # ValueError with a message is the idiom
  "S603", "S607", # report ordinary subprocess calls
  "TD002", # a TODO names a link, not a person
]

[tool.ruff.lint.per-file-ignores]
"tests/**" = ["D", "S101"]

[tool.ruff.lint.pycodestyle]
max-doc-length = 72 # PEP 8, for comments and docstrings; the formatter does not wrap them

[tool.ruff.lint.pydocstyle]
convention = "google"

[tool.ruff.lint.flake8-tidy-imports]
ban-relative-imports = "all"

[tool.ruff.lint.flake8-tidy-imports.banned-api]
"__future__.annotations".msg = "Annotations are lazy since Python 3.14."
"typing.Any".msg = "Use object and narrow it, or a type parameter."
"typing.TYPE_CHECKING".msg = "Import at the top; if that is a cycle, move the shared type."

[tool.pyright]
include = ["src", "tests"]
pythonVersion = "3.15" # the same release as requires-python
typeCheckingMode = "strict"
enableTypeIgnoreComments = false
reportImplicitOverride = "error"
reportUnnecessaryTypeIgnoreComment = "error"

[tool.pytest]
strict = true
testpaths = ["tests"]
addopts = ["--import-mode=importlib", "-ra"]
```

A module that reads JSON, with two tests, passes all four commands unchanged (ran).

## 7. Snippets that prove it

Keep these as test fixtures. All failed as listed (ran).

| Broken snippet                                                                                       | Caught by                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `except Exception: return 0` (keep this one if only one)                                             | `BLE001`                                                                                    |
| `seen: list[str] = []` as a default; `raise` in `except` without `from`                              | `B006`; `B904`                                                                              |
| `return True` at the end of a `try` body                                                             | `TRY300`                                                                                    |
| `Optional[str]`; `Union[int, str]`; `List[int]`                                                      | `UP045`; `UP007`; `UP006`, `UP035`                                                          |
| `X: TypeAlias = …`; `class Box(Generic[T])`; `def f(x: list[T])` with a `TypeVar`                    | `UP040`; `UP046`; `UP047`                                                                   |
| `from __future__ import annotations`; `dict[str, Any]`; `if TYPE_CHECKING:`                          | `TID251`                                                                                    |
| `from os import *`; `from .other import x`; `import json` in a function                              | `F403`; `TID252`; `PLC0415`                                                                 |
| No return type; `# type: ignore`; bare `# noqa`                                                      | `ANN201`; `PGH003`; `PGH004`                                                                |
| `logging.warning(f"…")`                                                                              | `G004`, `LOG015`                                                                            |
| `assert` in `src`; `shell=True` with an f-string; `subprocess.run` without `check`                   | `S101`; `S602`; `PLW1510`                                                                   |
| `"""Returns the text."""`; public class or `__init__` without a docstring; one argument undocumented | `D401`; `D101`, `D107`; `D417`                                                              |
| `"""return the row."""`; no final period; no blank line after the summary; one before the docstring  | `D403`; `D415`; `D205`; `D201`                                                              |
| `"""signature(a) -> int."""`; `""""""`; docstring on an `@overload`                                  | `D402`; `D419`; `D418`                                                                      |
| `# print("old")`; comment of 112 characters; `# noqa: S101` where nothing is reported                | `ERA001`; `W505`; `RUF100`                                                                  |
| `# TODO: Use the bulk endpoint.`; `# FIXME(…)`; `# todo(…)`; `# TODO(…) no colon`                    | `TD003`; `TD001`; `TD006`; `TD004`                                                          |
| `time.sleep()` in `async def`; task not kept; `breakpoint()`                                         | `ASYNC251`; `RUF006`; `T100`                                                                |
| `getValue`; `self.assertEqual`                                                                       | `N802`; `PT009`                                                                             |
| `match` over an enum with a case missing; override without `@override`                               | pyright `reportMatchNotExhaustive`; `reportImplicitOverride`                                |
| Unused `# pyright: ignore[…]`; coroutine not awaited; `len()` of `str \| None`                       | pyright `reportUnnecessaryTypeIgnoreComment`; `reportUnusedCoroutine`; `reportArgumentType` |
| Misspelled marker; duplicate parameter IDs; unknown config key                                       | pytest `strict`                                                                             |

## 8. Expected misses

With the baseline, nothing reports these (ran). When one is caught after an upgrade, delete its prose rule.

- **PY-1:** `try: import tomllib` with `except ImportError: tomllib = None`.
- **PY-2:** `return handle(table[key])` inside `try … except KeyError`; `if not path.exists(): return None`.
- **PY-3:** `logger.warning(…)`, then `return None`, in `except ValueError`; `return 0, "not a number"`.
- **PY-4:** `cast("dict[str, int]", json.loads(text))`. **PY-5:** `def total(prices: list[float])`.
- **PY-6:** an `if`/`elif` over an enum with one member missing; a `match` that hides it behind `case _`.
- **PY-7:** two `for` and two `if` in one comprehension. **PY-8:** a nested function that uses no local; a class of
  `@staticmethod`s; `get_balance()` for `self._balance`.
- **PY-9:** `Args: user_id: The user id.`; `limit (int): …`; `:param limit: …`.
- **PY-10:** `# Add the fee to the sum of the prices.` above that very line; `# lowercase fragment`.
- **PY-11:** `raise ValueError("N must not be negative.")`; the same form in a log call and in `help=`.
- **PY-12:** `# TODO(https://example.com/12345): …`, an invented link. **PY-13:** `# noqa: S101` without a reason.

## 9. What would change this

- **pyright stops keeping up: ty.** ty has been [stable since
  1.0.0](https://github.com/astral-sh/ty/blob/main/CHANGELOG.md) (2026-12-01) and is at 1.5.0. pyright stays, but
  1.1.414 predates Python 3.15 and rejects two valid forms (section 5; one is an [open
  issue](https://github.com/microsoft/pyright/issues/11742)). Its repository was active until 2026-12-10, without
  a release since September. Trigger: a Python feature that a project needs is still rejected after the next pyright
  release. Then run section 7 under ty first.
- **ruff's categories leave preview:** `select` could shrink to a few categories plus named rules. The same release
  may make `# ruff: ignore[…]` the standard form, which preview already asks for (ran); PY-13's example then changes.
- **A project below Python 3.14:** remove the `__future__` ban, and set both versions.
- **`DOC` leaves preview:** check `Raises:` against the code with `DOC501` and `DOC502`.
- **The first real boundary with many fields:** a validation library such as pydantic, instead of checks by hand.
- **Many justified `Any` exceptions,** for example with an untyped library: lift that ban in that project.
- **Warnings that hide real faults:** `filterwarnings = ["error"]` in pytest.
- **Two projects depart from one rule:** the rule is wrong; fix it here.
