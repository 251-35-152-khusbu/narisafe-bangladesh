export type ConcernCategory =
  | 'Lower Reported Concern'
  | 'Moderate Reported Concern'
  | 'Higher Reported Concern'
  | 'Insufficient Data';

export interface LocationSummary {
  id: string;
  division: string;
  district: string;
  upazila: string;
  areaName: string;
  latitude: number;
  longitude: number;
  populationDensity: 'urban' | 'semi-urban' | 'rural';
  dataSource: string;
  concernCategory: ConcernCategory;
  lightingLevel: 'well_lit' | 'moderate' | 'poorly_lit' | 'insufficient_data';
  analysisPeriod?: string;
  isDemonstration: boolean;
}

export interface NewsArticleSummary {
  id: string;
  headline: string;
  sourceName: string;
  publishedAt: string;
  reportedLocation: string;
  district: string;
  categoryName: string;
  articleUrl: string;
  summary: string;
  verificationStatus: 'unverified' | 'reviewed' | 'linked_to_incident' | 'dismissed';
  isDemonstration: boolean;
}

export interface NetworkPreviewItem {
  operatorId: string;
  code: 'GP' | 'ROBI' | 'BL' | 'TT';
  name: string;
  brandColor: string;
  sampleArea: string;
  has4g: boolean;
  has5g: boolean;
  downloadMbps: number | null;
  availabilityPct: number | null;
  measuredAt: string | null;
  isDemonstration: boolean;
}

export interface EmergencyHelpline {
  id: string;
  name: string;
  serviceType: string;
  phoneNumber: string;
  address: string;
  district: string;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number;
  is24_7: boolean;
  isVerified: boolean;
  verificationSource: string;
}

export interface IncidentCategoryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  severityWeight: number;
}

export interface PublicIncidentItem {
  id: string;
  locationId: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  approximateArea: string;
  district: string;
  approximateLat: number;
  approximateLng: number;
  incidentDate: string;
  timeOfDay: string;
  description: string;
  supportingContext?: string;
  recordOrigin: string;
  dataSource: string;
  isDemonstration: boolean;
  updatedAt: string;
}

export interface NetworkMeasurementItem {
  id: string;
  operatorId: string;
  operatorCode: 'GP' | 'ROBI' | 'BL' | 'TT';
  operatorName: string;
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
  isDemonstration: boolean;
}

export interface MapLocationDetail extends LocationSummary {
  trendDirection: string;
  dataCoverage: string;
  evidenceQuality: string;
  methodologyNote: string;
  lighting: {
    id: string;
    lightingLevel: 'well_lit' | 'moderate' | 'poorly_lit' | 'insufficient_data';
    notes: string;
    dataSource: string;
    lastObservedAt: string;
    isDemonstration: boolean;
  } | null;
  networkMeasurements: NetworkMeasurementItem[];
  nearbyEmergencyServices: EmergencyHelpline[];
  matchingIncidentsCount: number;
  lastUpdated: string;
}

export interface SafetyMapResponse {
  locations: MapLocationDetail[];
  incidents: PublicIncidentItem[];
  emergencyFacilities: EmergencyHelpline[];
  categories: IncidentCategoryItem[];
  filterOptions: {
    divisions: string[];
    districts: string[];
    upazilas: string[];
  };
  meta: {
    totalLocations: number;
    totalVerifiedIncidents: number;
    totalEmergencyFacilities: number;
    dataSource: string;
    lastUpdated: string;
    isDemonstration: boolean;
  };
}

export interface SeparatedMetrics {
  reportedIncidents: number;
  victimsCount: number;
  arrestsCount: number;
  pendingCases: number;
  convictionsCount: number;
}

export interface CrimeStatRecord extends SeparatedMetrics {
  id: string;
  district: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  year: number;
  month: number;
  dataSource: string;
  sourcePublishedAt: string;
  geographicCoverage: string;
  isDemonstration: boolean;
}

export interface CrimeStatisticsResponse {
  hasData: boolean;
  totals: SeparatedMetrics;
  categoryBreakdown: Array<SeparatedMetrics & { categorySlug: string; categoryName: string }>;
  districtComparison: Array<SeparatedMetrics & { district: string }>;
  monthlyTrends: Array<SeparatedMetrics & { period: string; label: string }>;
  yearlyTrends: Array<SeparatedMetrics & { year: number }>;
  records: CrimeStatRecord[];
  filterOptions: {
    districts: string[];
    years: number[];
    months: Array<{ value: number; label: string }>;
    categories: IncidentCategoryItem[];
  };
  meta: {
    isDemonstration: boolean;
    dataSource: string;
    lastUpdated: string;
    note: string;
  };
}

