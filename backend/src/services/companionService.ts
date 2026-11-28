import crypto from 'node:crypto';
import { z } from 'zod';
import { haversineDistanceKm } from '../config/database.js';
import { getStore, saveStore } from '../models/store.js';
import { ConcernCategory, SafetyCheckInRecord } from '../models/types.js';
import { sanitizeSensitiveText } from './incidentService.js';
import { computeAreaSafetyTrends } from './trendsService.js';

export const checkInSchema = z.object({
  status: z.enum(['safe_checkin', 'might_be_in_danger', 'in_danger']),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  note: z.string().trim().max(300).optional().default(''),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'Explicit consent is required to log a location check-in.' }),
  }),
});

export type SafetyCheckInInput = z.infer<typeof checkInSchema>;

function buildPerLocationSafetyMessage(params: {
  areaName: string;
  district: string;
  concernCategory: ConcernCategory;
  lightingLevel: string | null;
  avgNetworkAvail: number | null;
  nearestEmergencyName: string | null;
  nearestEmergencyPhone: string | null;
  distanceFromMatchedKm: number | null;
}) {
  const actions: string[] = [];

  if (params.lightingLevel === 'poorly_lit') {
    actions.push('Available lighting audits note poorly lit segments—prefer main avenues with active foot traffic.');
  } else if (params.lightingLevel === 'well_lit') {
    actions.push('Street lighting is noted as well-lit on main avenues in demo audits, though side lanes may vary.');
  } else {
    actions.push('Street lighting audit data is limited or unavailable here—verify surroundings visually.');
  }

  if (params.avgNetworkAvail !== null && params.avgNetworkAvail >= 94) {
    actions.push(`Sample mobile signal availability is strong (${params.avgNetworkAvail}%), supporting calls and live map sharing.`);
  } else if (params.avgNetworkAvail !== null) {
    actions.push(`Sample mobile availability is moderate (${params.avgNetworkAvail}%)—keep emergency numbers ready to dial.`);
  } else {
    actions.push('Mobile network sample data is unavailable here—keep offline emergency numbers (999, 109) ready.');
  }

  if (params.nearestEmergencyName && params.nearestEmergencyPhone) {
    actions.push(`Nearest mapped facility: ${params.nearestEmergencyName} (${params.nearestEmergencyPhone}).`);
  } else {
    actions.push('Nationwide 24/7 helplines 999 (Police/Ambulance) and 109 (Women & Children Helpline) are available.');
  }

  if (params.distanceFromMatchedKm !== null && params.distanceFromMatchedKm > 25) {
    return {
      severity: 'insufficient_data' as const,
      headline: `Insufficient Local Data Near Your Coordinates (${params.distanceFromMatchedKm} km from nearest mapped area)`,
      message: `Your GPS coordinates are ${params.distanceFromMatchedKm} km away from the nearest mapped area (${params.areaName}, ${params.district}). Historical records cannot verify your immediate street—exercise standard vigilance and keep 999 / 109 ready.`,
      recommendedActions: actions,
    };
  }

  if (params.concernCategory === 'Higher Reported Concern') {
    return {
      severity: 'elevated' as const,
      headline: `Elevated Caution Advised Near ${params.areaName}, ${params.district}`,
      message: `Available demonstration indicators show Higher Reported Concern near ${params.areaName}. If you feel unsafe or might be in danger, move toward a populated, well-lit public space, notify a trusted contact, or call 999 / 109 immediately.`,
      recommendedActions: actions,
    };
  }

  if (params.concernCategory === 'Moderate Reported Concern') {
    return {
      severity: 'caution' as const,
      headline: `Moderate Reported Concern Near ${params.areaName}, ${params.district}`,
      message: `Available demonstration data shows Moderate Reported Concern near ${params.areaName}. Stay aware of evening lighting and transit conditions, and share your route with a trusted contact.`,
      recommendedActions: actions,
    };
  }

  if (params.concernCategory === 'Lower Reported Concern') {
    return {
      severity: 'normal' as const,
      headline: `Lower Reported Concern Near ${params.areaName}, ${params.district}`,
      message: `Available demonstration data indicates Lower Reported Concern near ${params.areaName}. However, no area is guaranteed 100% safe—stay alert and keep trusted contacts accessible.`,
      recommendedActions: actions,
    };
  }

  return {
    severity: 'insufficient_data' as const,
    headline: `Insufficient Data Near ${params.areaName}, ${params.district}`,
    message: `There is Insufficient Data to rate ${params.areaName}. Exercise normal caution, stay on well-lit public routes, and keep 999 / 109 accessible.`,
    recommendedActions: actions,
  };
}

