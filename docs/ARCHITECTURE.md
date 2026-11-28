# NariSafe Bangladesh — System Architecture

## 1. Architectural Overview

NariSafe Bangladesh follows a **4-layer modular architecture** separating presentation, REST API orchestration, persistence, and offline/batch Python analytics:

```text
+---------------------------------------------------------------+
|  Presentation Layer (frontend/ - React + TS + Tailwind + UI)  |
|  - Home, Safety Map (Leaflet), Stats (Recharts), News Monitor |
|  - Incident Form, Network Coverage, Trends, Routes, Emergency |
|  - Auth & Role-Protected Admin Moderation Dashboard           |
+-----------------------------+---------------------------------+
                              | HTTPS / JSON (Vite proxy /api)
+-----------------------------v---------------------------------+
|  API & Security Layer (backend/ - Express + TS + Zod + JWT)   |
|  - Helmet, CORS, Rate Limiting, Input Validation              |
|  - routes -> controllers -> services -> repositories          |
|  - RBAC (user / admin), PII Redaction, Audit Logging          |
+-----------------------------+---------------------------------+
                              |
            +-----------------+-----------------+
            |                                   |
+-----------v---------------+     +-------------v---------------+
| PostgreSQL + PostGIS      |     | Local Dev Store (DB_MODE=   |
| (14 Normalized Tables,    |     | local JSON + Haversine)     |
| GEOGRAPHY(Point,4326))    |     | Zero-install dev testing    |
+---------------------------+     +-----------------------------+

+---------------------------------------------------------------+
|  Analytics & Ingestion Layer (analytics/ - Python)            |
|  - data_processing/news_pipeline.py (robots.txt + terms gate) |
|  - trend_analysis/trend_model.py (Pandas + Scikit-learn)      |
+---------------------------------------------------------------+
```

---

## 2. Database Schema (14 Normalized Tables)

Defined in `database/migrations/001_initial_schema.sql`:

1. `users` — Account credentials (`bcrypt` hash), `role` (`user | admin`), active flag.
2. `locations` — Bangladesh `division`, `district`, `upazila`, `area_name`, `latitude`, `longitude`, generated PostGIS `GEOGRAPHY(Point, 4326)` with `GIST` index.
3. `incident_categories` — Canonical categories (`sexual-harassment`, `assault`, `rape`, `domestic-violence`, `violence-against-children`, `stalking-intimidation`).
4. `incidents` — Community-submitted & admin-verified incidents with approximate coordinates, `verification_status` (`pending | verified | rejected | duplicate`), `record_origin`, `duplicate_of_id`, and `retention_until`.
5. `crime_statistics` — Strictly separated numeric columns (`reported_incidents`, `victims_count`, `arrests_count`, `pending_cases`, `convictions_count`), source attribution, and geographic coverage.
6. `news_articles` — Monitored news signals with `verification_status` (`unverified | reviewed | linked_to_incident | dismissed`) and `duplicate_group_hash`.
7. `news_incident_links` — Many-to-many linking table audited by `linked_by` administrator ID.
8. `network_operators` — `Grameenphone`, `Robi`, `Banglalink`, `Teletalk`.
9. `network_measurements` — 2G/3G/4G/5G flags, `signal_strength_dbm`, `download_mbps`, `upload_mbps`, `call_quality_score`, `availability_pct`, `consent_recorded`.
10. `lighting_reports` — Area illumination observations (`well_lit | moderate | poorly_lit | insufficient_data`).
11. `safety_indicators` — Computed concern category, trend direction, data coverage, evidence quality, and methodology notes.
12. `emergency_services` — Verified national helplines, police stations, hospitals, and One-Stop Crisis Centers.
13. `verification_logs` — Immutable moderation status transitions for incidents and news items.
14. `audit_logs` — Immutable system and administrator action history.

---

## 3. Security & Privacy Architecture

- **Password Storage**: `bcryptjs` salted hashing (`BCRYPT_SALT_ROUNDS`).
- **Authentication**: Signed JWT bearer tokens (`jsonwebtoken`) with expiration and route middleware (`requireAuth`, `requireRole('admin')`).
- **Input Validation**: Every write endpoint (`POST`/`PATCH`) validates payloads strictly using `zod`.
- **PII Protection**: Public endpoints omit `reportedByUserId`, never return unverified reports, apply ~300m coordinate approximation, and scrub accidental emails/phone numbers on submission (`sanitizeSensitiveText`).
- **Rate Limiting & Headers**: `helmet`, scoped `cors`, general `/api` rate limiting, and stricter `/api/auth` login/register rate limiting.
