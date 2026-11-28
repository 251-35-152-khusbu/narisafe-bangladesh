-- ==============================================================================
-- NariSafe Bangladesh - Initial Normalized Schema with PostGIS Support
-- Migration: 001_initial_schema.sql
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Locations (Bangladesh Divisions, Districts, Upazilas, Areas)
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  division VARCHAR(80) NOT NULL,
  district VARCHAR(80) NOT NULL,
  upazila VARCHAR(100) NOT NULL,
  area_name VARCHAR(120) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  population_density VARCHAR(30) DEFAULT 'urban',
  data_source VARCHAR(160) NOT NULL DEFAULT 'OpenStreetMap / BBS Reference (Demo)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_locations_hierarchy ON locations (division, district, upazila, area_name);
CREATE INDEX IF NOT EXISTS idx_locations_geom ON locations USING GIST (geom);

-- 3. Incident Categories
CREATE TABLE IF NOT EXISTS incident_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(60) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  severity_weight INTEGER NOT NULL DEFAULT 1 CHECK (severity_weight BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Incidents (Community-submitted & Admin-verified; never stores public PII)
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  category_id UUID NOT NULL REFERENCES incident_categories(id) ON DELETE RESTRICT,
  reported_by UUID REFERENCES users(id) ON DELETE SET NULL,
  approximate_area VARCHAR(160) NOT NULL,
  district VARCHAR(80) NOT NULL,
  approximate_lat DOUBLE PRECISION NOT NULL,
  approximate_lng DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(approximate_lng, approximate_lat), 4326)::geography
  ) STORED,
  incident_date DATE NOT NULL,
  time_of_day VARCHAR(30) DEFAULT 'unspecified',
  description TEXT NOT NULL,
  supporting_context TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  record_origin VARCHAR(40) NOT NULL DEFAULT 'community_submitted'
    CHECK (record_origin IN ('community_submitted', 'admin_verified', 'news_reported')),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected', 'duplicate')),
  duplicate_of_id UUID REFERENCES incidents(id) ON DELETE SET NULL,
  data_source VARCHAR(160) NOT NULL DEFAULT 'Community Report (Pending Verification)',
  is_demonstration BOOLEAN NOT NULL DEFAULT FALSE,
  retention_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents (verification_status, incident_date DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_district ON incidents (district, category_id);
CREATE INDEX IF NOT EXISTS idx_incidents_geom ON incidents USING GIST (geom);

-- 5. Crime Statistics (Strictly separated metric columns — never combined)
CREATE TABLE IF NOT EXISTS crime_statistics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  district VARCHAR(80) NOT NULL,
  category_id UUID NOT NULL REFERENCES incident_categories(id) ON DELETE RESTRICT,
  year INTEGER NOT NULL CHECK (year BETWEEN 2015 AND 2100),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  reported_incidents INTEGER NOT NULL DEFAULT 0 CHECK (reported_incidents >= 0),
  victims_count INTEGER NOT NULL DEFAULT 0 CHECK (victims_count >= 0),
  arrests_count INTEGER NOT NULL DEFAULT 0 CHECK (arrests_count >= 0),
  pending_cases INTEGER NOT NULL DEFAULT 0 CHECK (pending_cases >= 0),
  convictions_count INTEGER NOT NULL DEFAULT 0 CHECK (convictions_count >= 0),
  data_source VARCHAR(180) NOT NULL,
  source_published_at DATE NOT NULL,
  geographic_coverage VARCHAR(120) NOT NULL DEFAULT 'District-level',
  is_demonstration BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_crime_stats_filter ON crime_statistics (district, year, month, category_id);

-- 6. News Articles
CREATE TABLE IF NOT EXISTS news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  headline VARCHAR(300) NOT NULL,
  source_name VARCHAR(120) NOT NULL,
  published_at DATE NOT NULL,
  reported_location VARCHAR(160) NOT NULL,
  district VARCHAR(80) NOT NULL,
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  category_id UUID NOT NULL REFERENCES incident_categories(id) ON DELETE RESTRICT,
  article_url TEXT NOT NULL,
  summary TEXT,
  verification_status VARCHAR(30) NOT NULL DEFAULT 'unverified'
    CHECK (verification_status IN ('unverified', 'reviewed', 'linked_to_incident', 'dismissed')),
  duplicate_group_hash VARCHAR(64),
  is_demonstration BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_news_status_date ON news_articles (verification_status, published_at DESC);

-- 7. News Incident Links
CREATE TABLE IF NOT EXISTS news_incident_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  news_article_id UUID NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  linked_by UUID REFERENCES users(id) ON DELETE SET NULL,
  link_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (news_article_id, incident_id)
);

