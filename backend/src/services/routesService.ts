import { z } from 'zod';
import { haversineDistanceKm } from '../config/database.js';
import { getStore } from '../models/store.js';
import { ConcernCategory, LocationRecord } from '../models/types.js';
import { computeAreaSafetyTrends } from './trendsService.js';

export const compareRoutesSchema = z.object({
  originLocationId: z.string().trim().min(1, 'Starting location is required.'),
  destinationLocationId: z.string().trim().min(1, 'Destination is required.'),
  transportType: z.enum(['walking', 'rickshaw', 'bus', 'cng', 'ride_share', 'private_car']),
});

export type CompareRoutesInput = z.infer<typeof compareRoutesSchema>;

const TRANSPORT_SPEED_KMH: Record<CompareRoutesInput['transportType'], number> = {
  walking: 4.5,
  rickshaw: 11,
  bus: 18,
  cng: 22,
  ride_share: 25,
  private_car: 28,
};

function evaluateCorridor(
  label: string,
  corridorType: string,
  waypoints: LocationRecord[],
  distanceKm: number,
  transportType: CompareRoutesInput['transportType']
) {
  const store = getStore();
  const trends = computeAreaSafetyTrends({}).indicators;
  const trendMap = new Map(trends.map((t) => [t.locationId, t]));

  const waypointTrends = waypoints.map((w) => trendMap.get(w.id)).filter(Boolean);
  const scoredTrends = waypointTrends.filter((t) => t && t.ruleScore !== null);

  const avgScore =
    scoredTrends.length > 0
      ? Math.round(
          scoredTrends.reduce((sum, t) => sum + (t?.ruleScore ?? 50), 0) / scoredTrends.length
        )
      : null;

  let concernCategory: ConcernCategory = 'Insufficient Data';
  if (avgScore !== null) {
    if (avgScore < 38) concernCategory = 'Lower Reported Concern';
    else if (avgScore <= 60) concernCategory = 'Moderate Reported Concern';
    else concernCategory = 'Higher Reported Concern';
  }

  const lightingLevels = waypoints
    .map((w) => store.lightingReports.find((l) => l.locationId === w.id)?.lightingLevel)
    .filter(Boolean);

  const lightingSummary =
    lightingLevels.length === 0
      ? 'Insufficient Data'
      : lightingLevels.includes('poorly_lit')
      ? 'Mixed / Includes poorly lit segments (Demo)'
      : lightingLevels.every((l) => l === 'well_lit')
      ? 'Mostly well-lit along main segments (Demo)'
      : 'Moderate street lighting (Demo)';

  const networkItems = waypoints.flatMap((w) =>
    store.networkMeasurements.filter((m) => m.locationId === w.id)
  );
  const avgAvailability =
    networkItems.length > 0
      ? Number(
          (
            networkItems.reduce((sum, m) => sum + m.availabilityPct, 0) / networkItems.length
          ).toFixed(1)
        )
      : null;

  const emergencyCount = waypoints.reduce((acc, w) => {
    const count = store.emergencyServices.filter(
      (svc) =>
        svc.latitude != null &&
        svc.longitude != null &&
        haversineDistanceKm(w.latitude, w.longitude, svc.latitude, svc.longitude) <= 12
    ).length;
    return acc + count;
  }, 0);

  const verifiedIncidentCount = waypoints.reduce((acc, w) => {
    return (
      acc +
      store.incidents.filter(
        (i) =>
          i.verificationStatus === 'verified' &&
          (i.locationId === w.id || i.district.toLowerCase() === w.district.toLowerCase())
      ).length
    );
  }, 0);

  const speed = TRANSPORT_SPEED_KMH[transportType];
  const estimatedMinutes = Math.max(5, Math.round((distanceKm / speed) * 60));

  const reasons: string[] = [];
  if (lightingLevels.includes('well_lit') && !lightingLevels.includes('poorly_lit')) {
    reasons.push('Better documented street lighting coverage along corridor waypoints.');
  } else if (lightingLevels.includes('poorly_lit')) {
    reasons.push('Contains segments with reported poor evening lighting in demonstration data.');
  } else {
    reasons.push('Street lighting data is incomplete for portions of this route.');
  }

  if (avgAvailability !== null) {
    reasons.push(`Stronger sample mobile connectivity (${avgAvailability}% average availability) helps maintain calls/GPS.`);
  } else {
    reasons.push('Insufficient mobile network telemetry along intermediate waypoints.');
  }

  if (emergencyCount > 0) {
    reasons.push(`${emergencyCount} verified police/hospital reference point(s) mapped within 12 km of waypoints.`);
  } else {
    reasons.push('Limited mapped local police/hospital points along corridor (999 / 109 remain nationwide).');
  }

  if (transportType === 'walking' || transportType === 'rickshaw') {
    reasons.push(`For ${transportType}, open-street visibility and lighting carry higher practical weight.`);
  } else {
    reasons.push(`For ${transportType}, main arterial connectivity and mobile signal continuity are prioritized.`);
  }

  return {
    id: label.toLowerCase().replace(/\s+/g, '-'),
    label,
    corridorType,
    concernCategory,
    compositeContextScore: avgScore,
    estimatedDistanceKm: Number(distanceKm.toFixed(1)),
    estimatedDurationMinutes: estimatedMinutes,
    reportedIncidentContext:
      verifiedIncidentCount > 0
        ? `${verifiedIncidentCount} verified demo incident record(s) in corridor districts`
        : 'Low/no verified incident records in sample dataset',
    lightingSummary,
    emergencyAvailability:
      emergencyCount > 0
        ? `${emergencyCount} nearby police/hospital point(s) mapped`
        : 'Insufficient local facility mapping (999/109 available)',
    networkCoverageSummary:
      avgAvailability !== null
        ? `${avgAvailability}% sample availability (${networkItems.length} readings)`
        : 'Insufficient Data',
    explanationReasons: reasons,
    waypoints: waypoints.map((w) => ({
      id: w.id,
      areaName: w.areaName,
      district: w.district,
      latitude: w.latitude,
      longitude: w.longitude,
    })),
    isDemonstration: true,
  };
}

