#!/usr/bin/env sh
set -eu
npm run build
npm test
echo "Static quality gate completed. Database and AT qualification remain separate execution steps."
