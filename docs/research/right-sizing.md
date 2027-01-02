---
checked: 2027-01-01
look_by: 2027-04-01
decides:
  - template/.claude/rules/scope.md
  - template/AGENTS.md.jinja
watches: claude-code
---

# Keeping agents from over-engineering

Surveyed 2027-01-01, for a public Copier template that generates small Go, TypeScript, Python, Terraform and SQL
projects, written mostly by Claude Code and kept by one maintainer. Primary sources, opened that day; quotes are exact.
Section 4, on the size of `AGENTS.md`, was added on 2027-01-02 from sources opened that day. **Judgment** marks this
survey's own reasoning, UNVERIFIED what was not confirmed. No eval or agent session was run.

## Answer

1. **Ship two things.** One rule file without `paths`, `.claude/rules/scope.md`, with three rules. One line in
   `AGENTS.md` that states the project's scale, filled in by a Copier question.
2. **Ship no skill, hook, lint limit or extra review pass for this.** Each has weak evidence, or evidence against it.
3. **Leave pulsar's right-sizing skill out.** Its evals show that it makes the model research. They do not show that it
   makes designs smaller: those were right-sized without it, every time.
4. **Expect a small gain.** The strong evidence is about older models, and most of what a "minimal change" prompt
   removed there was tests, which this template wants.

## 1. Do agents over-engineer, and how much?

**Measured, on models up to spring 2026.**

- In a study of bug fixes, Opus 4.6 changed on average 1.62 times the lines of the human fix, Sonnet 4.6 2.32 times,
  although the prompt already asked for "the smallest correct fix". **Without test files it was 1.10 and 1.09**
  ([2612.04613][oes]). The size of the human fix is a yardstick, not proof of what was needed.
- The same study labels the excess: tests 32.7%, rewriting 29.0%, wider scope 17.3%, defensive code 10.8%,
  documentation 7.5%. One model made the labels, and only the test label was validated.
- When agents extend their own code step by step, the damage is as much **too little structure**: duplicated code and
  giant functions. One Opus 4.7 `main()` grew from 38 to 240 lines ([2603.24755][slop]). In another benchmark, half of
  the task chains had written something twice by the fifth turn ([2609.35357][reuse], no Claude model).
- New dependencies are rare: 1.3% of 26,760 agent pull requests added one ([2512.11589][deps], 2025 data).

**What Anthropic says of each model.**

- Opus 4.5 and 4.6 "have a tendency to overengineer by creating extra files, adding unnecessary abstractions, or
  building in flexibility that wasn't requested" ([prompting guide][pbp]). It names no later model.
- Opus 5 "frequently suffered from scope creep, especially on coding tasks": extra fixes, refactors, tests and files
  ([system card][c5], page 86; page 26 adds that it "tends to over-engineer").
- **Opus 5.6:** its [guide][o56] lists no such pattern, and says that it can be "more cautious than you need". It leads
  the models compared in its [system card][c56] (page 223) on FrontierCode 2.0, which penalizes out-of-scope changes:
  57.6%, against 47.3% for Opus 5.5. The score is a composite, so it does not isolate scope.
- Sonnet 5.6 "sometimes makes changes or sends messages that the user didn't ask for" ([guide][s56]).
- **Fable 5.2 errs the other way:** it adds to the existing structure "even when that duplicated existing code". Told
  that it owns the code, it consolidated, and also made changes nobody asked for ([guide][f52]).
- Claude Code's own guide now warns of the opposite: "Claude tends to read a request conservatively and build the
  smallest thing that satisfies it" ([best practices][bp]).

**Others.** OpenAI's starter prompt: "Make the smallest complete change that satisfies the request" ([guide][codex]).
Google asks reviewers, of people's code, to be "especially vigilant about over-engineering" ([guide][google]). The
Radar's techniques page has no entry on it, but puts "Agent instruction bloat" under Caution ([November 2026][radar]).

**So:** needless abstraction is documented for Opus 4.5 and 4.6, over-engineering in general for Opus 5, and unrequested
extras up to Sonnet 5.6 and Fable 5.2. For Opus 5.6 none of it is documented, and no public measurement was found.
Silence is not proof.

