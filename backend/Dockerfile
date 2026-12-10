# Multi-stage Dockerfile for SunsetHR Backend
# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Install openssl for Prisma
RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

# Generate the client from the PostgreSQL schema (prisma/schema.prisma is SQLite for local dev)
RUN npx prisma generate --schema prisma/schema.postgres.prisma
RUN npm run build
RUN npm prune --production

# Stage 2: Production Runner
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4050

RUN apk add --no-cache openssl libc6-compat

# Create non-root user
USER node

COPY --chown=node:node --from=builder /app/package*.json ./
COPY --chown=node:node --from=builder /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/prisma ./prisma
COPY --chown=node:node docker-entrypoint.sh ./

RUN chmod +x docker-entrypoint.sh

EXPOSE 4050

ENTRYPOINT ["./docker-entrypoint.sh"]
