#!/usr/bin/env bash
set -euo pipefail

echo "Production startup: running initial content seed..."
npm run db:seed:initial
echo "Production startup: initial content seed completed."

echo "Production startup: running legal-content backfill..."
npm run db:backfill:legal
echo "Production startup: legal-content backfill completed."

echo "Production startup: running store-designs copy update..."
npm run db:backfill:positioning
echo "Production startup: store-designs copy update completed."

echo "Production startup: starting Next.js..."
exec npm start