## 2. What works, and what backfires

- **A short instruction: yes.** Three sentences cut patch size for all five Claude models tested, by 39 to 62%, and
  none solved fewer tasks. Without test files the cut across all 14 models was 14%. Naming the unwanted things worked
  better than the word "minimal" ([2612.04613][oes]). For Fable 5.1, Anthropic's paragraph made extras "drop
  substantially with no measurable change in task success" ([guide][f51]). For Sonnet 5.6 a similar one "helped less
  on coding tasks".
- **A stated scale: yes, for designs.** See section 3.
- **A scope statement in the task, and small steps: advice only.** Anthropic's interview prompt settles "what's out of
  scope" before the build ([best practices][bp]); Google asks for "one self-contained change" ([small changes][small]).
- **A reviewer that checks scope: advice only, and already there.** The `code-review` skill of mattpocock-skills 1.3.1
  reports "scope creep" and "Speculative Generality". Claude Code's `/simplify` covers reuse, simplification and level
  of abstraction, while its `/code-review` looks for bugs ([commands][commands]).
- **A final pass that only deletes: evidence against.** "A single final cleanup pass barely reduces slop", and Sonnet
  4.6, the strongest model tested, "changes little" under any policy ([2612.01914][cleanup]).
- **A complexity limit: works, but not on this problem.** Feedback on functions above a limit lowered the
  concentration of complexity in four models. Much of that seems to come from splitting functions: with single-use
  helpers put back, 3 to 46% of the gain was left on one benchmark and 8 to 18% on another, in the three models checked
  ([2611.23817][loop]). It treats giant functions and produces more small ones. Unused code is already linted.
- **A dependency rule: a judgment.** GitHub's example file puts "adding dependencies" under "Ask first"
  ([2,500 files][gh]). The reason is not frequency but upkeep: one maintainer has to update each one.

**What backfires.**

- **Too little.** The same three sentences cost GPT-5.4 7.6 points of solved tasks. With Anthropic's text, Sonnet 5.6
  "sometimes skipped small fixes that the user wanted". Told that doing nothing is a valid result, agents left fixed
  code alone more often, and also broken code ([2605.07769][fixed]). So a rule must say "all of it" as well as "only it".
- **Missing tests and error handling.** The study's prompt forbids both unless asked. Copied here, it would work
  against the template's own gate.
- **Long lists.** A prompt listing many patterns to avoid made code leaner at first, did not slow the decay, and cost
  2.4 points of strict correctness on average; the prompts tested raised cost by 12.1% ([2603.24755][slop], GPT
  models). Claude Code dropped over 80% of its system prompt "with no measurable loss on coding evaluations"
  ([Anthropic][unhobble]).
- **More review.** "If you fix every finding, you end up with extra abstraction layers and tests for cases that can't
  happen" ([best practices][bp]). In 300 open-source projects, adopted suggestions from AI reviewers raised complexity
  and size more than those from people ([2603.15911][review]).

## 3. Does pulsar's right-sizing skill help?

**It helps with something else.** From its results file (pulsar, `plugins/right-sizing/evals/results.md`), on Opus 5.6:

- The decision fits the stated scale: 24 of 24 runs without the skill, 12 of 12 with it.
- Sources fetched and research saved: 0 of 24 without it, 12 of 12 with it.
- Cost of a decision: 0.68 USD against 0.10, and 83 seconds against 19.

**What the evals cannot say.** Every right-sizing case states the scale in its prompt, no case writes code, and the
judge is the model being judged. They say nothing about needless code, and a baseline of 100% leaves no room to show
better sizing.

**What they show by the way:** given the scale in a sentence, the model sizes the design by itself, even when asked for
what "Google and Netflix use". Given none, it asks, or answers with conditions. That sentence is worth shipping.

**Verdict: leave it out.** The skill is general, not specific to pulsar, and sound for researched, recorded decisions.
Rule lines taken from it would only repeat what the model does. Trigger for shipping it: a project's technology choice
turns out to rest on outdated facts.

## 4. Where each part belongs

