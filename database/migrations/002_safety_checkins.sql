-- ==============================================================================
-- NariSafe Bangladesh - Opt-In Safety Check-Ins & SOS Companion Log
-- Migration: 002_safety_checkins.sql
-- ==============================================================================

CREATE TABLE IF NOT EXISTS safety_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(30) NOT NULL CHECK (status IN ('safe_checkin', 'might_be_in_danger', 'in_danger')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  geom GEOGRAPHY(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
  ) STORED,
  matched_location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  matched_area_name VARCHAR(160) NOT NULL,
  district VARCHAR(80) NOT NULL,
  note TEXT DEFAULT '',
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_safety_checkins_created ON safety_checkins (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_safety_checkins_geom ON safety_checkins USING GIST (geom);
