#!/bin/sh
set -e

echo "Running database migrations..."
npx prisma migrate deploy

echo "Running seed script..."
node -e "require('./dist/prisma/seed.js')" || npx ts-node prisma/seed.ts || echo "Seed executed or skipped"

echo "Starting SunsetHR API on port ${PORT:-4050}..."
exec node dist/main.js