-- 8. Network Operators
CREATE TABLE IF NOT EXISTS network_operators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  brand_color VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Network Measurements
CREATE TABLE IF NOT EXISTS network_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID NOT NULL REFERENCES network_operators(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  has_2g BOOLEAN NOT NULL DEFAULT TRUE,
  has_3g BOOLEAN NOT NULL DEFAULT TRUE,
  has_4g BOOLEAN NOT NULL DEFAULT FALSE,
  has_5g BOOLEAN NOT NULL DEFAULT FALSE,
  signal_strength_dbm INTEGER NOT NULL,
  download_mbps NUMERIC(6,2) NOT NULL,
  upload_mbps NUMERIC(6,2) NOT NULL,
  call_quality_score NUMERIC(3,1) NOT NULL CHECK (call_quality_score BETWEEN 0 AND 5),
  availability_pct NUMERIC(5,2) NOT NULL CHECK (availability_pct BETWEEN 0 AND 100),
  measured_at DATE NOT NULL,
  measurement_source VARCHAR(160) NOT NULL,
  consent_recorded BOOLEAN NOT NULL DEFAULT TRUE,
  is_demonstration BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_network_loc_op ON network_measurements (location_id, operator_id);

-- 10. Lighting Reports
CREATE TABLE IF NOT EXISTS lighting_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  lighting_level VARCHAR(30) NOT NULL CHECK (lighting_level IN ('well_lit', 'moderate', 'poorly_lit', 'insufficient_data')),
  notes TEXT,
  reported_by UUID REFERENCES users(id) ON DELETE SET NULL,
  data_source VARCHAR(160) NOT NULL,
  last_observed_at DATE NOT NULL,
  is_demonstration BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Safety Indicators (Rule-based & future ML analytical summaries)
CREATE TABLE IF NOT EXISTS safety_indicators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  concern_category VARCHAR(40) NOT NULL CHECK (
    concern_category IN (
      'Lower Reported Concern',
      'Moderate Reported Concern',
      'Higher Reported Concern',
      'Insufficient Data'
    )
  ),
  trend_direction VARCHAR(20) NOT NULL CHECK (trend_direction IN ('improving', 'stable', 'elevated_attention', 'insufficient_data')),
  data_coverage VARCHAR(30) NOT NULL CHECK (data_coverage IN ('strong', 'moderate', 'limited', 'insufficient')),
  evidence_quality VARCHAR(30) NOT NULL CHECK (evidence_quality IN ('high', 'medium', 'low')),
  rule_score NUMERIC(5,2),
  analysis_period VARCHAR(60) NOT NULL,
  methodology_note TEXT NOT NULL,
  data_sources TEXT[] NOT NULL DEFAULT '{}',
  is_demonstration BOOLEAN NOT NULL DEFAULT TRUE,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Emergency Services
CREATE TABLE IF NOT EXISTS emergency_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  name VARCHAR(160) NOT NULL,
  service_type VARCHAR(40) NOT NULL CHECK (service_type IN ('national_helpline', 'police_station', 'hospital', 'women_support_center')),
  phone_number VARCHAR(40) NOT NULL,
  address TEXT NOT NULL,
  district VARCHAR(80) NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    CASE
      WHEN latitude IS NOT NULL AND longitude IS NOT NULL
      THEN ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
      ELSE NULL
    END
  ) STORED,
  is_24_7 BOOLEAN NOT NULL DEFAULT TRUE,
  is_verified BOOLEAN NOT NULL DEFAULT TRUE,
  verification_source VARCHAR(160) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Verification Logs
CREATE TABLE IF NOT EXISTS verification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(40) NOT NULL CHECK (entity_type IN ('incident', 'news_article')),
  entity_id UUID NOT NULL,
  previous_status VARCHAR(30) NOT NULL,
  new_status VARCHAR(30) NOT NULL,
  reviewed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  actor_role VARCHAR(20) NOT NULL,
  action VARCHAR(80) NOT NULL,
  target_type VARCHAR(50) NOT NULL,
  target_id VARCHAR(80),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
