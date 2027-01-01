---
checked: 2027-01-01
decides:
  - copier.yml
  - includes
watches: jinja, copier
---

# Jinja in a Copier template that writes config files, not HTML

Surveyed 2027-01-01.

- **Tested**: run for this note with Copier 9.19.3, Jinja 3.1.6, jinja2-ansible-filters 1.3.2, Prettier 3.10.3 and Python 3.13 on macOS, on throwaway copies.
- **Documented**: read in the owner's docs or source.
- **Judgment**: mine; no source settles it.

Copier mechanics (suffix, updates, `--trust`) are in [copier.md](copier.md) and not repeated here.

## Recommendation

1. **Turn on `StrictUndefined`.** Add `undefined: jinja2.StrictUndefined` to `_envops`. It is a built-in Copier setting, needs no `--trust` and no extension, and turns most silent mistakes into a failed copy. Tested: this template renders the same with it.
2. **Keep `trim_blocks` and `lstrip_blocks`, and stop writing `-` by habit.** With them on, `-` is needed in three places only (rule 2). Elsewhere it eats lines you wanted.
3. **Add no formatter or linter.** Nothing maintained today formats Jinja around JSON, YAML, Markdown and Makefiles. Rendering a set of answers and running the project's own Prettier and markdownlint on the result finds more: it found two real faults at once. `tests/gate.test.ts` does this: it renders each answer set and runs the whole `make check` on each.
4. **Adopt no outside style guide whole.** There is no official one. A few rules below are enough.

## Rules worth keeping

Only what neither rendering, StrictUndefined nor Prettier on the output catches.

1. **No Jinja in the file, no `.jinja` suffix.** If the only Jinja in it is `{% raw %}`, drop both. Choose whole files with `_exclude` or a conditional name.
2. **A block tag stands alone on its line, without `-`.** Use `-` only:
   - on the tag after a macro's last line of text, so that the call adds no newline (`{%- endmacro %}`, `{%- else %}`);
   - after `to_yaml` or `to_nice_yaml`, which end in a newline (`-}}`);
   - on `{% raw -%}`, because `trim_blocks` does not apply to the opening `raw` tag.
3. **For text inside a line, use `{{ "x" if y }}`, not `{% if %}`.** A line that ends in `{% endif %}` loses its newline.
4. **A value in JSON or YAML goes through `to_json`, and it writes the quotes.** Never `"{{ value }}"`. Add `ensure_ascii=False` where people read the text.
5. **A value that several files work out goes in `copier.yml`** as a question with `default` and `when: false`. A macro is for repeated output, lives in `includes/`, and gets everything as arguments.
6. **A `yaml` question has a validator for its shape.** A string where a list is expected loops over its letters, and nothing fails.
7. **A validator never sits on a yes-or-no or single-choice question.** Copier checks the typed answer only for text, path and multiple-choice prompts (read in `_user_data.py` of 9.19.3, and run). On the others it checks the default alone, and a default that fails ends the run with a traceback. So a default always passes its own validator.

## Evidence

### 1. Authorities, in order

There is **no official Jinja style guide**. Pallets documents syntax, not style. In order of use for this repository:

