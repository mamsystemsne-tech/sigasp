#!/usr/bin/env sh
set -eu
echo "[QG01] install"
npm ci
echo "[QG02] build"
npm run build
echo "[QG03] tests"
npm test
echo "Qualification script completed; integration and AT execution remain environment-dependent."
