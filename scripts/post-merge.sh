#!/usr/bin/env bash
set -euo pipefail

npm ci
npm run db:migrate
npm run build
