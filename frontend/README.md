# SunsetHR Frontend (Next.js App Router)

A high-performance, mobile-optimized HR management frontend built with Next.js 16 (App Router), TypeScript, Tailwind CSS, TanStack Query, and Lucide Icons. Designed for deployment on Vercel.

---

## 1. Quick Start (Local Run)

1. **Install Dependencies**:
   ```bash
   cd frontend
   npm install
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Ensure `NEXT_PUBLIC_API_URL` points to your running backend (e.g. `http://localhost:4050`).

3. **Run Development Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 2. Testing the Application

1. **Sign In**:
   - Navigate to `http://localhost:3000/login`.
   - Enter default Admin credentials: `admin@sunsethr.com` / `AdminPassword123!`.
2. **Dashboard**:
   - View real-time active headcount, turnover rates, and month-wise turnover charts.
3. **Employees**:
   - Click **Add Employee** to register an employee.
   - Enter joining and recruitment dates and salary.
   - Click into any employee profile to view Details, Salary History, Separation info, or Audit logs.
4. **Separation / Resignations**:
   - Click **Resign** on any active employee to open the live-calculating separation form.
   - Notice days and total service length are computed dynamically in real time.
5. **Role-Based Sensitive Field Masking**:
   - Log in as a `MANAGER` or `VIEWER`: All sensitive salary, banking, and settlement fields are completely hidden from the UI without any JavaScript errors.

---

## 3. Vercel Production Deployment

### Prerequisites & Cookie Domain Requirement
The frontend connects to the backend API via `httpOnly` cookies (`hr_access` and `hr_refresh`). For cross-subdomain cookies to work between Vercel and your VPS backend:
- **Frontend Domain**: `https://hr.yourdomain.com`
- **Backend API Domain**: `https://api.yourdomain.com`
- **Cookie Domain (in backend .env)**: `COOKIE_DOMAIN=.yourdomain.com`

### Deploying to Vercel
1. Push this repository to GitHub or GitLab.
2. In the [Vercel Dashboard](https://vercel.com), click **Add New Project** and import the repository.
3. Set the **Root Directory** to `frontend`.
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_API_URL`: `https://api.yourdomain.com`
5. Click **Deploy**.

### Custom Domain Configuration (DNS)
In your domain DNS manager (e.g. Cloudflare, Route53, Namecheap):
- **Frontend**: Add a `CNAME` record for `hr` pointing to `cname.vercel-dns.com`.
- **Backend**: Add an `A` record for `api` pointing to your VPS public IP.

> **Commercial Use License Note**:
> Vercel's **Hobby plan** is strictly for personal, non-commercial use. If SunsetHR is deployed for company business operations or internal team management, a **Vercel Pro plan** is required.