- **`AGENTS.md`, generated once: the scale.** It is a fact about one project that the code does not show, and only the
  project can change it.
- **`.claude/rules/scope.md`, without `paths`: the three rules.** They depend on the model, so the template must be able
  to change or delete them, which it cannot do in `AGENTS.md`. They apply before any file is opened. A rule without
  `paths` is loaded at launch and kept across compaction ([memory][memory], [context window][context]).
- **Skill, hook, lint, review: nothing new.** No script can tell whether an abstraction is needed (**judgment**). Use the
  review the project has, and `/simplify` by hand after a large change; it edits files, so commit first.

**How long may `AGENTS.md` be?** No official page sets a limit on lines. The figures are targets:

- Anthropic: "target under 200 lines per CLAUDE.md file" ([memory][memory]). Claude Code's hard cut at 200 lines is for
  its own `MEMORY.md` alone.
- OpenAI: "roughly 100 lines" ([harness engineering][openai-harness]). Codex stops adding files at 32 KiB
  ([AGENTS.md][codex-agents]).

Up to 500 lines, the one controlled test found no effect of length on obedience ([2605.10039][config-files]). So size is
no reason to cut a line that earns its place, and no excuse for one that few tasks need: it is paid for in each of them,
and such files grow to more than three times their first size ([2608.11095][growth]). Until
v0.2.1 a generated file had 89 to 120 lines before a project added its own; since then it has 59 to 67. What moved, and where, is in [rules-and-research.md](rules-and-research.md), section 8.

## 5. Right-sizing the template itself

A new file or rule must pass all four. **Judgment**, built on the test in [must-haves.md](must-haves.md).

1. **A failure or a requirement.** It names something that went wrong in a real project, or the standard that asks for
   it. "Best practice" alone is not a reason.
2. **Nothing else does it.** Not a tool, not Claude unasked, not an existing file with one more line.
3. **Nearly every project of its type needs it on day one.** Otherwise it is a Copier question, or a trigger written
   down.
4. **We would notice if it stopped working.** A test, a check, or an observation that can be named.

**Remove one when** a linter catches it, two projects list it under Departures, nobody can say what broke before it
existed, or the default model changes and the work goes as well without it. Thoughtworks: "reevaluate instructions
against each new model and delete those it no longer needs" ([techniques][radar]). `/doctor prompt-audit` proposes
candidates.

**It applies here too.** This repository held only surveys on the day of this one. The next useful step is a generated
project, not another survey (**judgment**).

## 6. Ready to paste

**(a) `copier.yml`**

```yaml
scale:
  type: str
  help: Who uses this, how much, and who runs it?
  placeholder: One maintainer, a few users, no uptime promise.
  default: ""
```

**(b) `AGENTS.md`**

```markdown
{% if scale %}
- **Scale:** {{ scale }}
  Size every design to this, and say what growth would change the choice.
{% endif %}
```

**Asked, without a default answer; left empty, the line is not written.** A wrong scale misleads every design, while
without one the model asks or answers with conditions (section 3). No official guide read recommends a scale line:
Anthropic's team puts "the goals and the non-goals" in `CLAUDE.md` ([2026-10-15][solving]), and its best practices say to
write down "what Claude can't find by reading the repo". That the line helps rests on pulsar's evals alone.

**(c) `.claude/rules/scope.md`**

```markdown
# Scope

A rule listed under Departures in `AGENTS.md` does not apply here. These rules limit what you change, never what you look
for: when you review, test or debug, report every problem you find, also outside the task.

- **SC-1** Do all of what the task asks, and only that. Options, layers, unrelated refactors, extra files and documents
  are a suggestion at the end of your answer: one person has to review and keep every line. Tests for the behavior you
  add, its failures included, belong to the task.
- **SC-2** Look for existing code before you write a helper. Share code once a second place needs it now, instead of
  copying it: a copy has to be fixed twice. For one place, write it inline.
- **SC-3** Handle every failure that can happen, and check data where it enters. Add a guard or a fallback only for an
  input you can name, also when a review asks for one: the others hide bugs.
```

