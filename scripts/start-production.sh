#!/usr/bin/env bash
set -euo pipefail

npm run db:seed:initial
exec npm start
