import { haversineDistanceKm } from '../config/database.js';
import { getStore } from '../models/store.js';
import { ConcernCategory } from '../models/types.js';

export interface MapFilterParams {
  q?: string;
  division?: string;
  district?: string;
  upazila?: string;
  category?: string;
  fromDate?: string;
  toDate?: string;
}

export function getSafetyMapData(filters: MapFilterParams) {
  const store = getStore();
  const q = filters.q?.trim().toLowerCase() ?? '';
  const division = filters.division?.trim().toLowerCase() ?? '';
  const district = filters.district?.trim().toLowerCase() ?? '';
  const upazila = filters.upazila?.trim().toLowerCase() ?? '';
  const category = filters.category?.trim().toLowerCase() ?? '';
  const fromDate = filters.fromDate?.trim() ?? '';
  const toDate = filters.toDate?.trim() ?? '';

  const indicatorByLoc = new Map(store.safetyIndicators.map((i) => [i.locationId, i]));
  const lightingByLoc = new Map(store.lightingReports.map((l) => [l.locationId, l]));

  // Only expose verified incidents publicly, never pending/rejected/duplicate or reporter user IDs
  const filteredIncidents = store.incidents
    .filter((inc) => inc.verificationStatus === 'verified')
    .filter((inc) => {
      if (category && inc.categorySlug.toLowerCase() !== category && inc.categoryId !== category) {
        return false;
      }
      if (fromDate && inc.incidentDate < fromDate) return false;
      if (toDate && inc.incidentDate > toDate) return false;
      if (district && inc.district.toLowerCase() !== district) return false;
      if (
        q &&
        !inc.approximateArea.toLowerCase().includes(q) &&
        !inc.district.toLowerCase().includes(q) &&
        !inc.categoryName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    })
    .map((inc) => ({
      id: inc.id,
      locationId: inc.locationId,
      categoryId: inc.categoryId,
      categorySlug: inc.categorySlug,
      categoryName: inc.categoryName,
      approximateArea: inc.approximateArea,
      district: inc.district,
      approximateLat: inc.approximateLat,
      approximateLng: inc.approximateLng,
      incidentDate: inc.incidentDate,
      timeOfDay: inc.timeOfDay,
      description: inc.description,
      supportingContext: inc.supportingContext,
      recordOrigin: inc.recordOrigin,
      dataSource: inc.dataSource,
      isDemonstration: inc.isDemonstration,
      updatedAt: inc.updatedAt,
    }));

  const filteredLocations = store.locations
    .filter((loc) => {
      if (division && loc.division.toLowerCase() !== division) return false;
      if (district && loc.district.toLowerCase() !== district) return false;
      if (upazila && loc.upazila.toLowerCase() !== upazila) return false;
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
      const lighting = lightingByLoc.get(loc.id) ?? null;
      const networkMeasurements = store.networkMeasurements.filter((m) => m.locationId === loc.id);
      const nearbyEmergency = store.emergencyServices
        .filter((svc) => svc.latitude !== null && svc.longitude !== null)
        .map((svc) => ({
          ...svc,
          distanceKm: haversineDistanceKm(
            loc.latitude,
            loc.longitude,
            svc.latitude as number,
            svc.longitude as number
          ),
        }))
        .filter((svc) => svc.district.toLowerCase() === loc.district.toLowerCase() || svc.distanceKm <= 15)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      const locationIncidents = filteredIncidents.filter(
        (inc) => inc.locationId === loc.id || inc.district.toLowerCase() === loc.district.toLowerCase()
      );

      return {
        ...loc,
        concernCategory: (indicator?.concernCategory ?? 'Insufficient Data') as ConcernCategory,
        trendDirection: indicator?.trendDirection ?? 'insufficient_data',
        dataCoverage: indicator?.dataCoverage ?? 'insufficient',
        evidenceQuality: indicator?.evidenceQuality ?? 'low',
        analysisPeriod: indicator?.analysisPeriod ?? 'Insufficient Data',
        methodologyNote:
          indicator?.methodologyNote ?? 'Insufficient verified records for this area.',
        lighting,
        networkMeasurements,
        nearbyEmergencyServices: nearbyEmergency,
        matchingIncidentsCount: locationIncidents.length,
        lastUpdated: indicator?.computedAt ?? loc.updatedAt,
        isDemonstration: true,
      };
    });

  const emergencyFacilities = store.emergencyServices
    .filter((svc) => svc.latitude !== null && svc.longitude !== null)
    .filter((svc) => {
      if (district && svc.district.toLowerCase() !== district) return false;
      if (
        q &&
        !svc.name.toLowerCase().includes(q) &&
        !svc.district.toLowerCase().includes(q) &&
        !svc.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

  const divisions = Array.from(new Set(store.locations.map((l) => l.division))).sort();
  const districts = Array.from(
    new Set(
      store.locations
        .filter((l) => !division || l.division.toLowerCase() === division)
        .map((l) => l.district)
    )
  ).sort();
  const upazilas = Array.from(
    new Set(
      store.locations
        .filter(
          (l) =>
            (!division || l.division.toLowerCase() === division) &&
            (!district || l.district.toLowerCase() === district)
        )
        .map((l) => l.upazila)
    )
  ).sort();

  return {
    locations: filteredLocations,
    incidents: filteredIncidents,
    emergencyFacilities,
    categories: store.categories,
    filterOptions: {
      divisions,
      districts,
      upazilas,
    },
    meta: {
      totalLocations: filteredLocations.length,
      totalVerifiedIncidents: filteredIncidents.length,
      totalEmergencyFacilities: emergencyFacilities.length,
      dataSource: 'OpenStreetMap Reference + Demonstration Safety Dataset',
      lastUpdated: '2026-11-20',
      isDemonstration: true,
    },
  };
}

export function getMapLocationById(locationId: string) {
  const data = getSafetyMapData({});
  return data.locations.find((l) => l.id === locationId) ?? null;
}
