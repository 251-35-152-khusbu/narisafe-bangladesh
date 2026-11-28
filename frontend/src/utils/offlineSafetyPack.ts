import type { ConcernCategory, EmergencyHelpline } from '../types/domain';
import { apiPost } from '../services/api';

const OFFLINE_PACK_KEY = 'narisafe_offline_safety_pack_v1';
const OFFLINE_CHECKIN_QUEUE_KEY = 'narisafe_offline_checkin_queue_v1';

export interface OfflineLocationEntry {
  id: string;
  areaName: string;
  upazila: string;
  district: string;
  division: string;
  latitude: number;
  longitude: number;
  concernCategory: ConcernCategory;
}

export interface OfflineSafetyPack {
  savedAt: string;
  locations: OfflineLocationEntry[];
  facilities: EmergencyHelpline[];
  nationalHelplines: EmergencyHelpline[];
}

export interface QueuedCheckIn {
  id: string;
  status: 'safe_checkin' | 'might_be_in_danger' | 'in_danger';
  latitude: number;
  longitude: number;
  note: string;
  queuedAt: string;
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export const BUILTIN_OFFLINE_PACK: OfflineSafetyPack = {
  savedAt: '2026-11-29T00:00:00.000Z',
  nationalHelplines: [
    {
      id: 'emg-999',
      name: 'National Emergency Service (Police, Fire, Ambulance)',
      serviceType: 'national_helpline',
      phoneNumber: '999',
      address: 'Nationwide Toll-Free Dispatch, Bangladesh',
      district: 'Nationwide',
      is24_7: true,
      isVerified: true,
      verificationSource: 'Government of Bangladesh Official Helpline',
    },
    {
      id: 'emg-109',
      name: 'National Helpline for Violence Against Women & Children',
      serviceType: 'women_support_center',
      phoneNumber: '109',
      address: 'Ministry of Women and Children Affairs (Toll-Free)',
      district: 'Nationwide',
      is24_7: true,
      isVerified: true,
      verificationSource: 'MOWCA Official Helpline',
    },
    {
      id: 'emg-10921',
      name: 'Multi-Sectoral Programme on Violence Against Women Helpline',
      serviceType: 'women_support_center',
      phoneNumber: '10921',
      address: 'MOWCA Support & Counseling Center, Dhaka',
      district: 'Nationwide',
      is24_7: true,
      isVerified: true,
      verificationSource: 'MOWCA Official Directory',
    },
    {
      id: 'emg-333',
      name: 'National Citizen Support Helpline',
      serviceType: 'national_helpline',
      phoneNumber: '333',
      address: 'Bangladesh National Portal',
      district: 'Nationwide',
      is24_7: true,
      isVerified: true,
      verificationSource: 'Bangladesh National Portal',
    },
  ],
  facilities: [
    {
      id: 'emg-dhk-dmch',
      name: 'Dhaka Medical College Hospital (One-Stop Crisis Center)',
      serviceType: 'hospital',
      phoneNumber: '+880-2-55165088',
      address: 'Secretariat Road, Dhaka 1000',
      district: 'Dhaka',
      latitude: 23.7258,
      longitude: 90.3976,
      is24_7: true,
      isVerified: true,
      verificationSource: 'Public Hospital & OCC Directory',
    },
    {
      id: 'emg-dhk-dhanmondi-ps',
      name: 'Dhanmondi Model Police Station',
      serviceType: 'police_station',
      phoneNumber: '+880-2-9661900',
      address: 'Road 6, Dhanmondi, Dhaka 1205',
      district: 'Dhaka',
      latitude: 23.7429,
      longitude: 90.3822,
      is24_7: true,
      isVerified: true,
      verificationSource: 'DMP Public Directory',
    },
    {
      id: 'emg-ctg-cmch',
      name: 'Chattogram Medical College Hospital (OCC)',
      serviceType: 'hospital',
      phoneNumber: '+880-31-619400',
      address: 'Panchlaish, Chattogram',
      district: 'Chattogram',
      latitude: 22.3596,
      longitude: 91.8308,
      is24_7: true,
      isVerified: true,
      verificationSource: 'Public Hospital & OCC Directory',
    },
  ],
  locations: [
    {
      id: 'loc-dhk-dhanmondi',
      areaName: 'Dhanmondi 27 & Lake Road',
      upazila: 'Dhanmondi',
      district: 'Dhaka',
      division: 'Dhaka',
      latitude: 23.7461,
      longitude: 90.3742,
      concernCategory: 'Moderate Reported Concern',
    },
    {
      id: 'loc-dhk-mirpur',
      areaName: 'Mirpur 10 Circle',
      upazila: 'Mirpur',
      district: 'Dhaka',
      division: 'Dhaka',
      latitude: 23.8069,
      longitude: 90.3687,
      concernCategory: 'Higher Reported Concern',
    },
    {
      id: 'loc-dhk-gulshan',
      areaName: 'Gulshan 1 Circle',
      upazila: 'Gulshan',
      district: 'Dhaka',
      division: 'Dhaka',
      latitude: 23.7808,
      longitude: 90.4161,
      concernCategory: 'Lower Reported Concern',
    },
    {
      id: 'loc-ctg-agrabad',
      areaName: 'Agrabad Commercial Area',
      upazila: 'Double Mooring',
      district: 'Chattogram',
      division: 'Chattogram',
      latitude: 22.3237,
      longitude: 91.8126,
      concernCategory: 'Higher Reported Concern',
    },
    {
      id: 'loc-syl-zindabazar',
      areaName: 'Zindabazar',
      upazila: 'Sylhet Sadar',
      district: 'Sylhet',
      division: 'Sylhet',
      latitude: 24.8949,
      longitude: 91.8687,
      concernCategory: 'Moderate Reported Concern',
    },
  ],
};

export function saveOfflinePack(pack: Partial<OfflineSafetyPack>) {
  try {
    const existing = loadOfflinePack();
    const merged: OfflineSafetyPack = {
      savedAt: new Date().toISOString(),
      locations: pack.locations && pack.locations.length > 0 ? pack.locations : existing.locations,
      facilities: pack.facilities && pack.facilities.length > 0 ? pack.facilities : existing.facilities,
      nationalHelplines:
        pack.nationalHelplines && pack.nationalHelplines.length > 0
          ? pack.nationalHelplines
          : existing.nationalHelplines,
    };
    localStorage.setItem(OFFLINE_PACK_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOfflinePack(): OfflineSafetyPack {
  try {
    const raw = localStorage.getItem(OFFLINE_PACK_KEY);
    if (!raw) return BUILTIN_OFFLINE_PACK;
    const parsed = JSON.parse(raw) as OfflineSafetyPack;
    return {
      savedAt: parsed.savedAt ?? BUILTIN_OFFLINE_PACK.savedAt,
      locations: parsed.locations?.length ? parsed.locations : BUILTIN_OFFLINE_PACK.locations,
      facilities: parsed.facilities?.length ? parsed.facilities : BUILTIN_OFFLINE_PACK.facilities,
      nationalHelplines: parsed.nationalHelplines?.length
        ? parsed.nationalHelplines
        : BUILTIN_OFFLINE_PACK.nationalHelplines,
    };
  } catch {
    return BUILTIN_OFFLINE_PACK;
  }
}

export function queueOfflineCheckIn(item: Omit<QueuedCheckIn, 'id' | 'queuedAt'>): QueuedCheckIn {
  const entry: QueuedCheckIn = {
    ...item,
    id: `offline-${Date.now()}`,
    queuedAt: new Date().toISOString(),
  };
  try {
    const list = getQueuedOfflineCheckIns();
    list.push(entry);
    localStorage.setItem(OFFLINE_CHECKIN_QUEUE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function getQueuedOfflineCheckIns(): QueuedCheckIn[] {
  try {
    const raw = localStorage.getItem(OFFLINE_CHECKIN_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedCheckIn[]) : [];
  } catch {
    return [];
  }
}

export async function flushOfflineCheckIns(): Promise<number> {
  const queued = getQueuedOfflineCheckIns();
  if (queued.length === 0) return 0;

  const remaining: QueuedCheckIn[] = [];
  let synced = 0;

  for (const item of queued) {
    try {
      await apiPost('/companion/checkin', {
        status: item.status,
        latitude: item.latitude,
        longitude: item.longitude,
        note: `${item.note ? `${item.note} ` : ''}[Synced after offline queue @ ${item.queuedAt}]`,
        consentGiven: true,
      });
      synced++;
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(OFFLINE_CHECKIN_QUEUE_KEY, JSON.stringify(remaining));
  return synced;
}
