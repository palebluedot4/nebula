# This repository's own targets, which the Makefile includes.

tools: sample-tools

# What the tests need beside this repository's own tools. It runs before the
# recipe of `tools`, so it needs a `pnpm install` of its own to have Node.js.
.PHONY: sample-tools
sample-tools: unshare
	uv sync --locked
	pnpm install
	$(NODE) tests/install-tools.ts

.PHONY: database-test
database-test: installed ## The sample's tests that need PostgreSQL (Docker)
	tests/database.sh

# The Makefile is that of a project without Python, and here Copier is a package.
outdated: outdated-python
audit: audit-python

.PHONY: outdated-python
outdated-python:
	uv tree --outdated --depth 1

.PHONY: audit-python
audit-python:
	uv audit --locked --preview-features audit-command

# .copier-answers.yml would name a path on this machine, src/ is a sample, and
# the other three have parts of this repository's own, which the tests compare.
.PHONY: sync
sync: ## Take the shared harness from template/ into this repository
	.venv/bin/copier copy --quiet --defaults --overwrite --vcs-ref HEAD \
		--data-file tests/answers/nebula.yml \
		--exclude /.copier-answers.yml --exclude /src \
		--exclude /.gitignore --exclude /.github/dependabot.yml \
		--exclude /.github/workflows/ci.yml . .