export function getCompanionSummary(params: {
  lat?: number;
  lng?: number;
  locationId?: string;
  userStatus?: 'safe_checkin' | 'might_be_in_danger' | 'in_danger';
}) {
  const store = getStore();
  const hasUserCoords = params.lat !== undefined && params.lng !== undefined;

  let matchedLocation = params.locationId
    ? store.locations.find((l) => l.id === params.locationId)
    : undefined;
  let distanceFromMatchedKm: number | null = null;

  if (!matchedLocation && hasUserCoords) {
    let bestDist = Infinity;
    for (const loc of store.locations) {
      const dist = haversineDistanceKm(params.lat!, params.lng!, loc.latitude, loc.longitude);
      if (dist < bestDist) {
        bestDist = dist;
        matchedLocation = loc;
      }
    }
    distanceFromMatchedKm = Number.isFinite(bestDist) ? bestDist : null;
  }

  if (!matchedLocation) {
    matchedLocation = store.locations[0];
  } else if (hasUserCoords && distanceFromMatchedKm === null) {
    distanceFromMatchedKm = haversineDistanceKm(
      params.lat!,
      params.lng!,
      matchedLocation.latitude,
      matchedLocation.longitude
    );
  }

  const allTrends = computeAreaSafetyTrends({}).indicators;
  const matchedTrend = allTrends.find((t) => t.locationId === matchedLocation!.id)!;
  const effectiveConcern: ConcernCategory =
    distanceFromMatchedKm !== null && distanceFromMatchedKm > 25
      ? 'Insufficient Data'
      : matchedTrend.concernCategory;

  const districtStatsRows = store.crimeStatistics.filter(
    (s) => s.district.toLowerCase() === matchedLocation!.district.toLowerCase()
  );
  const crimeStatsSummary = districtStatsRows.reduce(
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

  const recentVerifiedIncidents = store.incidents
    .filter(
      (i) =>
        i.verificationStatus === 'verified' &&
        (i.locationId === matchedLocation!.id ||
          i.district.toLowerCase() === matchedLocation!.district.toLowerCase())
    )
    .slice(0, 5)
    .map((i) => ({
      id: i.id,
      categoryName: i.categoryName,
      approximateArea: i.approximateArea,
      district: i.district,
      incidentDate: i.incidentDate,
      timeOfDay: i.timeOfDay,
      description: i.description,
      dataSource: i.dataSource,
      isDemonstration: i.isDemonstration,
    }));

  const recentNews = store.newsArticles
    .filter(
      (n) =>
        n.verificationStatus !== 'dismissed' &&
        (n.locationId === matchedLocation!.id ||
          n.district.toLowerCase() === matchedLocation!.district.toLowerCase())
    )
    .slice(0, 4);

  const lighting = store.lightingReports.find((l) => l.locationId === matchedLocation!.id) ?? null;

  const networkMeasurements = store.networkMeasurements.filter(
    (m) =>
      m.locationId === matchedLocation!.id ||
      m.district.toLowerCase() === matchedLocation!.district.toLowerCase()
  );
  const avgNetworkAvail =
    networkMeasurements.length > 0
      ? Number(
          (
            networkMeasurements.reduce((sum, m) => sum + m.availabilityPct, 0) /
            networkMeasurements.length
          ).toFixed(1)
        )
      : null;

  const refLat = hasUserCoords ? params.lat! : matchedLocation.latitude;
  const refLng = hasUserCoords ? params.lng! : matchedLocation.longitude;

  const nearestEmergency = store.emergencyServices
    .filter((s) => s.latitude != null && s.longitude != null)
    .map((s) => ({
      ...s,
      distanceKm: haversineDistanceKm(refLat, refLng, s.latitude!, s.longitude!),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 4);

  const nationalHelplines = store.emergencyServices.filter(
    (s) => s.serviceType === 'national_helpline' || s.serviceType === 'women_support_center'
  );

  const safetyMessage = buildPerLocationSafetyMessage({
    areaName: matchedLocation.areaName,
    district: matchedLocation.district,
    concernCategory: effectiveConcern,
    lightingLevel: lighting?.lightingLevel ?? null,
    avgNetworkAvail,
    nearestEmergencyName: nearestEmergency[0]?.name ?? null,
    nearestEmergencyPhone: nearestEmergency[0]?.phoneNumber ?? null,
    distanceFromMatchedKm,
  });

  const statusHeading =
    params.userStatus === 'in_danger'
      ? 'URGENT SOS: I may be in immediate danger and need help.'
      : params.userStatus === 'might_be_in_danger'
      ? 'SAFETY ALERT: I feel unsafe in this area—please stay on the line or check on me.'
      : 'SAFETY CHECK-IN: Sharing my current route location.';

  const mapUrl = `https://www.openstreetmap.org/?mlat=${refLat.toFixed(5)}&mlon=${refLng.toFixed(5)}#map=16/${refLat.toFixed(5)}/${refLng.toFixed(5)}`;
  const sosMessageTemplate = `${statusHeading}\nLocation: ${
    hasUserCoords
      ? `${refLat.toFixed(5)}, ${refLng.toFixed(5)} (near ${matchedLocation.areaName}, ${matchedLocation.district})`
      : `${matchedLocation.areaName}, ${matchedLocation.district}`
  }\nArea Context: ${effectiveConcern} (NariSafe Demo Data)\nMap: ${mapUrl}\nEmergency Helplines: 999 (Police/Ambulance), 109 (Women & Children Helpline)`;

  return {
    matchedLocation: {
      ...matchedLocation,
      distanceKm: distanceFromMatchedKm,
      usingLiveCoordinates: hasUserCoords,
    },
    safetyTrend: {
      ...matchedTrend,
      concernCategory: effectiveConcern,
    },
    safetyMessage,
    crimeStatsSummary: {
      ...crimeStatsSummary,
      district: matchedLocation.district,
      hasData: districtStatsRows.length > 0,
      isDemonstration: true,
    },
    recentVerifiedIncidents,
    recentNews,
    lighting,
    networkCoverage: networkMeasurements,
    nearestEmergency,
    nationalHelplines,
    sosMessageTemplate,
    availableLocations: store.locations.map((l) => ({
      id: l.id,
      areaName: l.areaName,
      district: l.district,
      division: l.division,
    })),
  };
}

export function createSafetyCheckIn(input: SafetyCheckInInput, userId: string | null) {
  const store = getStore();
  if (!store.safetyCheckIns) {
    store.safetyCheckIns = [];
  }

  let nearest = store.locations[0];
  let bestDist = Infinity;
  for (const loc of store.locations) {
    const d = haversineDistanceKm(input.latitude, input.longitude, loc.latitude, loc.longitude);
    if (d < bestDist) {
      bestDist = d;
      nearest = loc;
    }
  }

  const now = new Date().toISOString();
  const record: SafetyCheckInRecord = {
    id: `chk-${crypto.randomUUID().slice(0, 8)}`,
    userId,
    status: input.status,
    latitude: Number(input.latitude.toFixed(5)),
    longitude: Number(input.longitude.toFixed(5)),
    matchedLocationId: nearest?.id ?? null,
    matchedAreaName: nearest ? `${nearest.areaName} (~${bestDist} km)` : 'Bangladesh',
    district: nearest?.district ?? 'Unknown',
    note: sanitizeSensitiveText(input.note),
    consentGiven: true,
    createdAt: now,
  };

  store.safetyCheckIns.unshift(record);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: userId,
    actorRole: userId ? 'user' : 'system',
    action: 'SAFETY_CHECKIN_LOGGED',
    targetType: 'safety_checkin',
    targetId: record.id,
    metadata: {
      status: record.status,
      district: record.district,
      matchedAreaName: record.matchedAreaName,
    },
    createdAt: now,
  });

  saveStore();

  return {
    checkIn: record,
    dispatchStatus: 'logged_in_narisafe_only' as const,
    honestNotice:
      'Your check-in was saved inside NariSafe Bangladesh. Automated external SMS or 999 dispatch is NOT active from the browser—please use the SMS/WhatsApp buttons or dial 999 / 109 directly if you are in danger.',
  };
}

export function listSafetyCheckInsForAdmin() {
  const store = getStore();
  return (store.safetyCheckIns ?? []).slice(0, 50);
}
