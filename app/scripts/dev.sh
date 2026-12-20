#!/usr/bin/env bash
set -euo pipefail

# Boots the Auth + Firestore emulators (wiped every run), seeds test data and
# starts Vite against them. Ctrl+C tears everything down.

cd "$(dirname "$0")/.."

firebase emulators:exec \
  --project demo-de-mol-quiz \
  "npm run seed && VITE_APP_ENV=dev VITE_ISACTIVE=true npm run vite"
