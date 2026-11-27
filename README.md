# SunsetHR - Enterprise HR Employee Register & Separation System

SunsetHR is a full-stack, enterprise-grade HR Management System designed to handle employee records, status transitions, salary change history, separation workflows, dynamic dashboard attrition analytics, bulk Excel imports/exports, and comprehensive audit logging.

---

## Architecture Overview

- **Backend (`/backend`)**:
  - NestJS 10 (TypeScript strict)
  - Prisma ORM with **SQLite** for instant zero-dependency local development (`dev.db`), and **PostgreSQL** schema (`prisma/schema.postgres.prisma`) ready for Docker / VPS production.
  - Port configured to **`4050`** (to prevent collision with existing VPS backend services).
  - Cookie-based authentication: `hr_access` (15 min) and `hr_refresh` (7 days) httpOnly cookies.
  - Role-Based Access Control (`ADMIN`, `HR`, `MANAGER`, `VIEWER`) with automatic sensitive field filtering for Manager/Viewer.
  - Excel template generation, two-step bulk import validation, and ExcelJS streaming export.

- **Frontend (`/frontend`)**:
  - Next.js 16 (App Router) + React 19 + TypeScript.
  - Tailwind CSS with strict minimal light enterprise theme (background `#ffffff` / `#f9fafb`, primary `#4f46e5` Indigo-600, borders `#e5e7eb`).
  - Next.js 16 route proxy (`proxy.ts`) with automatic session protection and cookie forwarding.
  - TanStack Query (React Query) for server state management and automatic cache invalidation.
  - Recharts for visual attrition and headcount analytics.
  - Responsive mobile-first sidebar layout with drawer menu for phones and tablets.

---

## Quick Start (Local Run)

### 1. Run the Backend (NestJS + SQLite)

Open a terminal in the root or `backend` folder:

```bash
cd backend

# 1. Install dependencies (if not already installed)
npm install

# 2. Database is already seeded at dev.db. If you ever need to reset:
# npx prisma db push
# npx ts-node prisma/seed.ts

# 3. Start NestJS in watch mode:
npm run start:dev
```

- API Base URL: `http://localhost:4050`
- Swagger API Documentation: [http://localhost:4050/api/docs](http://localhost:4050/api/docs)
- Health Check: [http://localhost:4050/health](http://localhost:4050/health)

#### Default Seed Accounts:
| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@sunsethr.local` | `Admin123!` |
| **HR** | `hr@sunsethr.local` | `Hr123!45` |
| **MANAGER** | `manager@sunsethr.local` | `Manager123!` |
| **VIEWER** | `viewer@sunsethr.local` | `Viewer123!` |

---

### 2. Run the Frontend (Next.js)

Open a second terminal window:

```bash
cd frontend

# 1. Start the Next.js development server
npm run dev
```

- Web App: [http://localhost:3000](http://localhost:3000)
- The app will automatically connect to backend on `http://localhost:4050` (configured in `.env.local`).

---

## Production Deployment (VPS & Docker)

To deploy the backend to your VPS with PostgreSQL:
1. Copy `prisma/schema.postgres.prisma` to `prisma/schema.prisma` or pass `--schema prisma/schema.postgres.prisma`.
2. Build and run using Docker Compose:
   ```bash
   cd backend
   docker compose up -d --build
   ```
   Port is mapped to `4050:4050`. Nginx reverse proxy configuration is ready in `deploy/nginx/api.sunsethr.conf`.
