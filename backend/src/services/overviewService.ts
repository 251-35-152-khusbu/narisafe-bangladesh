import { getStore } from '../models/store.js';
import { ConcernCategory } from '../models/types.js';

export function getHomeOverview() {
  const store = getStore();

  const statsTotals = store.crimeStatistics.reduce(
    (acc, row) => {
      acc.reportedIncidents += row.reportedIncidents;
      acc.victimsCount += row.victimsCount;
      acc.arrestsCount += row.arrestsCount;
      acc.pendingCases += row.pendingCases;
      acc.convictionsCount += row.convictionsCount;
      return acc;
    },
    {
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    }
  );

  const indicatorByLoc = new Map(store.safetyIndicators.map((ind) => [ind.locationId, ind]));
  const lightingByLoc = new Map(store.lightingReports.map((l) => [l.locationId, l]));

  const featuredLocations = store.locations.slice(0, 8).map((loc) => {
    const indicator = indicatorByLoc.get(loc.id);
    const lighting = lightingByLoc.get(loc.id);
    const concernCategory: ConcernCategory = indicator?.concernCategory ?? 'Insufficient Data';
    return {
      ...loc,
      concernCategory,
      lightingLevel: lighting?.lightingLevel ?? 'insufficient_data',
      analysisPeriod: indicator?.analysisPeriod ?? 'Insufficient historical records',
      isDemonstration: true,
    };
  });

  const latestNews = [...store.newsArticles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);

  const networkPreview = store.operators.map((op) => {
    const opMeasurements = store.networkMeasurements.filter((m) => m.operatorId === op.id);
    const latest = opMeasurements[0];
    return {
      operatorId: op.id,
      code: op.code,
      name: op.name,
      brandColor: op.brandColor,
      sampleArea: latest ? `${latest.areaName}, ${latest.district}` : 'Insufficient Data',
      has4g: latest?.has4g ?? false,
      has5g: latest?.has5g ?? false,
      downloadMbps: latest?.downloadMbps ?? null,
      availabilityPct: latest?.availabilityPct ?? null,
      measuredAt: latest?.measuredAt ?? null,
      isDemonstration: true,
    };
  });

  const emergencyHelplines = store.emergencyServices.filter(
    (s) => s.serviceType === 'national_helpline' || s.serviceType === 'women_support_center'
  );

  return {
    statsPreview: {
      ...statsTotals,
      districtsCovered: new Set(store.crimeStatistics.map((s) => s.district)).size,
      isDemonstration: true,
      dataSource: 'Demonstration Dataset (Separated Official-Schema Metrics)',
      lastUpdated: '2026-11-15',
    },
    featuredLocations,
    latestNews,
    networkPreview,
    emergencyHelplines,
    verifiedCommunityReportsCount: store.incidents.filter((i) => i.verificationStatus === 'verified').length,
  };
}

export function searchLocations(params: { q?: string; division?: string; district?: string }) {
  const store = getStore();
  const q = params.q?.trim().toLowerCase() ?? '';
  const division = params.division?.trim().toLowerCase() ?? '';
  const district = params.district?.trim().toLowerCase() ?? '';

  const indicatorByLoc = new Map(store.safetyIndicators.map((ind) => [ind.locationId, ind]));
  const lightingByLoc = new Map(store.lightingReports.map((l) => [l.locationId, l]));

  return store.locations
    .filter((loc) => {
      if (division && loc.division.toLowerCase() !== division) return false;
      if (district && loc.district.toLowerCase() !== district) return false;
      if (!q) return true;
      return (
        loc.areaName.toLowerCase().includes(q) ||
        loc.upazila.toLowerCase().includes(q) ||
        loc.district.toLowerCase().includes(q) ||
        loc.division.toLowerCase().includes(q)
      );
    })
    .map((loc) => {
      const indicator = indicatorByLoc.get(loc.id);
      const lighting = lightingByLoc.get(loc.id);
      return {
        ...loc,
        concernCategory: indicator?.concernCategory ?? ('Insufficient Data' as ConcernCategory),
        lightingLevel: lighting?.lightingLevel ?? 'insufficient_data',
        isDemonstration: true,
      };
    });
}

export function listCategories() {
  return getStore().categories;
}
