# NariSafe Bangladesh — Testing & Verification Documentation

## Automated Test Coverage

The backend integration & security suite (`backend/src/app.test.ts`, executed via `npm run test:backend`) runs against an isolated in-memory test store (`NODE_ENV=test`) using Node's native test runner (`node:test`) and `supertest`.

| Requirement | Verified By | Expected Outcome |
|---|---|---|
| API Health & 404 Handling | `GET /api/health`, `GET /api/unknown` | Returns `200` with `dbMode` and `404` JSON error |
| Location Search | `GET /api/locations/search?q=Dhanmondi` | Returns matching division/district/upazila/area |
| Map Rendering & Privacy | `GET /api/map` | Excludes pending reports (`inc-demo-003`) and omits `reportedByUserId`; filters by division/category/date |
| Insufficient Data Handling | `GET /api/map/locations/loc-rng-kotwali`, `GET /api/statistics?district=Rangpur`, `GET /api/trends`, `GET /api/network?district=Rangpur` | Returns `"Insufficient Data"` / `hasData: false` cleanly without fabricating figures |
| Crime Statistics Filters | `GET /api/statistics?district=Dhaka&year=2026`, `month=15` | Filters separated metrics accurately; rejects invalid month (`400`) |
| News Monitoring & Validation | `GET /api/news?status=unverified`, `status=invalid_status` | Filters status accurately; rejects invalid status (`400`) |
| Incident Submission & PII Scrubbing | `POST /api/incidents` | Rejects missing consent (`400`), stores with `pending` status, redacts phone/email strings, excludes from `/api/incidents/public` |
| Network Filters & Android Consent | `GET /api/network`, `POST /api/network/measurements` | Filters by district/operator; rejects `consentRecorded: false` (`400`); stores consented readings (`201`) |
| Route Comparison | `POST /api/routes/compare` | Rejects identical origin/destination (`400`); returns 2 corridors with 4 official concern tiers only |
| Emergency Directory | `GET /api/emergency?district=Dhaka` | Returns verified `999`/`109` helplines and Dhaka facilities |
| Registration & Login | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Hashes password, enforces default `user` role, returns JWT, rejects invalid JWT (`401`) |
| Admin Authorization (RBAC) | `GET /api/admin/overview` | Returns `401` unauthenticated and `403` for non-admin user |
| Report Verification & Duplicates | `PATCH /api/admin/incidents/:id/verify`, `GET /api/admin/incidents` | Detects date/district/category duplicate candidates, marks `duplicate` / `verified`, publishes verified report to `/api/map`, records `auditLogs` |
| News Review & User Role Guard | `PATCH /api/admin/news/:id/review`, `PATCH /api/admin/users/:id/role` | Links news to verified incident; prevents admin self-demotion (`400`) |
| Python Compliant Pipelines | `news_pipeline.py --self-test`, `trend_model.py --self-test` | Verifies `robots.txt` allow/disallow, `terms_approved` gate, duplicate hashing, and rule-score parity |

## Running All Checks

```bash
# 1. Backend typecheck + tests + build
npm --prefix backend run typecheck
npm --prefix backend test
npm --prefix backend run build

# 2. Frontend typecheck + Vite build
npm --prefix frontend run typecheck
npm --prefix frontend run build

# 3. Python analytics checks
python analytics/data_processing/news_pipeline.py --self-test
python analytics/trend_analysis/trend_model.py --self-test
```
