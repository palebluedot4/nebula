#!/bin/bash
#
# Runs the tests of the sample that has a database, against a real PostgreSQL.
# They are the only ones that read the migrations, schema_check.sql and
# compose.yaml, and `make check` skips them. CI runs this, and a person with
# `make database-test`; the agent sandbox cannot reach Docker.
#
# Exit status: 0 if they pass, otherwise that of the command that failed.

set -euo pipefail

main() {
  local root url
  root=$(pwd)
  # Not local: the trap runs after main has returned.
  sample=$(mktemp -d "${TMPDIR:-/tmp}/database.XXXXXX")
  trap 'make -C "${sample}" db-stop || true; rm -rf "${sample}"' EXIT

  .venv/bin/copier copy --quiet --defaults --vcs-ref HEAD \
    --data-file tests/answers/postgres.yml . "${sample}"
  # Its Makefile asks git for the shell scripts.
  git init --quiet "${sample}"
  make -C "${sample}" db
  url=$(sed -n 's/^DB_URL := //p' "${sample}/Makefile")
  cd "${sample}"
  # CI=1 makes a missing database a failure and not a skip.
  CI=1 TEST_DATABASE_URL="${url}" GOMODCACHE="${root}/.cache/go-mod" \
    go test -race -count=1 ./...
}

main "$@"
