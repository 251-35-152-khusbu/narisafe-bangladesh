# Future Development Recommendations

1. **Managed PostgreSQL + PostGIS Production Deployment**:
   - Provision PostgreSQL 16+ with PostGIS enabled, execute `npm --prefix backend run db:seed`, and add full SQL repository adapters in `backend/src/models/` for `ST_DWithin` corridor buffering and `ST_ClusterDBSCAN` hotspot detection.
2. **Verified Official Data Partnerships**:
   - Integrate verified datasets from Bangladesh Police, Bangladesh Bureau of Statistics (BBS), Ministry of Women and Children Affairs (MOWCA), and vetted legal-aid NGOs with automated provenance metadata (`data_source`, `source_published_at`).
3. **Longitudinal Machine Learning with Scikit-learn**:
   - Once multi-year verified records accumulate, expand `analytics/trend_analysis/trend_model.py` (`pandas` + `scikit-learn`) with cross-validated time-series classification and calibration plots—continuing to present area-level concern tiers rather than crime predictions.
4. **Opt-In Android Network Telemetry Companion**:
   - Build a lightweight Android Kotlin client using `TelephonyManager` signal APIs and an explicit consent screen posting anonymized, area-snapped readings to `POST /api/network/measurements`.
5. **Compliant News Feed Partnerships**:
   - Connect RSS/official media APIs only for publishers listed in an approved `terms_approved=True` registry while retaining mandatory human administrator verification before any record links to public incident statistics.
6. **Code Splitting & Accessibility Audits**:
   - Split heavy Recharts and Leaflet route chunks via `React.lazy` in Vite and run automated WCAG AA accessibility audits across mobile and screen-reader workflows.