export interface NewsArticleItem extends NewsArticleSummary {
  district: string;
  linkedIncidentIds: string[];
  possibleDuplicates: Array<{
    id: string;
    headline: string;
    sourceName: string;
    publishedAt: string;
    similarity: number;
  }>;
}

export interface NewsMonitoringResponse {
  hasData: boolean;
  articles: NewsArticleItem[];
  filterOptions: {
    districts: string[];
    categories: IncidentCategoryItem[];
    statuses: Array<NewsArticleSummary['verificationStatus']>;
  };
  meta: {
    isDemonstration: boolean;
    dataSource: string;
    policyNote: string;
    lastUpdated: string;
  };
}

export interface IncidentSubmissionConfirmation {
  id: string;
  categoryName: string;
  approximateArea: string;
  district: string;
  incidentDate: string;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'duplicate';
  retentionUntil: string;
  createdAt: string;
  message: string;
}

export interface PublicVerifiedIncident {
  id: string;
  categoryName: string;
  categorySlug: string;
  approximateArea: string;
  district: string;
  incidentDate: string;
  timeOfDay: string;
  description: string;
  recordOrigin: string;
  dataSource: string;
  isDemonstration: boolean;
  updatedAt: string;
}

export interface NetworkOperatorSummary {
  operatorId: string;
  code: 'GP' | 'ROBI' | 'BL' | 'TT';
  name: string;
  brandColor: string;
  hasData: boolean;
  sampleCount: number;
  has2g: boolean;
  has3g: boolean;
  has4g: boolean;
  has5g: boolean;
  avgSignalDbm: number | null;
  avgDownloadMbps: number | null;
  avgUploadMbps: number | null;
  avgCallQuality: number | null;
  avgAvailabilityPct: number | null;
  lastMeasuredAt: string | null;
}

export interface NetworkCoverageResponse {
  hasData: boolean;
  operatorSummaries: NetworkOperatorSummary[];
  measurements: NetworkMeasurementItem[];
  filterOptions: {
    districts: string[];
    operators: Array<{ id: string; code: 'GP' | 'ROBI' | 'BL' | 'TT'; name: string; brandColor: string }>;
  };
  meta: {
    isDemonstration: boolean;
    dataSource: string;
    androidTelemetryNote: string;
    lastUpdated: string;
  };
}

export interface TrendFactorItem {
  factor: string;
  observation: string;
  impactScore: number;
}

export interface SafetyTrendIndicatorItem {
  locationId: string;
  areaName: string;
  upazila: string;
  district: string;
  division: string;
  concernCategory: ConcernCategory;
  trendDirection: 'improving' | 'stable' | 'elevated_attention' | 'insufficient_data';
  dataCoverage: 'strong' | 'moderate' | 'limited' | 'insufficient';
  evidenceQuality: 'high' | 'medium' | 'low';
  ruleScore: number | null;
  analysisPeriod: string;
  lastUpdated: string;
  dataSources: string[];
  factorBreakdown: TrendFactorItem[];
  isDemonstration: boolean;
}

export interface SafetyTrendsResponse {
  hasData: boolean;
  indicators: SafetyTrendIndicatorItem[];
  filterOptions: {
    divisions: string[];
    districts: string[];
  };
  meta: {
    modelType: string;
    mlPipelinePath: string;
    disclaimer: string;
    isDemonstration: boolean;
    lastUpdated: string;
  };
}

export interface RouteOptionItem {
  id: string;
  label: string;
  corridorType: string;
  concernCategory: ConcernCategory;
  compositeContextScore: number | null;
  estimatedDistanceKm: number;
  estimatedDurationMinutes: number;
  reportedIncidentContext: string;
  lightingSummary: string;
  emergencyAvailability: string;
  networkCoverageSummary: string;
  explanationReasons: string[];
  waypoints: Array<{
    id: string;
    areaName: string;
    district: string;
    latitude: number;
    longitude: number;
  }>;
  isDemonstration: boolean;
}

export interface RouteComparisonResponse {
  origin: { id: string; areaName: string; district: string };
  destination: { id: string; areaName: string; district: string };
  transportType: string;
  comparisonSummary: string;
  routes: RouteOptionItem[];
  disclaimer: string;
  lastUpdated: string;
  isDemonstration: boolean;
}

export interface HomeOverviewData {
  statsPreview: {
    reportedIncidents: number;
    victimsCount: number;
    arrestsCount: number;
    pendingCases: number;
    convictionsCount: number;
    districtsCovered: number;
    isDemonstration: boolean;
    dataSource: string;
    lastUpdated: string;
  };
  featuredLocations: LocationSummary[];
  latestNews: NewsArticleSummary[];
  networkPreview: NetworkPreviewItem[];
  emergencyHelplines: EmergencyHelpline[];
  verifiedCommunityReportsCount: number;
}
