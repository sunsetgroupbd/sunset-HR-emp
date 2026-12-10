#!/bin/sh
set -e

echo "Running database migrations (PostgreSQL)..."
./node_modules/.bin/prisma migrate deploy --schema prisma/schema.postgres.prisma

echo "Running seed script..."
node dist/prisma/seed.js || echo "Seed executed or skipped"

echo "Starting SunsetHR API on port ${PORT:-4050}..."
exec node dist/src/main.js
