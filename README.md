# NariSafe Bangladesh

> **"Know the Area. Understand the Risks. Plan Your Journey. Stay Connected."**

NariSafe Bangladesh is an academic, privacy-first geospatial women's safety intelligence platform built for Bangladesh. It integrates interactive OpenStreetMap visualizations, separated historical crime statistics, moderated news monitoring, approximate community reporting, Bangladeshi mobile operator connectivity coverage, transparent rule-based safety trend indicators, route context comparison, verified emergency directories, and an offline-capable Live Safety Companion & SOS Web Wrapper.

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

## Quick Start (Local Development)

```bash
cd narisafe-bangladesh
npm --prefix backend install
npm --prefix frontend install
npm run dev
```

- **Frontend**: `http://localhost:5173`
- **Backend API**: `http://localhost:5000/api/health`

### Demonstration Accounts
- **Standard User**: `user@narisafe.demo` / `NariUser#2026`
- **Administrator**: `admin@narisafe.demo` / `NariAdmin#2026`

---

## Connecting PostgreSQL + PostGIS

1. Create a PostgreSQL database with `postgis` enabled.
2. Set `DB_MODE=postgres` and `DATABASE_URL` in `.env`.
3. Apply migrations (`001_initial_schema.sql`, `002_safety_checkins.sql`) and seed data:
   ```bash
   npm --prefix backend run db:seed
   ```

---

## Deploy to Vercel (Vercel Services — Beta)

The project includes [vercel.json](vercel.json) configured with **Vercel Services** (currently in Beta on all plans) to deploy both `frontend/` (Vite SPA with `/index.html` fallback) and `backend/` (Express entrypoint `src/server.ts` behind `/api/(.*)`) in one deployment.

1. Set the Vercel project **Root Directory** to `narisafe-bangladesh` (if deploying from a parent repository).
2. Configure environment variables in Vercel Project Settings:
   - `JWT_SECRET` (strong random secret >= 32 characters)
   - `DB_MODE=postgres` and `DATABASE_URL` (e.g., Neon PostgreSQL + PostGIS — recommended for durable persistence since serverless `/tmp` is ephemeral)
3. Deploy via Git integration or Vercel CLI:
   ```bash
   vercel --prod
   ```

---

## Testing & Verification

```bash
npm --prefix backend run typecheck
npm run test:backend
npm run build
python analytics/data_processing/news_pipeline.py --self-test
python analytics/trend_analysis/trend_model.py --self-test
```

## Documentation Index

- [Architecture Documentation](docs/ARCHITECTURE.md)
- [REST API Documentation](docs/API.md)
- [Testing & Verification Guide](docs/TESTING.md)
- [Future Development Roadmap](docs/FUTURE_ROADMAP.md)