1. [Jinja's Template Designer Documentation](https://jinja.palletsprojects.com/en/3.1.x/templates/): the authority on what a template means. (Documented)
2. [Copier's docs on importing templates and macros](https://copier.readthedocs.io/en/stable/configuring/#importing-jinja-templates-and-macros): where shared files live. (Documented)
3. [Arista AVD's style guide](https://github.com/aristanetworks/avd/blob/devel/docs/contribution/style-guide.md): the closest in purpose, since it is for templates that write device configuration, and it is enforced by a linter. (Documented)
4. [Salt's formula conventions, "Easy on the Jinja!"](https://github.com/saltstack/salt/blob/master/doc/topics/development/conventions/formulas.rst) and [Red Hat's Ansible good practices](https://github.com/redhat-cop/automation-good-practices/blob/main/coding_style/README.adoc): the best on how much logic to allow. (Documented)
5. [ansible-lint's `jinja` rule](https://github.com/ansible/ansible-lint/blob/main/src/ansiblelint/rules/jinja.md), [dbt's Jinja style](https://github.com/dbt-labs/docs.getdbt.com/blob/current/website/docs/best-practices/how-we-style/4-how-we-style-our-jinja.md) and [Home Assistant's YAML style guide](https://github.com/home-assistant/developers.home-assistant/blob/master/docs/documenting/yaml-style-guide.md): useful for spacing and quotes only.

What they say:

- **Spacing: they agree.** One space inside `{{ }}` and `{% %}`, and around `|` and operators. AVD, ansible-lint, dbt, Red Hat and Home Assistant say it, and [Flask's tutorial templates](https://github.com/pallets/flask/tree/3.1.2/examples/tutorial/flaskr/templates), which are Pallets' own, do it.
- **Quotes: no general rule.** Home Assistant and Red Hat want single quotes inside Jinja because the YAML string around it has double ones. That reason holds in `copier.yml`, not in a `.jinja` file. Flask's templates use single quotes. ansible-lint follows Black for spacing.
- **Names: snake_case.** AVD: lower case, underscores, plural for a list and singular for its loop variable. Jinja [uses Python's naming rules](https://jinja.palletsprojects.com/en/3.1.x/api/#notes-on-identifiers).
- **Comments.** Salt: comment Jinja with `{# #}`, because Jinja inside a YAML `#` comment still runs.
- **Nested blocks: they disagree.** dbt indents the content by 4. AVD keeps tags in column 1 and indents inside the delimiter (`{%     if x %}`). For config files, dbt's way changes the output, since `lstrip_blocks` strips only the tag's own indent. Column 1 without extra indent, as here, is fine at this depth. (Judgment)
- **Macros.** Copier: a folder such as `includes`, kept out of the result by `_exclude` or `_subdirectory`. This repository does the second.
- **Single-line loops.** AVD: use `join` instead.
- **Whitespace control.** dbt says not to worry about it. That does not carry over: here the output is what people read and Prettier checks.

### 2. Whitespace control

Documented in [Whitespace Control](https://jinja.palletsprojects.com/en/3.1.x/templates/#whitespace-control): `trim_blocks` removes the first newline after a block tag, `lstrip_blocks` removes spaces and tabs before one at the start of a line, `-` removes all whitespace on its side, and `+` switches the option off for one tag.

All tested, with both options on:

- **Tag alone on its line:** the line disappears, indented or not. No `-` needed. Also true for `{% set %}`, `{% from %}`, `{# #}` and `{% endraw %}`.
- **`{% endif %}` at the end of a text line:** the next line is joined on. `a {% if x %}b{% endif %}⏎c` gives `a bc`. Fixes: `{{ "b" if x }}`, or `{% endif +%}`. Text after the tag, even a full stop, also protects it. A `{# comment #}` or `{% endraw %}` at a line's end does the same.
- **Opening `{% raw %}` alone on its line leaves a blank line.** `trim_blocks` skips it: the [lexer's `raw_begin` pattern](https://github.com/pallets/jinja/blob/3.1.6/src/jinja2/lexer.py) lacks the newline part that other tags have. `{% raw -%}` fixes it but also eats the first line's indentation; Jinja [documents that](https://jinja.palletsprojects.com/en/3.1.x/templates/#escaping).
- **`{%-` with `trim_blocks` eats both sides.** `a⏎⏎{%- if x %}⏎b` gives `ab`: the `-` takes the blank line before, `trim_blocks` takes the newline after. An earlier version of `_message_after_copy` had this fault and printed `make check⏎After the first push` and `mail arrives.  - Security:` on one line.
- **Macros keep the newline of their last text line.** `{%- endmacro %}` removes it.
- **`{{ }}` is not a block:** the options do not touch it.
- **A space after a tag** stops `trim_blocks` and stays in the output. Prettier and `.editorconfig` see it in most formats.
- **An included file keeps its last newline**, because of `keep_trailing_newline`, so `"{% include 'x' %}"` breaks a string. Prefer a macro or a computed answer.
- **Imports do not see the answers** unless written `with context` ([documented](https://jinja.palletsprojects.com/en/3.1.x/templates/#import-context-behavior)). With StrictUndefined this fails loudly; without it the value is empty.
- **`{% set %}` inside a `for` does not change the outer variable.** The result is silently the old value.
- **Text that looks like Jinja:** Bash's `${#array[@]}` starts a comment (`{#`), and awk's `"{%s}"` starts a tag. Both normally fail loudly. If `#}` appears later in the file, everything between is dropped without a word. One more reason to keep scripts free of `.jinja`.

### 3. Undefined values

**What Copier sets.** Nothing by default, so Jinja's own `Undefined` applies. [`_envops`](https://copier.readthedocs.io/en/stable/configuring/#envops) accepts `undefined: jinja2.StrictUndefined`. [Copier's source](https://github.com/copier-org/copier/blob/v9.19.3/copier/_main.py) allows exactly `jinja2.Undefined` and `jinja2.StrictUndefined`, and rejects others (tested with `ChainableUndefined`). Added in [9.15.0, 2026-04-30](https://github.com/copier-org/copier/blob/v9.19.3/CHANGELOG.md); this template requires 9.19.3.

**Why `${{ matrix.go }}` failed and `${{ runner }}` became `$`.** Jinja's [`Undefined`](https://jinja.palletsprojects.com/en/3.1.x/api/#undefined-types) may be printed, looped over and tested, and is then empty or false. Any other use raises, including reading an attribute. `runner` is only printed: empty, so the `$` remains. `matrix.go` reads an attribute of something undefined: error. So the test in copier.md is right, but failing is luck, not protection.

**What each setting does** (tested):

- Silent by default, an error when strict: printing, `{% if typo %}`, `{% if not typo %}`, `{% for %}`, `==`, `in`, `~`, `join`, `quote`, a macro argument left out, a missing key as `d.key`.
- An error in both: an attribute of an undefined value, `+`, calling it, `to_json`, `to_nice_yaml`. The `to_json` message, "Circular reference detected", does not name the variable.
- Silent in both: `d.get("key")` (gives `None`), `default(...)`, `is defined`, and anything in a branch that is not taken. So answers must still cover every branch.
- `{{ "x" if y }}` without `else` is fine when strict. Jinja [made that so on purpose](https://jinja.palletsprojects.com/en/3.1.x/changes/).

**Is it a good idea? Yes.**

- It covers `copier.yml` as well. Tested: a misspelled `_copier_operation` in `_exclude` silently stopped excluding the file by default, and failed the copy when strict. Here that typo would overwrite a project's own file on update.
- No `--trust` was asked for, in a copy or an update. An update from a version without it to one with it worked.
- Eight answer sets gave identical files with it on and off.
- The cost: a question skipped by `when` with no `default` is undefined, so using it fails. Every question here that has a `when` has a default.

### 4. Where logic goes

- **`copier.yml`, computed answer** (`default` with `when: false`): Copier's [own answer for computed values](https://copier.readthedocs.io/en/stable/faq/#how-to-create-computed-values); it is neither asked nor stored. Use it when two or more files need the same result.
- **Whole file:** [conditional file names](https://copier.readthedocs.io/en/stable/configuring/#conditional-files-and-directories) or `_exclude`. Use it when the whole file comes or goes.
- **Macro:** Salt: for mini templates and for "serializers" that write a data structure in some format, "and one thing only"; not as functions. `includes/json.jinja` is exactly that.
- **Inline:** Salt: limit it to simple lookups, keep control flow apart, and "if it is hard to read it will be hard to maintain".
- **Not in Jinja at all:** Red Hat: do not build structured data with Jinja. There that means a filter plugin. In Copier it would be an extension, which needs `--trust`, so the substitute is a script in the project that reads a small rendered JSON file. `scripts/harness/config.json` already does this.
- No source gives a number for "too much". My line: more than one level of nesting, or a second loop, means moving it. (Judgment)

### 5. JSON, YAML and Markdown

**Whose filters.** From [jinja2-ansible-filters](https://gitlab.com/dreamer-labs/libraries/jinja2-ansible-filters), which Copier [always loads](https://copier.readthedocs.io/en/stable/configuring/#jinja_extensions): `to_json`, `to_nice_json`, `to_yaml`, `to_nice_yaml`, `from_json`, `from_yaml`, `quote`, `regex_search`, `regex_replace`, `bool`, `ternary`, `combine`, `mandatory`, `basename`, `hash` and others. Copier then replaces `to_json` to support its own objects. Jinja's own: `tojson`, `default`, `join`, `map`, `indent`, `replace`, `e`. The Ansible package's last release was 2022-06-30, so expect no fixes there.

Tested behavior:

- **`to_json`** is right for a scalar in JSON and in YAML. Unquoted, YAML read `no` as false, `3.10` as 3.1 and `2027-01-01` as a date, cut text at a `#` after a space, and failed on `*glob` and `a: b`. In hand-written quotes, a `"` in the value broke the file.
- **Non-ASCII:** `to_json` writes `\u4e2d`. It is valid, but hard to read. `to_json(ensure_ascii=False)` keeps the text. The YAML filters keep it already.
- **`tojson`** (no underscore) is for HTML: it turns `<`, `>`, `&` and `'` into `\u003c` and so on. Valid JSON, wrong here.
- **`to_nice_json`** defaults to 4 spaces and sorted keys. Use `indent=2, sort_keys=False`. It puts each list item on its own line, which Prettier undoes in short lists.
- **`to_nice_yaml`** sorts keys, wraps long text at about 80 characters and ends in a newline. Right for the answers file. For one plain string it adds a `...` line, so use `to_json` for a scalar.
- **Booleans:** `{{ ci }}` gives `True`. Use `{{ ci | to_json }}`.
- **Text of several lines in YAML:** `indent`, or the second line falls out of the block.
- **Markdown has no safe filter.** `e` escapes for HTML and is wrong here. Limit the answer with a validator, or accept that the person applying the template is the author.
- **Shell:** `quote`.

### 6. Tools

Dates from PyPI, npm and GitHub on 2027-01-01. "Result" is a run on a copy of this template.

- **[djLint](https://github.com/djlint/djLint)** 1.55.7, 2026-12-31. Maintained. "Formatter and linter for HTML templates". Result: formatting removed the indentation of the YAML list in `dependencies.md.jinja` and indented the macro's text, which changes its output; linting reported `<name>` in Markdown as an orphan HTML tag. Not usable.
- **[j2lint](https://github.com/aristanetworks/j2lint)** 1.3.0, 2026-07-30. Maintained. The only one made for config templates. Result: 47 errors. Most are tabs in the Makefile, which Make requires; the others are AVD's own indentation style, its ban on `-`, and one fair remark about a loop on one line. It found neither formatting fault. With three rules switched off, it checks little more than spacing and syntax, and rendering already checks syntax.
- **[j2fix](https://github.com/AutoRocket/j2fix)** 0.4.0, 2026-10-25. A new, third-party formatter for j2lint's style. Same mismatch. Installed, not run on the files.
- **[curlylint](https://github.com/thibaudcolas/curlylint)** 0.13.1, 2022-03-30. No push since 2024-01. Calls itself experimental, for HTML. Result: parse errors on plain Markdown.
- **[prettier-plugin-jinja-template](https://github.com/davidodenwald/prettier-plugin-jinja-template)** 2.2.2, 2026-12-30. Maintained. Treats the file as HTML. Result: joined Markdown, JSON and YAML lines into paragraphs, and failed on the Makefile. Destructive here.
- **[sqlfluff](https://github.com/sqlfluff/sqlfluff)** 4.6.1, 2026-12-17. Maintained. SQL only; not run.
- **[ansible-lint](https://github.com/ansible/ansible-lint)** 26.11.1, 2026-11-25. Maintained. Its Jinja rule reads strings in Ansible YAML, not template files; not run.
- **[djangofmt](https://github.com/UnknownPlatypus/djangofmt)** 1.2.0, 2026-11-24, and **[djade](https://github.com/adamchainz/djade)** 1.10.0, 2026-10-15. Maintained, for Django HTML templates; not run.

**Verdict: none; the rendering tests cover it.** `tests/render.ts` renders the files in `tests/answers/`, and `tests/gate.test.ts` runs `make check` on each result. `tests/template.test.ts` also looks for a line ending in `: $`, the trace of an undefined name; StrictUndefined catches that case and the others that leave no trace.

## What the rules found here

A review of the first version of this template found four faults, and none of them showed as an error:

- A list that fits on one line without its React entries, so Prettier refused it in projects without React. A comment inside the list keeps it open.
- `commit_scopes=api` was accepted as the letters `a`, `p` and `i`. Hence rule 6.
- A misspelled key in `extra_permissions`, such as `alow`, was dropped, and a `deny` rule with it. Hence rule 6 too.
- Undefined names passed. Hence StrictUndefined.

`description`, `name_origin` and `scale` are printed as raw Markdown. `*stars*` or `<b>` in an answer fails the new project's own check: loud, and easy to fix there.

## Not verified

- Whether the maintainers of the tools plan support for other file types.
- Windows. Copier says that imports there need POSIX paths, which this template's import already uses.
- j2fix, sqlfluff, ansible-lint, djangofmt and djade were judged from their descriptions, not from a run.
