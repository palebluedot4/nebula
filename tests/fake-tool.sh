#!/bin/bash
#
# Stands in for a tool in the tests, through a symlink with the tool's name.
# Beside that symlink it appends its name and arguments to <name>.runs, and
# prints <name>.output, if there is one, to stderr. A committed file, since
# macOS scans every new executable the first time it runs, which is slow. If
# there is a <name>.<first argument>.status, that and its .output count instead.
#
# Exit status: the number in <name>.status, or 0 if there is none.

set -euo pipefail

echo "${0##*/} $*" >>"$0.runs"
says="$0"
if [[ -f "$0.${1:-}.status" ]]; then
  says="$0.$1"
fi
if [[ -f "${says}.output" ]]; then
  cat "${says}.output" >&2
fi
if [[ -f "${says}.status" ]]; then
  exit "$(<"${says}.status")"
fi
