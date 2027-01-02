#!/bin/bash
#
# Stands in for git in the tests of an update, through a symlink in the first
# directory on PATH. Copier runs `git submodule` four times for each clone of
# the template, which has no submodules. It is a shell script inside git, and
# took a third of the time of an update. Every other command goes to git itself.
#
# Exit status: 0 for `git submodule`, otherwise git's own.

set -euo pipefail

for argument in "$@"; do
  if [[ ${argument} == submodule ]]; then
    exit 0
  fi
done
PATH=${PATH#*:} exec git "$@"
