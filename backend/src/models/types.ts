export type ConcernCategory =
  | 'Lower Reported Concern'
  | 'Moderate Reported Concern'
  | 'Higher Reported Concern'
  | 'Insufficient Data';

export type RecordOrigin =
  | 'official_statistics'
  | 'news_reported'
  | 'community_submitted'
  | 'admin_verified'
  | 'analytical_indicator';

export type UserRole = 'user' | 'admin';

export type IncidentVerificationStatus = 'pending' | 'verified' | 'rejected' | 'duplicate';

export type NewsVerificationStatus = 'unverified' | 'reviewed' | 'linked_to_incident' | 'dismissed';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocationRecord {
  id: string;
  division: string;
  district: string;
  upazila: string;
  areaName: string;
  latitude: number;
  longitude: number;
  populationDensity: 'urban' | 'semi-urban' | 'rural';
  dataSource: string;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentCategoryRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  severityWeight: number;
}

export interface IncidentRecord {
  id: string;
  locationId: string | null;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  reportedByUserId: string | null;
  approximateArea: string;
  district: string;
  approximateLat: number;
  approximateLng: number;
  incidentDate: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' | 'unspecified';
  description: string;
  supportingContext?: string;
  consentGiven: boolean;
  recordOrigin: 'community_submitted' | 'admin_verified' | 'news_reported';
  verificationStatus: IncidentVerificationStatus;
  duplicateOfId: string | null;
  dataSource: string;
  isDemonstration: boolean;
  retentionUntil: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrimeStatisticRecord {
  id: string;
  locationId: string | null;
  district: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  year: number;
  month: number;
  reportedIncidents: number;
  victimsCount: number;
  arrestsCount: number;
  pendingCases: number;
  convictionsCount: number;
  dataSource: string;
  sourcePublishedAt: string;
  geographicCoverage: string;
  isDemonstration: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NewsArticleRecord {
  id: string;
  headline: string;
  sourceName: string;
  publishedAt: string;
  reportedLocation: string;
  district: string;
  locationId: string | null;
  categoryId: string;
  categoryName: string;
  articleUrl: string;
  summary: string;
  verificationStatus: NewsVerificationStatus;
  duplicateGroupHash: string;
  isDemonstration: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NewsIncidentLinkRecord {
  id: string;
  newsArticleId: string;
  incidentId: string;
  linkedByUserId: string | null;
  linkReason: string;
  createdAt: string;
}

export interface NetworkOperatorRecord {
  id: string;
  code: 'GP' | 'ROBI' | 'BL' | 'TT';
  name: 'Grameenphone' | 'Robi' | 'Banglalink' | 'Teletalk';
  brandColor: string;
}

export interface NetworkMeasurementRecord {
  id: string;
  operatorId: string;
  operatorCode: NetworkOperatorRecord['code'];
  operatorName: NetworkOperatorRecord['name'];
  locationId: string;
  district: string;
  areaName: string;
  has2g: boolean;
  has3g: boolean;
  has4g: boolean;
  has5g: boolean;
  signalStrengthDbm: number;
  downloadMbps: number;
  uploadMbps: number;
  callQualityScore: number;
  availabilityPct: number;
  measuredAt: string;
  measurementSource: string;
  consentRecorded: boolean;
  isDemonstration: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LightingReportRecord {
  id: string;
  locationId: string;
  lightingLevel: 'well_lit' | 'moderate' | 'poorly_lit' | 'insufficient_data';
  notes: string;
  dataSource: string;
  lastObservedAt: string;
  isDemonstration: boolean;
}

export interface SafetyIndicatorRecord {
  id: string;
  locationId: string;
  concernCategory: ConcernCategory;
  trendDirection: 'improving' | 'stable' | 'elevated_attention' | 'insufficient_data';
  dataCoverage: 'strong' | 'moderate' | 'limited' | 'insufficient';
  evidenceQuality: 'high' | 'medium' | 'low';
  ruleScore: number | null;
  analysisPeriod: string;
  methodologyNote: string;
  dataSources: string[];
  isDemonstration: boolean;
  computedAt: string;
}

export interface EmergencyServiceRecord {
  id: string;
  locationId: string | null;
  name: string;
  serviceType: 'national_helpline' | 'police_station' | 'hospital' | 'women_support_center';
  phoneNumber: string;
  address: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
  is24_7: boolean;
  isVerified: boolean;
  verificationSource: string;
}

export interface VerificationLogRecord {
  id: string;
  entityType: 'incident' | 'news_article';
  entityId: string;
  previousStatus: string;
  newStatus: string;
  reviewedByUserId: string | null;
  reviewNotes: string;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string | null;
  actorRole: UserRole | 'system';
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface SafetyCheckInRecord {
  id: string;
  userId: string | null;
  status: 'safe_checkin' | 'might_be_in_danger' | 'in_danger';
  latitude: number;
  longitude: number;
  matchedLocationId: string | null;
  matchedAreaName: string;
  district: string;
  note: string;
  consentGiven: boolean;
  createdAt: string;
}

export interface RuntimeStoreData {
  users: UserRecord[];
  locations: LocationRecord[];
  categories: IncidentCategoryRecord[];
  incidents: IncidentRecord[];
  crimeStatistics: CrimeStatisticRecord[];
  newsArticles: NewsArticleRecord[];
  newsIncidentLinks: NewsIncidentLinkRecord[];
  operators: NetworkOperatorRecord[];
  networkMeasurements: NetworkMeasurementRecord[];
  lightingReports: LightingReportRecord[];
  safetyIndicators: SafetyIndicatorRecord[];
  emergencyServices: EmergencyServiceRecord[];
  verificationLogs: VerificationLogRecord[];
  auditLogs: AuditLogRecord[];
  safetyCheckIns?: SafetyCheckInRecord[];
}
