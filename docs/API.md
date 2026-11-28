# NariSafe Bangladesh — REST API Documentation

Base URL (Local Development): `http://localhost:5000/api`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "data": { ... }
}
```
Errors return appropriate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `429`) with `{ "success": false, "error": "..." }`.

---

## 1. System & Overview

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Service health, version, and `dbMode` (`local` or `postgres`). |
| `GET` | `/api/overview` | Public | Home page summary: separated demo stats totals, featured locations, latest news, 4-operator network preview, verified helplines. |
| `GET` | `/api/locations/search` | Public | Query params: `q`, `division`, `district`. Returns matching Bangladesh locations with concern tiers. |
| `GET` | `/api/categories` | Public | Lists all incident categories. |

---

## 2. Safety Map

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/map` | Public | Query params: `q`, `division`, `district`, `upazila`, `category`, `fromDate`, `toDate`. Returns locations, **verified-only** approximate incidents (no PII), emergency facilities, and filter options. |
| `GET` | `/api/map/locations/:id` | Public | Detailed area summary including lighting, mobile network telemetry, nearby emergency facilities, and verified incident count. |

---

## 3. Crime Statistics

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/statistics` | Public | Query params: `district`, `category`, `year`, `month`. Returns strictly separated `totals`, `categoryBreakdown`, `districtComparison`, `monthlyTrends`, `yearlyTrends`, and `hasData`. |

---

## 4. News Monitoring

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/news` | Public | Query params: `q`, `district`, `category`, `status` (`unverified`, `reviewed`, `linked_to_incident`, `dismissed`). Includes duplicate watch candidates. |

---

## 5. Community Incident Reporting

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/incidents/public` | Public | Returns verified-only community/admin incidents without reporter identity. |
| `POST` | `/api/incidents` | Optional | Validates `categorySlug`, `district`, `approximateArea`, `incidentDate`, `description`, and `consentGiven: true`. Redacts accidental phone/email strings and saves with `verificationStatus: "pending"`. |

---

## 6. Mobile Network Coverage

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/network` | Public | Query params: `district`, `operator` (`GP`, `ROBI`, `BL`, `TT`). Returns per-operator 2G–5G summaries and sample measurements. |
| `POST` | `/api/network/measurements` | Public (Consent Required) | Future Android & field telemetry endpoint requiring `consentRecorded: true`, operator code, locationId, and signal/speed bounds. |

---

## 7. Safety Trends & Route Comparison

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/trends` | Public | Query params: `division`, `district`. Computes transparent rule-based indicators and marks low-evidence areas `Insufficient Data`. |
| `POST` | `/api/routes/compare` | Public | Body: `{ originLocationId, destinationLocationId, transportType }`. Compares primary vs. alternate corridors across incident context, lighting, emergency proximity, and signal availability. |

---

## 8. Emergency Support

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/emergency` | Public | Query params: `district`, `lat`, `lng`. Returns verified national helplines (`999`, `109`, `10921`, `333`) and police/hospital facilities sorted by distance when coordinates are supplied. |

---

## 9. Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (Rate Limited) | Registers a new `user` account with `bcryptjs` hashed password and returns JWT + user profile. |
| `POST` | `/api/auth/login` | Public (Rate Limited) | Authenticates credentials and returns JWT + user profile. |
| `POST` | `/api/auth/logout` | Public | Client logout confirmation. |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current authenticated user profile. |

---

## 10. Administrator Dashboard (Requires `Bearer <admin-jwt>`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/overview` | Moderation queue and system counts. |
| `GET` | `/api/admin/incidents` | Lists all incidents (pending/verified/rejected/duplicate) with potential duplicate hints. |
| `PATCH` | `/api/admin/incidents/:id/verify` | Updates incident status to `verified`, `rejected`, or `duplicate` (`duplicateOfId`), creating verification & audit logs. |
| `GET` | `/api/admin/news` | Lists all news articles with duplicate cluster matches. |
| `POST` | `/api/admin/news` | Adds a new `unverified` news candidate. |
| `PATCH` | `/api/admin/news/:id/review` | Marks news `reviewed`, `linked_to_incident` (with `linkIncidentId`), or `dismissed`. |
| `POST` | `/api/admin/statistics` | Adds a separated statistical record. |
| `DELETE` | `/api/admin/network/:id` | Removes a network measurement sample. |
| `POST` | `/api/admin/locations` | Adds a new Bangladesh location reference. |
| `GET` | `/api/admin/users` | Lists users without `passwordHash`. |
| `PATCH` | `/api/admin/users/:id/role` | Updates user role (`user`/`admin`) or active flag (blocks self-demotion). |
| `GET` | `/api/admin/audit-logs` | Returns recent `auditLogs` and `verificationLogs`. |
