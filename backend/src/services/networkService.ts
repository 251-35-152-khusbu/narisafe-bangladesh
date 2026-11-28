import crypto from 'node:crypto';
import { getStore, saveStore } from '../models/store.js';
import { NetworkMeasurementRecord } from '../models/types.js';
import { SubmitNetworkMeasurementInput } from '../validators/networkValidator.js';

export interface NetworkFilterParams {
  district?: string;
  operator?: string;
}

export function getNetworkCoverage(filters: NetworkFilterParams) {
  const store = getStore();
  const districtFilter = filters.district?.trim().toLowerCase() ?? '';
  const operatorFilter = filters.operator?.trim().toLowerCase() ?? '';

  const filtered = store.networkMeasurements
    .filter((m) => {
      if (districtFilter && m.district.toLowerCase() !== districtFilter) return false;
      if (
        operatorFilter &&
        m.operatorCode.toLowerCase() !== operatorFilter &&
        m.operatorName.toLowerCase() !== operatorFilter
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));

  const operatorSummaries = store.operators.map((op) => {
    const items = filtered.filter((m) => m.operatorId === op.id);
    if (items.length === 0) {
      return {
        operatorId: op.id,
        code: op.code,
        name: op.name,
        brandColor: op.brandColor,
        hasData: false,
        sampleCount: 0,
        has2g: false,
        has3g: false,
        has4g: false,
        has5g: false,
        avgSignalDbm: null,
        avgDownloadMbps: null,
        avgUploadMbps: null,
        avgCallQuality: null,
        avgAvailabilityPct: null,
        lastMeasuredAt: null,
      };
    }

    const avg = (vals: number[]) =>
      Number((vals.reduce((sum, v) => sum + v, 0) / vals.length).toFixed(1));

    return {
      operatorId: op.id,
      code: op.code,
      name: op.name,
      brandColor: op.brandColor,
      hasData: true,
      sampleCount: items.length,
      has2g: items.some((i) => i.has2g),
      has3g: items.some((i) => i.has3g),
      has4g: items.some((i) => i.has4g),
      has5g: items.some((i) => i.has5g),
      avgSignalDbm: Math.round(avg(items.map((i) => i.signalStrengthDbm))),
      avgDownloadMbps: avg(items.map((i) => i.downloadMbps)),
      avgUploadMbps: avg(items.map((i) => i.uploadMbps)),
      avgCallQuality: avg(items.map((i) => i.callQualityScore)),
      avgAvailabilityPct: avg(items.map((i) => i.availabilityPct)),
      lastMeasuredAt: items[0].measuredAt,
    };
  });

  const districts = Array.from(new Set(store.locations.map((l) => l.district))).sort();

  return {
    hasData: filtered.length > 0,
    operatorSummaries,
    measurements: filtered,
    filterOptions: {
      districts,
      operators: store.operators,
    },
    meta: {
      isDemonstration: true,
      dataSource: 'Sample Network Telemetry (Clearly Labelled Demonstration Data)',
      androidTelemetryNote:
        'Schema and consent endpoint (/api/network/measurements) are prepared for future opt-in Android signal telemetry.',
      lastUpdated: '2026-11-16',
    },
  };
}

export function createConsentedNetworkMeasurement(input: SubmitNetworkMeasurementInput) {
  const store = getStore();
  const operator = store.operators.find((op) => op.code === input.operatorCode);
  if (!operator) {
    return { error: 'Unknown mobile operator code.' as const };
  }

  const location = store.locations.find((loc) => loc.id === input.locationId);
  if (!location) {
    return { error: 'Referenced location was not found.' as const };
  }

  const now = new Date().toISOString();
  const record: NetworkMeasurementRecord = {
    id: `net-${crypto.randomUUID().slice(0, 8)}`,
    operatorId: operator.id,
    operatorCode: operator.code,
    operatorName: operator.name,
    locationId: location.id,
    district: location.district,
    areaName: location.areaName,
    has2g: input.has2g,
    has3g: input.has3g,
    has4g: input.has4g,
    has5g: input.has5g,
    signalStrengthDbm: input.signalStrengthDbm,
    downloadMbps: input.downloadMbps,
    uploadMbps: input.uploadMbps,
    callQualityScore: input.callQualityScore,
    availabilityPct: input.availabilityPct,
    measuredAt: input.measuredAt,
    measurementSource: `Consented Field Submission (${input.devicePlatform})`,
    consentRecorded: true,
    isDemonstration: false,
    createdAt: now,
    updatedAt: now,
  };

  store.networkMeasurements.unshift(record);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: null,
    actorRole: 'system',
    action: 'NETWORK_MEASUREMENT_SUBMITTED',
    targetType: 'network_measurement',
    targetId: record.id,
    metadata: {
      operatorCode: record.operatorCode,
      district: record.district,
      consentRecorded: true,
    },
    createdAt: now,
  });
  saveStore();

  return { record };
}
