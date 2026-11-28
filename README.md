# NariSafe Bangladesh

> **"Know the Area. Understand the Risks. Plan Your Journey. Stay Connected."**

NariSafe Bangladesh is an academic, privacy-first geospatial women's safety intelligence platform built for Bangladesh. It integrates interactive OpenStreetMap visualizations, separated historical crime statistics, moderated news monitoring, approximate community reporting, Bangladeshi mobile operator connectivity coverage, transparent rule-based safety trend indicators, route context comparison, and verified emergency directories.

---

## Core Safety & Data Ethics Principles

1. **No Absolute Safety Claims**: No location or route is ever labelled "100% safe" or "unsafe". Areas and corridors use four standardized categories:
   - `Lower Reported Concern`
   - `Moderate Reported Concern`
   - `Higher Reported Concern`
   - `Insufficient Data`
2. **Strict Data Classification Separation**: Official-schema statistics, news-reported items, community-submitted reports, administrator-verified incidents, and analytical indicators are stored and presented separately with explicit sources and update dates.
3. **Separated Legal/Statistical Outcomes**: Crime statistics keep **Reported Incidents**, **Victims**, **Arrests**, **Pending Cases**, and **Convictions** in separate columns and charts—never combined.
4. **Survivor & Reporter Privacy**: Survivor names, phone numbers, emails, and exact home addresses are never published. Community reports undergo PII redaction, coordinate approximation, and administrator review before appearing publicly.
5. **No Fabricated Data**: Demonstration records are clearly labelled as demonstration data, and missing coverage displays `Insufficient Data`.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router DOM, Lucide React, Recharts, Leaflet & OpenStreetMap
- **Backend**: Node.js, Express.js, TypeScript, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`
- **Database**: PostgreSQL + PostGIS (`database/migrations/001_initial_schema.sql`), plus a zero-setup `DB_MODE=local` demonstration store for running locally without a PostgreSQL server
- **Analytics**: Python 3 (`analytics/data_processing/news_pipeline.py`, `analytics/trend_analysis/trend_model.py`, `pandas`, `scikit-learn`)

---

## Quick Start (Local Mode — Zero External Database Required)

### Prerequisites
- **Node.js** >= 20
- **npm** >= 10
- **Python** >= 3.11 (for analytics scripts)

### 1. Install Dependencies
```bash
cd narisafe-bangladesh
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment
Copy `.env.example` to `.env` (already pre-configured in development as `.env` with `DB_MODE=local`):
```bash
cp .env.example .env
```

### 3. Run Backend & Frontend Together
```bash
npm run dev
```
- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

In **VS Code**, open `narisafe-bangladesh.code-workspace` and press **Ctrl+Shift+B** (run task) or **F5** (launch Edge/Chrome with full-stack servers).

---

## Connecting PostgreSQL + PostGIS (Optional / Production Mode)

1. Create a PostgreSQL database with the `postgis` extension enabled (e.g., `narisafe_bangladesh`).
2. Update `.env`:
   ```env
   DB_MODE=postgres
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/narisafe_bangladesh
   JWT_SECRET=your-long-random-production-secret
   ```
3. Run schema migration and demonstration seeds:
   ```bash
   npm --prefix backend run db:seed
   ```
4. Start the application (`npm run dev`).

---

## Demonstration Accounts (Development Only)

| Role | Email | Password |
|---|---|---|
| Standard User | `user@narisafe.demo` | `NariUser#2026` |
| Administrator | `admin@narisafe.demo` | `NariAdmin#2026` |

---

## Testing & Verification Scripts

```bash
# Backend TypeScript check + automated API & security test suite
npm --prefix backend run typecheck
npm run test:backend

# Frontend TypeScript check + Vite production bundle
npm --prefix frontend run typecheck
npm run build

# Python analytics self-tests (robots.txt compliance, duplicate hashing, rule-model)
python analytics/data_processing/news_pipeline.py --self-test
python analytics/trend_analysis/trend_model.py --self-test
```

---

## Documentation Index

- [Architecture Documentation](docs/ARCHITECTURE.md)
- [REST API Documentation](docs/API.md)
- [Testing & Verification Guide](docs/TESTING.md)
- [Future Development Roadmap](docs/FUTURE_ROADMAP.md)
