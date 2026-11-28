import { haversineDistanceKm } from '../config/database.js';
import { getStore } from '../models/store.js';
import { ConcernCategory } from '../models/types.js';

export interface TrendFilterParams {
  division?: string;
  district?: string;
}

export interface TrendFactor {
  factor: string;
  observation: string;
  impactScore: number;
}

export function computeAreaSafetyTrends(filters: TrendFilterParams) {
  const store = getStore();
  const divisionFilter = filters.division?.trim().toLowerCase() ?? '';
  const districtFilter = filters.district?.trim().toLowerCase() ?? '';

  const filteredLocations = store.locations.filter((loc) => {
    if (divisionFilter && loc.division.toLowerCase() !== divisionFilter) return false;
    if (districtFilter && loc.district.toLowerCase() !== districtFilter) return false;
    return true;
  });

  const indicators = filteredLocations.map((loc) => {
    const verifiedIncidents = store.incidents.filter(
      (i) =>
        i.verificationStatus === 'verified' &&
        (i.locationId === loc.id || i.district.toLowerCase() === loc.district.toLowerCase())
    );
    const districtStats = store.crimeStatistics.filter(
      (s) => s.district.toLowerCase() === loc.district.toLowerCase()
    );
    const reviewedNews = store.newsArticles.filter(
      (n) =>
        n.verificationStatus !== 'dismissed' &&
        (n.locationId === loc.id || n.district.toLowerCase() === loc.district.toLowerCase())
    );
    const lighting = store.lightingReports.find((l) => l.locationId === loc.id) ?? null;
    const networkSamples = store.networkMeasurements.filter((m) => m.locationId === loc.id);
    const nearbyEmergency = store.emergencyServices.filter((svc) => {
      if (svc.latitude == null || svc.longitude == null) return false;
      return (
        svc.district.toLowerCase() === loc.district.toLowerCase() ||
        haversineDistanceKm(loc.latitude, loc.longitude, svc.latitude, svc.longitude) <= 15
      );
    });

    const dataSources: string[] = [];
    if (districtStats.length > 0) dataSources.push('Historical Statistics (Demo)');
    if (verifiedIncidents.length > 0) dataSources.push('Verified Reports (Demo)');
    if (reviewedNews.length > 0) dataSources.push('News Monitoring Signals (Demo)');
    if (lighting) dataSources.push('Street Lighting Audit (Demo)');
    if (networkSamples.length > 0) dataSources.push('Network Coverage Samples (Demo)');
    if (nearbyEmergency.length > 0) dataSources.push('Verified Emergency Directory');

    const signalCount = dataSources.length;
    const hasSufficientEvidence = signalCount >= 3;

    const factorBreakdown: TrendFactor[] = [];
    let ruleScore: number | null = null;
    let concernCategory: ConcernCategory = 'Insufficient Data';
    let trendDirection: 'improving' | 'stable' | 'elevated_attention' | 'insufficient_data' =
      'insufficient_data';
    let dataCoverage: 'strong' | 'moderate' | 'limited' | 'insufficient' = 'insufficient';
    let evidenceQuality: 'high' | 'medium' | 'low' = 'low';

    if (hasSufficientEvidence) {
      let score = 35; // neutral starting baseline

      const totalReported = districtStats.reduce((sum, s) => sum + s.reportedIncidents, 0);
      const statsImpact = Math.min(25, Math.round(totalReported / 6));
      score += statsImpact;
      factorBreakdown.push({
        factor: 'Historical District Reports',
        observation: `${totalReported} reported incidents in district baseline`,
        impactScore: statsImpact,
      });

      const incidentImpact = Math.min(18, verifiedIncidents.length * 8);
      score += incidentImpact;
      factorBreakdown.push({
        factor: 'Verified Community Reports',
        observation: `${verifiedIncidents.length} verified report(s) in area/district`,
        impactScore: incidentImpact,
      });

      const newsImpact = Math.min(10, reviewedNews.length * 4);
      score += newsImpact;
      factorBreakdown.push({
        factor: 'News Monitoring Signals',
        observation: `${reviewedNews.length} active news signal(s)`,
        impactScore: newsImpact,
      });

      let lightingImpact = 0;
      if (lighting?.lightingLevel === 'well_lit') lightingImpact = -14;
      else if (lighting?.lightingLevel === 'moderate') lightingImpact = 2;
      else if (lighting?.lightingLevel === 'poorly_lit') lightingImpact = 15;
      score += lightingImpact;
      factorBreakdown.push({
        factor: 'Street Lighting Audit',
        observation: lighting ? lighting.lightingLevel.replace('_', ' ') : 'Not recorded',
        impactScore: lightingImpact,
      });

      const emergencyImpact = nearbyEmergency.length > 0 ? -10 : 5;
      score += emergencyImpact;
      factorBreakdown.push({
        factor: 'Emergency Facility Proximity',
        observation: `${nearbyEmergency.length} nearby facility/facilities within 15 km`,
        impactScore: emergencyImpact,
      });

      const avgAvail =
        networkSamples.length > 0
          ? networkSamples.reduce((sum, m) => sum + m.availabilityPct, 0) / networkSamples.length
          : null;
      const networkImpact = avgAvail !== null && avgAvail >= 95 ? -8 : avgAvail !== null ? -2 : 4;
      score += networkImpact;
      factorBreakdown.push({
        factor: 'Mobile Connectivity',
        observation:
          avgAvail !== null ? `${avgAvail.toFixed(1)}% sample availability` : 'No local sample',
        impactScore: networkImpact,
      });

      ruleScore = Math.max(0, Math.min(100, score));
      if (ruleScore < 38) {
        concernCategory = 'Lower Reported Concern';
        trendDirection = 'stable';
      } else if (ruleScore <= 60) {
        concernCategory = 'Moderate Reported Concern';
        trendDirection = 'stable';
      } else {
        concernCategory = 'Higher Reported Concern';
        trendDirection = 'elevated_attention';
      }

      dataCoverage = signalCount >= 5 ? 'strong' : 'moderate';
      evidenceQuality = signalCount >= 5 ? 'medium' : 'low';
    } else {
      dataCoverage = signalCount === 0 ? 'insufficient' : 'limited';
      evidenceQuality = 'low';
      factorBreakdown.push({
        factor: 'Evidence Threshold',
        observation: `Only ${signalCount} data source(s) available; minimum 3 required to avoid guessing.`,
        impactScore: 0,
      });
    }

    return {
      locationId: loc.id,
      areaName: loc.areaName,
      upazila: loc.upazila,
      district: loc.district,
      division: loc.division,
      concernCategory,
      trendDirection,
      dataCoverage,
      evidenceQuality,
      ruleScore,
      analysisPeriod: '2026-06 to 2026-11 (6-Month Rolling Baseline)',
      lastUpdated: '2026-11-20',
      dataSources: dataSources.length > 0 ? dataSources : ['Reference Coordinates Only'],
      factorBreakdown,
      isDemonstration: true,
    };
  });

  const divisions = Array.from(new Set(store.locations.map((l) => l.division))).sort();
  const districts = Array.from(
    new Set(
      store.locations
        .filter((l) => !divisionFilter || l.division.toLowerCase() === divisionFilter)
        .map((l) => l.district)
    )
  ).sort();

  return {
    hasData: indicators.length > 0,
    indicators,
    filterOptions: {
      divisions,
      districts,
    },
    meta: {
      modelType: 'Transparent Rule-Based Trend Engine v1.0 (ML-Ready Architecture)',
      mlPipelinePath: 'analytics/trend_analysis/trend_model.py',
      disclaimer:
        'Indicators summarize historical and environmental signals only. They cannot predict individual crimes or guarantee personal safety.',
      isDemonstration: true,
      lastUpdated: '2026-11-20',
    },
  };
}
