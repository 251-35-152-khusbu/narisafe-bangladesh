import { haversineDistanceKm } from '../config/database.js';
import { getStore } from '../models/store.js';

export function getEmergencySupportDirectory(params: {
  district?: string;
  lat?: number;
  lng?: number;
}) {
  const store = getStore();
  const districtFilter = params.district?.trim().toLowerCase() ?? '';

  const nationalHelplines = store.emergencyServices.filter(
    (s) => s.serviceType === 'national_helpline' || s.serviceType === 'women_support_center'
  );

  const facilities = store.emergencyServices
    .filter((s) => s.serviceType === 'police_station' || s.serviceType === 'hospital')
    .filter((s) => !districtFilter || s.district.toLowerCase() === districtFilter)
    .map((svc) => ({
      ...svc,
      distanceKm:
        params.lat !== undefined &&
        params.lng !== undefined &&
        svc.latitude != null &&
        svc.longitude != null
          ? haversineDistanceKm(params.lat, params.lng, svc.latitude, svc.longitude)
          : undefined,
    }))
    .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

  const districts = Array.from(
    new Set(
      store.emergencyServices
        .filter((s) => s.district !== 'Nationwide')
        .map((s) => s.district)
    )
  ).sort();

  return {
    nationalHelplines,
    facilities,
    districts,
    guidance: [
      'Call 999 immediately for Bangladesh Police, Fire Service, or Ambulance dispatch.',
      'Call 109 or 10921 (Ministry of Women and Children Affairs) for 24/7 support and counseling regarding violence against women and children.',
      'Move toward well-lit, populated areas or verified public stations when feeling unsafe.',
      'Share your approximate journey details directly with a trusted family member or friend using your phone messaging app.',
    ],
    locationSharingDesignNote:
      'NariSafe does not dispatch automated SMS/SOS alerts from the web browser. Use the manual copy-coordinates helper only to paste into a trusted contact chat yourself.',
  };
}
