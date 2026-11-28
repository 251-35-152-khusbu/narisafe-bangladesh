-- ==============================================================================
-- NariSafe Bangladesh - Demonstration Seed Data
-- Seed: 001_demo_seed.sql
-- Note: All statistics, news items, and telemetry below are demonstration data
--       clearly flagged with is_demonstration = TRUE.
-- ==============================================================================

INSERT INTO incident_categories (slug, name, description, severity_weight)
VALUES
  ('sexual-harassment', 'Sexual Harassment', 'Public street, transit, or workplace verbal/physical harassment.', 3),
  ('assault', 'Assault', 'Physical assault or attempted physical harm.', 4),
  ('rape', 'Reported Rape Case', 'Reported sexual assault / rape case from official or verified records.', 5),
  ('domestic-violence', 'Domestic Violence', 'Intimate partner or household-level violence.', 4),
  ('violence-against-children', 'Violence Against Children', 'Reported abuse or violence involving minors.', 5),
  ('stalking-intimidation', 'Stalking & Intimidation', 'Repeated following, threats, or digital-to-physical intimidation.', 3)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO network_operators (code, name, brand_color)
VALUES
  ('GP', 'Grameenphone', '#0078D7'),
  ('ROBI', 'Robi', '#E11D48'),
  ('BL', 'Banglalink', '#F97316'),
  ('TT', 'Teletalk', '#16A34A')
ON CONFLICT (code) DO NOTHING;

INSERT INTO locations (division, district, upazila, area_name, latitude, longitude, population_density)
VALUES
  ('Dhaka', 'Dhaka', 'Dhanmondi', 'Dhanmondi 27 & Lake Road', 23.7461, 90.3742, 'urban'),
  ('Dhaka', 'Dhaka', 'Mirpur', 'Mirpur 10 Circle', 23.8069, 90.3687, 'urban'),
  ('Dhaka', 'Dhaka', 'Uttara', 'Uttara Sector 7', 23.8689, 90.3992, 'urban'),
  ('Dhaka', 'Dhaka', 'Gulshan', 'Gulshan 1 Circle', 23.7808, 90.4161, 'urban'),
  ('Chattogram', 'Chattogram', 'Double Mooring', 'Agrabad Commercial Area', 22.3237, 91.8126, 'urban'),
  ('Chattogram', 'Chattogram', 'Panchlaish', 'GEC Circle / Panchlaish', 22.3591, 91.8215, 'urban'),
  ('Sylhet', 'Sylhet', 'Sylhet Sadar', 'Zindabazar', 24.8949, 91.8687, 'urban'),
  ('Rajshahi', 'Rajshahi', 'Boalia', 'Shaheb Bazar', 24.3636, 88.6241, 'urban'),
  ('Khulna', 'Khulna', 'Sonadanga', 'Shib Bari More', 22.8154, 89.5533, 'urban'),
  ('Barishal', 'Barishal', 'Barishal Sadar', 'Sadar Road / Town Hall', 22.7010, 90.3535, 'urban'),
  ('Rangpur', 'Rangpur', 'Rangpur Sadar', 'Jahaj Company More', 25.7439, 89.2752, 'semi-urban'),
  ('Mymensingh', 'Mymensingh', 'Mymensingh Sadar', 'Ganginar Par', 24.7471, 90.4203, 'semi-urban');

INSERT INTO emergency_services (name, service_type, phone_number, address, district, latitude, longitude, is_24_7, is_verified, verification_source)
VALUES
  ('National Emergency Service (Bangladesh Police, Fire, Ambulance)', 'national_helpline', '999', 'Nationwide Toll-Free Emergency Dispatch, Bangladesh', 'Nationwide', NULL, NULL, TRUE, TRUE, 'Government of Bangladesh Official Helpline'),
  ('National Helpline for Violence Against Women & Children', 'women_support_center', '109', 'Ministry of Women and Children Affairs (Toll-Free Nationwide)', 'Nationwide', NULL, NULL, TRUE, TRUE, 'Ministry of Women and Children Affairs (MOWCA)'),
  ('Multi-Sectoral Programme on Violence Against Women Helpline', 'women_support_center', '10921', 'MOWCA Support & Counseling Center, Dhaka', 'Nationwide', NULL, NULL, TRUE, TRUE, 'MOWCA Official Directory'),
  ('National Information & Citizen Support Helpline', 'national_helpline', '333', 'a2i / ICT Division Citizen Helpline, Nationwide', 'Nationwide', NULL, NULL, TRUE, TRUE, 'Bangladesh National Portal'),
  ('Dhaka Medical College Hospital (One-Stop Crisis Center)', 'hospital', '+880-2-55165088', 'Secretariat Road, Dhaka 1000', 'Dhaka', 23.7258, 90.3976, TRUE, TRUE, 'Public Hospital & OCC Directory Reference'),
  ('Dhanmondi Model Police Station', 'police_station', '+880-2-9661900', 'Road 6, Dhanmondi, Dhaka 1205', 'Dhaka', 23.7429, 90.3822, TRUE, TRUE, 'Dhaka Metropolitan Police Public Directory Reference');
