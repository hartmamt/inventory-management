#!/usr/bin/env bash
# Copies the workshop repo client (the app under test) into the run directory, minus installed deps.
set -eu
REPO="$(cd "$(dirname "$0")/../../../../.." && pwd)"
rsync -a --exclude node_modules --exclude dist "$REPO/client/" .
