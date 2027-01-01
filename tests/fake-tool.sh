#!/bin/bash
#
# Stands in for a tool in the tests, through a symlink with the tool's name.
# Beside that symlink it appends its name and arguments to <name>.runs, and
# prints <name>.output, if there is one, to stderr. A committed file, since
# macOS scans every new executable the first time it runs, which is slow.
#
# Exit status: the number in <name>.status, or 0 if there is none.

set -euo pipefail

echo "${0##*/} $*" >>"$0.runs"
if [[ -f "$0.output" ]]; then
  cat "$0.output" >&2
fi
if [[ -f "$0.status" ]]; then
  exit "$(<"$0.status")"
fi
