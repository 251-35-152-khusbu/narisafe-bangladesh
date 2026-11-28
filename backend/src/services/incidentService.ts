import crypto from 'node:crypto';
import { getStore, saveStore } from '../models/store.js';
import { IncidentRecord } from '../models/types.js';
import { CreateIncidentInput } from '../validators/incidentValidator.js';

const DISTRICT_FALLBACK_COORDS: Record<string, { lat: number; lng: number }> = {
  dhaka: { lat: 23.8103, lng: 90.4125 },
  chattogram: { lat: 22.3569, lng: 91.7832 },
  sylhet: { lat: 24.8949, lng: 91.8687 },
  rajshahi: { lat: 24.3636, lng: 88.6241 },
  khulna: { lat: 22.8456, lng: 89.5403 },
  barishal: { lat: 22.701, lng: 90.3535 },
  rangpur: { lat: 25.7439, lng: 89.2752 },
  mymensingh: { lat: 24.7471, lng: 90.4203 },
};

/**
 * Defense-in-depth PII scrubber: masks accidental emails or Bangladeshi/international phone numbers
 * before persisting community text so sensitive personal details are never stored or exposed.
 */
export function sanitizeSensitiveText(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email-redacted]')
    .replace(/(?:\+?88)?01[3-9]\d{8}/g, '[phone-redacted]')
    .replace(/\b\d{10,17}\b/g, '[number-redacted]');
}

export function findPossibleIncidentDuplicates(candidate: Pick<IncidentRecord, 'id' | 'district' | 'categoryId' | 'incidentDate'>, pool: IncidentRecord[]) {
  const targetTime = new Date(candidate.incidentDate).getTime();
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

  return pool
    .filter((other) => other.id !== candidate.id && other.verificationStatus !== 'rejected')
    .filter((other) => {
      const sameDistrict = other.district.toLowerCase() === candidate.district.toLowerCase();
      const sameCategory = other.categoryId === candidate.categoryId;
      const otherTime = new Date(other.incidentDate).getTime();
      const nearDate = Math.abs(targetTime - otherTime) <= threeDaysMs;
      return sameDistrict && sameCategory && nearDate;
    })
    .map((other) => ({
      id: other.id,
      approximateArea: other.approximateArea,
      incidentDate: other.incidentDate,
      verificationStatus: other.verificationStatus,
    }));
}

export function submitCommunityIncident(
  input: CreateIncidentInput,
  actorUserId: string | null = null
) {
  const store = getStore();

  const category = store.categories.find(
    (c) => c.slug === input.categorySlug || c.id === input.categorySlug
  );
  if (!category) {
    return { error: 'Selected incident category does not exist.' as const };
  }

  const matchedLocation = input.locationId
    ? store.locations.find((l) => l.id === input.locationId)
    : store.locations.find((l) => l.district.toLowerCase() === input.district.toLowerCase());

  const fallback = DISTRICT_FALLBACK_COORDS[input.district.toLowerCase()] ?? {
    lat: 23.8103,
    lng: 90.4125,
  };

  // Approximate coordinate jitter (~300m) so exact locations are never stored
  const baseLat = matchedLocation?.latitude ?? fallback.lat;
  const baseLng = matchedLocation?.longitude ?? fallback.lng;
  const jitterLat = Number((baseLat + 0.0025).toFixed(4));
  const jitterLng = Number((baseLng + 0.0025).toFixed(4));

  const now = new Date();
  const retentionDate = new Date(now);
  retentionDate.setFullYear(retentionDate.getFullYear() + 2);

  const record: IncidentRecord = {
    id: `inc-${crypto.randomUUID().slice(0, 8)}`,
    locationId: matchedLocation?.id ?? null,
    categoryId: category.id,
    categoryName: category.name,
    categorySlug: category.slug,
    reportedByUserId: actorUserId,
    approximateArea: sanitizeSensitiveText(input.approximateArea),
    district: input.district,
    approximateLat: jitterLat,
    approximateLng: jitterLng,
    incidentDate: input.incidentDate,
    timeOfDay: input.timeOfDay,
    description: sanitizeSensitiveText(input.description),
    supportingContext: input.supportingContext
      ? sanitizeSensitiveText(input.supportingContext)
      : undefined,
    consentGiven: true,
    recordOrigin: 'community_submitted',
    verificationStatus: 'pending',
    duplicateOfId: null,
    dataSource: 'Community Submission (Pending Administrator Verification)',
    isDemonstration: false,
    retentionUntil: retentionDate.toISOString(),
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const potentialDuplicates = findPossibleIncidentDuplicates(record, store.incidents);
  store.incidents.unshift(record);

  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId,
    actorRole: actorUserId ? 'user' : 'system',
    action: 'INCIDENT_SUBMITTED',
    targetType: 'incident',
    targetId: record.id,
    metadata: {
      district: record.district,
      categorySlug: record.categorySlug,
      verificationStatus: record.verificationStatus,
      potentialDuplicatesCount: potentialDuplicates.length,
    },
    createdAt: now.toISOString(),
  });

  saveStore();

  return {
    confirmation: {
      id: record.id,
      categoryName: record.categoryName,
      approximateArea: record.approximateArea,
      district: record.district,
      incidentDate: record.incidentDate,
      verificationStatus: record.verificationStatus,
      retentionUntil: record.retentionUntil,
      createdAt: record.createdAt,
      message:
        'Thank you. Your report has been stored securely with pending verification status and will be reviewed by an administrator before appearing publicly.',
    },
  };
}

export function listPublicVerifiedIncidents() {
  const store = getStore();
  return store.incidents
    .filter((inc) => inc.verificationStatus === 'verified')
    .sort((a, b) => b.incidentDate.localeCompare(a.incidentDate))
    .map((inc) => ({
      id: inc.id,
      categoryName: inc.categoryName,
      categorySlug: inc.categorySlug,
      approximateArea: inc.approximateArea,
      district: inc.district,
      incidentDate: inc.incidentDate,
      timeOfDay: inc.timeOfDay,
      description: inc.description,
      recordOrigin: inc.recordOrigin,
      dataSource: inc.dataSource,
      isDemonstration: inc.isDemonstration,
      updatedAt: inc.updatedAt,
    }));
}
