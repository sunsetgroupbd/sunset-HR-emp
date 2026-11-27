# SunsetHR - HR Employee Register Backend API (NestJS)

A robust, enterprise-grade HR management REST API built with NestJS, TypeScript, PostgreSQL, and Prisma. This backend serves as the source of truth for employee records, salary history, separation workflows, dashboard analytics, and Excel bulk imports/exports, strictly compliant with the **Shared API Contract**.

---

## Table of Contents
1. [Tech Stack & Architecture](#tech-stack--architecture)
2. [Prerequisites & Environment Variables](#prerequisites--environment-variables)
3. [Local Development Setup](#local-development-setup)
4. [Running Tests](#running-tests)
5. [Docker & Production Deployment (VPS)](#docker--production-deployment-vps)
6. [Nginx & SSL Configuration](#nginx--ssl-configuration)
7. [Backup & Restore Procedures](#backup--restore-procedures)
8. [API Summary & Verification Guide](#api-summary--verification-guide)
9. [Troubleshooting](#troubleshooting)

---

## 1. Tech Stack & Architecture

- **Framework**: NestJS 10 (Strict TypeScript)
- **Database & ORM**: PostgreSQL 16 + Prisma ORM 5.x
- **Authentication**: `@nestjs/jwt` with `httpOnly`, `SameSite=Lax` rotating cookies (`hr_access` 15 min, `hr_refresh` 7 days), Argon2 password hashing.
- **Security**:
  - Global `RolesGuard` with `@Roles` decorator on every endpoint (default deny).
  - Department scoping: `MANAGER` can only see employees and separations in their assigned `departmentId`.
  - Sensitive field stripping: `SanitizeResponseInterceptor` strips sensitive fields (`salary`, `nid`, `bank*`, settlement amounts) for `MANAGER` and `VIEWER` roles.
  - Account lockout after 5 failed attempts for 15 minutes.
  - Origin verification middleware on non-GET requests (CSRF protection) and Helmet security headers.
  - Throttler rate-limiting.
- **Excel & File Processing**: `exceljs` + `multer` for 2-step preview and atomic/valid-only commits.
- **Logging**: `nestjs-pino` with automatic redaction of sensitive credentials, salaries, and tokens.
- **Scheduling**: `@nestjs/schedule` daily at 07:00 Asia/Dhaka for upcoming probation and contract expiry alerts.

---

## 2. Prerequisites & Environment Variables

- Node.js >= 20.x
- PostgreSQL database (or Docker)
- Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### Environment Variables Reference
| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | API listening port | `4000` |
| `NODE_ENV` | Environment mode (`development` or `production`) | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://hr_user:hr_secure_password_2026@127.0.0.1:5432/hr_db?schema=public` |
| `JWT_ACCESS_SECRET` | Secret key for 15-minute access token | Min 32 chars |
| `JWT_REFRESH_SECRET` | Secret key for 7-day refresh token | Min 32 chars |
| `COOKIE_DOMAIN` | Domain for auth cookies (empty on localhost, e.g., `.yourdomain.com`) | *empty* |
| `ALLOWED_ORIGIN` | Allowed Frontend URL for CORS | `http://localhost:3000` |
| `INITIAL_ADMIN_EMAIL` | Initial admin account email for seed script | `admin@sunsethr.com` |
| `INITIAL_ADMIN_PASSWORD` | Initial admin account password | `AdminPassword123!` |
| `INITIAL_ADMIN_NAME` | Initial admin display name | `System Administrator` |
| `SEED_DEMO_DATA` | Whether to seed sample departments and demo records | `true` |
| `ENABLE_UPCOMING_NOTIFICATION_JOB` | Daily 07:00 Asia/Dhaka schedule flag | `true` |

---

## 3. Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Generate Prisma Client & Run Migrations**:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

3. **Seed Initial Admin, Lookups, and Demo Data**:
   ```bash
   npm run prisma:seed
   ```

4. **Start the API Server**:
   ```bash
   npm run start:dev
   ```
   The API will be available at `http://localhost:4000`.
   - Health check: `http://localhost:4000/health` -> `{ "status": "ok" }`
   - Swagger Documentation (in non-production): `http://localhost:4000/api/docs`
   - OpenAPI Specification: `http://localhost:4000/openapi.json`

---

## 4. Running Tests

- **Run Unit Tests** (Day calculations, Attrition formula, Status transitions, Salary history ordering, Import validation):
  ```bash
  npm test
  ```

- **Run E2E Tests**:
  ```bash
  npm run test:e2e
  ```

---

## 5. Docker & Production Deployment (VPS)

SunsetHR is containerized using multi-stage Docker and Docker Compose. It is designed to run smoothly on a VPS already running other applications and Nginx.

### Architecture:
- `hr_db_postgres`: PostgreSQL container on internal `hr_network` network. **Postgres is never exposed to the host network.**
- `hr_api_app`: NestJS API publishing **only** to `127.0.0.1:4000` so host Nginx can reverse proxy.

### Deployment Commands:
1. Clone the repository and configure `.env`:
   ```bash
   cd SunsetHR/backend
   cp .env.example .env
   # Edit .env with your production secrets and ALLOWED_ORIGIN
   ```

2. Start the services:
   ```bash
   docker compose up -d --build
   ```
   The container automatically executes `prisma migrate deploy` and the seed script on boot.

3. Update / Redeploy:
   ```bash
   git pull
   docker compose down
   docker compose up -d --build
   ```

---

## 6. Nginx & SSL Configuration

A dedicated Nginx server block template is provided in `deploy/nginx/api.sunsethr.conf`.

1. Copy the configuration:
   ```bash
   sudo cp deploy/nginx/api.sunsethr.conf /etc/nginx/sites-available/api.yourdomain.com
   sudo ln -s /etc/nginx/sites-available/api.yourdomain.com /etc/nginx/sites-enabled/
   ```

2. Replace `api.yourdomain.com` with your domain and verify:
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

3. Obtain free SSL certificate with Certbot:
   ```bash
   sudo certbot --nginx -d api.yourdomain.com
   ```
   Certbot will configure SSL, HTTP/2, and automatic certificate renewals.

---

## 7. Backup & Restore Procedures

Automated backup and restore scripts are provided in `deploy/backup/`.

### Nightly Backup via Host Cron
Add this to host crontab (`crontab -e`):
```bash
0 2 * * * /path/to/backend/deploy/backup/backup.sh >> /var/log/sunsethr_backup.log 2>&1
```
- Performs `pg_dump` via `docker exec -t hr_db_postgres pg_dump`
- Compresses with `gzip` to `/var/backups/sunsethr/`
- Enforces a 14-day retention policy (automatically purges older dumps)

### Restore Backup
```bash
chmod +x deploy/backup/restore.sh
./deploy/backup/restore.sh /var/backups/sunsethr/hr_db_backup_YYYYMMDD_HHMMSS.sql.gz
```

---

## 8. API Summary & Verification Guide

### Key Endpoints:
- `GET /health` -> `{ status: "ok" }`
- `POST /auth/login` -> Sets `hr_access` (15m) and `hr_refresh` (7d) cookies
- `GET /employees` -> List employees (supports search `q`, filters, pagination)
- `POST /employees` -> Creates employee and auto-creates initial `JOINING` salary record
- `POST /separations` -> Records separation, sets employee status to `RESIGNED`, computes `noticeDays` & `serviceDays`
- `DELETE /separations/:id?reason=...` -> Cancels separation with audit reason and restores employee to `ACTIVE`
- `GET /dashboard/summary` -> Headcount, Attrition Rate formula, and payroll
- `GET /imports/templates/:type` -> Download Excel import templates (`employees` / `separations`)
- `POST /imports/:type/preview` -> Upload Excel, parse rows, validate lookups and return batch preview with per-row errors
- `POST /imports/:batchId/commit` -> Commit import (`ALL_OR_NOTHING` or `VALID_ONLY`)

---

## 9. Troubleshooting

- **CORS Errors**: Ensure `ALLOWED_ORIGIN` matches the exact frontend URL (including protocol and port, e.g., `https://hr.yourdomain.com` or `http://localhost:3000`).
- **Cookies not set**: When accessing over HTTPS, ensure `NODE_ENV=production` is set so cookies use `Secure; SameSite=Lax`.
- **403 on Cross-Site Mutating Requests**: The Origin protection middleware blocks non-GET requests where `Origin` doesn't match `ALLOWED_ORIGIN`. Ensure your frontend passes headers correctly through the browser.
- **Port Conflict**: Change `APP_PORT` in `.env` if `4000` is already in use by another host service.