export function compareSafetyRoutes(input: CompareRoutesInput) {
  const store = getStore();
  const origin = store.locations.find((l) => l.id === input.originLocationId);
  const destination = store.locations.find((l) => l.id === input.destinationLocationId);

  if (!origin || !destination) {
    return { error: 'Origin or destination location could not be found.' as const };
  }
  if (origin.id === destination.id) {
    return { error: 'Please choose two different locations to compare routes.' as const };
  }

  const baseDist = Math.max(1.8, haversineDistanceKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude));

  // Pick a well-covered intermediate hub vs an alternate connector waypoint
  const candidates = store.locations.filter((l) => l.id !== origin.id && l.id !== destination.id);
  const midpointLat = (origin.latitude + destination.latitude) / 2;
  const midpointLng = (origin.longitude + destination.longitude) / 2;

  const sortedByProximity = [...candidates].sort(
    (a, b) =>
      haversineDistanceKm(midpointLat, midpointLng, a.latitude, a.longitude) -
      haversineDistanceKm(midpointLat, midpointLng, b.latitude, b.longitude)
  );

  const primaryHub =
    sortedByProximity.find((c) => c.id === 'loc-dhk-gulshan' || c.id === 'loc-dhk-dhanmondi') ??
    sortedByProximity[0];
  const secondaryHub =
    sortedByProximity.find((c) => c.id !== primaryHub?.id) ?? sortedByProximity[1];

  const routeAWaypoints = primaryHub ? [origin, primaryHub, destination] : [origin, destination];
  const routeBWaypoints = secondaryHub ? [origin, secondaryHub, destination] : [origin, destination];

  // Slight realistic corridor distance multipliers
  const routeADistance = baseDist * 1.15;
  const routeBDistance = baseDist * 1.28;

  const routeA = evaluateCorridor(
    'Route A: Primary Main Corridor',
    'Main Arterial / High-Visibility Route',
    routeAWaypoints,
    routeADistance,
    input.transportType
  );
  const routeB = evaluateCorridor(
    'Route B: Alternate Connector Corridor',
    'Secondary / Connector Route',
    routeBWaypoints,
    routeBDistance,
    input.transportType
  );

  let comparisonSummary =
    'Both routes have comparable available context in the demonstration dataset. Always prioritize well-lit, populated roads and verify live conditions.';
  if (
    routeA.compositeContextScore !== null &&
    routeB.compositeContextScore !== null &&
    routeA.compositeContextScore !== routeB.compositeContextScore
  ) {
    const better = routeA.compositeContextScore < routeB.compositeContextScore ? routeA.label : routeB.label;
    comparisonSummary = `${better} currently shows more favorable contextual indicators (lighting, signal continuity, or lower historical demo incident density). Neither route is guaranteed safe.`;
  }

  return {
    comparison: {
      origin: { id: origin.id, areaName: origin.areaName, district: origin.district },
      destination: { id: destination.id, areaName: destination.areaName, district: destination.district },
      transportType: input.transportType,
      comparisonSummary,
      routes: [routeA, routeB],
      disclaimer:
        'Route comparison uses historical demonstration data, lighting audits, and sample connectivity. No route can be labelled guaranteed safe.',
      lastUpdated: '2026-11-20',
      isDemonstration: true,
    },
  };
}