**Evidence.** SC-1: section 2, first item; the sentence on tests keeps them out of the cut, and sets no number, since a skill such as `tdd` agrees on the tests with the user. SC-2: the
duplication found in section 1. "A second place" is **judgment**, and matches GO-4 in [go-style.md](go-style.md).
SC-3: the review note in [best practices][bp]; for Opus 5.6 no source shows the problem, so it is the first to try
without. New dependencies are covered by DEP-6 in [dependency-updates.md](dependency-updates.md).

## 7. The best argument against, and what would change this

**Ship none of it.** The default model is not known to have the problem, its maker says that it already builds "the
smallest thing", and instruction files raise cost by over 20% on average without generally raising success
([2602.11988][context-files]). A rule loaded in every session "just in case" is itself over-engineering, and may push a
cautious model into doing too little.

**Why a small file still wins (judgment).** The same study finds that instructions are followed and useful for
non-standard practices, and which extras one maintainer wants is such a preference. Sonnet and Fable do add extras. The
rules are under 200 words, state both sides, and can be withdrawn in one release.

**What would change the answer:**

- A comparison on a few real tasks, with and without `scope.md`: no difference in files touched and lines added means
  delete it. Requested work left out means rewrite SC-1.
- Over-built code in reviews despite the rules: add a lint rule for that pattern first, such as `iface` for Go.
- A new default model: run the comparison again.
- Projects that grow for months: decay becomes the problem, and a complexity limit earns its place.

## 8. Not confirmed

- UNVERIFIED: how often Opus 5.6 in Claude Code over-engineers, and that `scope.md` or the scale line changes what it
  does. The wording is new and was not tested.
- UNVERIFIED: whether `scope.md` lowers what a review finds. Read side by side, it does not contradict the `implement`,
  `tdd`, `code-review` and `diagnosing-bugs` skills of mattpocock-skills 1.3.1: `tdd` itself says not to "add speculative
  features", and `code-review` reports scope creep. No run compared them.
- UNVERIFIED: official Google guidance on over-engineering by agents. One search found none.
- The papers are preprints. Of the two on prompts, one tested bug fixes with a simple agent, the other only GPT models.
- The system cards were searched for scope and over-engineering, not read in full.

[oes]: https://arxiv.org/html/2612.04613v1
[slop]: https://arxiv.org/html/2603.24755v2
[reuse]: https://arxiv.org/html/2609.35357v1
[deps]: https://arxiv.org/abs/2512.11589
[cleanup]: https://arxiv.org/abs/2612.01914
[loop]: https://arxiv.org/abs/2611.23817
[fixed]: https://arxiv.org/abs/2605.07769
[review]: https://arxiv.org/abs/2603.15911
[context-files]: https://arxiv.org/abs/2602.11988
[config-files]: https://arxiv.org/abs/2605.10039
[growth]: https://arxiv.org/abs/2608.11095
[openai-harness]: https://openai.com/index/harness-engineering/
[codex-agents]: https://learn.chatgpt.com/docs/agent-configuration/agents-md
[pbp]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#overeagerness
[o56]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6
[s56]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-6#questions-and-changes
[f51]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-1#keep-changes-and-tests-to-what-the-task-asks-for
[f52]: https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-fable-5-2#say-who-owns-the-code
[c5]: https://anthropic.com/claude-opus-5-system-card
[c56]: https://www.anthropic.com/document/claude-opus-5-6-sonnet-5-6-system-card
[bp]: https://code.claude.com/docs/en/best-practices
[commands]: https://code.claude.com/docs/en/commands
[memory]: https://code.claude.com/docs/en/memory
[context]: https://code.claude.com/docs/en/context-window#what-survives-compaction
[unhobble]: https://claude.dev/blog/unhobbling-agent-harnesses/
[codex]: https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide
[solving]: https://claude.dev/blog/solving-code-review-at-anthropic/
[google]: https://google.github.io/eng-practices/review/reviewer/looking-for.html
[small]: https://google.github.io/eng-practices/review/developer/small-cls.html
[radar]: https://www.thoughtworks.com/radar/techniques
[gh]: https://github.blog/ai-and-ml/github-copilot/how-to-write-a-great-agents-md-lessons-from-over-2500-repositories/
