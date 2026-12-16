#!/usr/bin/env bash
set -euo pipefail

npm ci
echo "Applying Drizzle migrations to the Development database..."
npm run db:migrate
echo "Development database migrations applied."
npm run build
