# One entry point for every check. From the template; changes belong there, and
# this project's own targets in project.mk.
#
# `make check` is the definition of done. It is fast and offline, so it runs
# every time Claude stops, and it installs nothing: `make setup` does.
#
# macOS ships GNU Make 3.81, which ignores .SHELLFLAGS and .ONESHELL, so a
# recipe line is one command and logic goes in scripts/.

SHELL := /bin/bash

# The pinned tools, called directly: `pnpm run` may try to repair the install
# first, which the agent sandbox refuses.
NODE := node_modules/.bin/node
# These find no files themselves: on-files.sh says why.
ON_FILES := scripts/harness/on-files.sh
PRETTIER := $(ON_FILES) -- node_modules/.bin/prettier --log-level warn --ignore-unknown
SHELL_FILES := $(ON_FILES) '*.sh' '.githooks/*'
# A colon makes markdownlint take a name as it is, not as a pattern.
MARKDOWNLINT := $(ON_FILES) --prefix=: '*.md' -- node_modules/.bin/markdownlint-cli2 --no-globs
# One configuration for the whole project, as in the format hook.
OXLINT := node_modules/.bin/oxlint --disable-nested-config
# --configLoader native: the default one writes into node_modules.
VITEST := node_modules/.bin/vitest --configLoader native

# The parts of `make check`. project.mk may add to them.
CHECKS := format-check markdown-lint shell-lint
CHECKS += lint test
CHECKS += typecheck
CHECKS += workflow-lint
CHECKS += harness-check

.DEFAULT_GOAL := help

include project.mk

.PHONY: help
help: ## Show the targets
	@awk 'BEGIN { FS = ":.*## " } /^[a-z-]+:.*## / { printf "  %-16s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

.PHONY: setup
setup: tools hooks ## Once per clone, and after a pin changes: tools and git hooks

.PHONY: tools
tools: unshare ## Install the pinned tools (network)
	pnpm install
	$(NODE) scripts/harness/tools.ts install

# A worktree that Claude Code makes has links to the main checkout's tools. An
# installation would change those, so it starts with directories of its own.
.PHONY: unshare
unshare:
	find . -maxdepth 1 -type l \( -name node_modules -o -name bin -o -name .venv \) -delete

.PHONY: hooks
hooks:
	git config core.hooksPath .githooks

.PHONY: check
check: $(CHECKS) ## The definition of done

.PHONY: fmt
fmt: installed ## Format and fix everything in place
	@# The fixes come before the layout, which they can spoil. The dash goes on
	@# after a problem that has no fix: `make check` reports it.
	-$(MARKDOWNLINT) --fix
	-$(OXLINT) --fix
	$(PRETTIER) --write
	$(SHELL_FILES) -- bin/shfmt -w

.PHONY: format-check
format-check: installed ## Formatting
	$(PRETTIER) --check

.PHONY: markdown-lint
markdown-lint: installed ## Markdown, by markdownlint
	$(MARKDOWNLINT)

.PHONY: shell-lint
shell-lint: installed ## Shell scripts, by ShellCheck, shfmt and this system's Bash
	$(SHELL_FILES) -- bin/shellcheck
	$(SHELL_FILES) -- bin/shfmt -d
	$(SHELL_FILES) --each -- /bin/bash -n

.PHONY: lint
lint: installed ## Code, by each language's linter
	$(OXLINT)

.PHONY: typecheck
typecheck: installed ## Types
	node_modules/.bin/tsc -b

.PHONY: test
test: installed ## Tests
	$(VITEST) run

# actionlint skips the shell in a workflow without a word if it finds no
# ShellCheck, so it is given the pinned one. zizmor is offline unless CI sets
# ZIZMOR_GITHUB_TOKEN, and then also runs the audits that ask GitHub.
.PHONY: workflow-lint
workflow-lint: installed ## GitHub Actions, by actionlint and zizmor
	bin/actionlint -shellcheck=bin/shellcheck
	bin/zizmor --quiet --strict-collection $(if $(ZIZMOR_GITHUB_TOKEN),,--offline) .github

.PHONY: harness-check
harness-check: installed ## The hooks still refuse, and AGENTS.md names files that exist
	$(NODE) scripts/harness/self-check.ts

.PHONY: outdated
outdated: ## Updates; for Go with their dates, the others have waited 7 days (network)
	pnpm outdated --long --include-github-actions || true
	uvx copier@9.19.3 check-update --quiet \
		|| echo "The template has a newer version, or could not be read. Its notes: https://github.com/palebluedot4/nebula/releases"

.PHONY: audit
audit: ## Known vulnerabilities in what is locked (network)
	pnpm audit

.PHONY: template-update
template-update: installed ## Take the template's changes, on a branch, after reading its notes (network)
	$(NODE) scripts/harness/template-update.ts

# The first line's message is for a clone where nothing is installed yet.
.PHONY: installed
installed:
	@[[ -x $(NODE) ]] || { echo "The tools are not installed. The maintainer runs: make setup" >&2; exit 1; }
	@$(NODE) scripts/harness/tools.ts check
