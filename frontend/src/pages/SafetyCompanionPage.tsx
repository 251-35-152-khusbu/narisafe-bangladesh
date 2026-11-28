import { FormEvent, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Compass,
  Copy,
  Hospital,
  Lightbulb,
  MapPin,
  MessageSquare,
  Newspaper,
  PhoneCall,
  Radio,
  Shield,
  ShieldAlert,
  Siren,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import { apiGet, apiPost } from '../services/api';
import type {
  ConcernCategory,
  EmergencyHelpline,
  NetworkMeasurementItem,
  NewsArticleSummary,
  PublicIncidentItem,
  SafetyTrendIndicatorItem,
} from '../types/domain';
import { SafetyBadge } from '../components/ui/SafetyBadge';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import {
  flushOfflineCheckIns,
  getQueuedOfflineCheckIns,
  haversineKm,
  loadOfflinePack,
  queueOfflineCheckIn,
  saveOfflinePack,
} from '../utils/offlineSafetyPack';

interface CompanionSummaryResponse {
  matchedLocation: {
    id: string;
    division: string;
    district: string;
    upazila: string;
    areaName: string;
    latitude: number;
    longitude: number;
    distanceKm: number | null;
    usingLiveCoordinates: boolean;
  };
  safetyTrend: SafetyTrendIndicatorItem;
  safetyMessage: {
    severity: 'normal' | 'caution' | 'elevated' | 'insufficient_data';
    headline: string;
    message: string;
    recommendedActions: string[];
  };
  crimeStatsSummary: {
    reportedIncidents: number;
    victimsCount: number;
    arrestsCount: number;
    pendingCases: number;
    convictionsCount: number;
    district: string;
    hasData: boolean;
    isDemonstration: boolean;
  };
  recentVerifiedIncidents: Array<
    Pick<
      PublicIncidentItem,
      | 'id'
      | 'categoryName'
      | 'approximateArea'
      | 'district'
      | 'incidentDate'
      | 'timeOfDay'
      | 'description'
      | 'dataSource'
      | 'isDemonstration'
    >
  >;
  recentNews: NewsArticleSummary[];
  lighting: {
    lightingLevel: string;
    notes: string;
    dataSource: string;
    lastObservedAt: string;
  } | null;
  networkCoverage: NetworkMeasurementItem[];
  nearestEmergency: EmergencyHelpline[];
  nationalHelplines: EmergencyHelpline[];
  sosMessageTemplate: string;
  availableLocations: Array<{
    id: string;
    areaName: string;
    district: string;
    division: string;
  }>;
}

interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

const SEVERITY_BOX: Record<string, string> = {
  elevated: 'border-rose-300 bg-rose-50/80 text-rose-950',
  caution: 'border-amber-300 bg-amber-50/80 text-amber-950',
  normal: 'border-emerald-300 bg-emerald-50/80 text-emerald-950',
  insufficient_data: 'border-slate-300 bg-slate-50 text-slate-900',
};

function buildOfflineSummary(params: {
  liveCoords: { lat: number; lng: number } | null;
  selectedLocationId: string;
  userStatus: 'safe_checkin' | 'might_be_in_danger' | 'in_danger';
}): CompanionSummaryResponse {
  const pack = loadOfflinePack();
  let matched = pack.locations.find((l) => l.id === params.selectedLocationId) ?? pack.locations[0];
  let distKm: number | null = null;

  if (params.liveCoords) {
    let best = Infinity;
    for (const loc of pack.locations) {
      const d = haversineKm(params.liveCoords.lat, params.liveCoords.lng, loc.latitude, loc.longitude);
      if (d < best) {
        best = d;
        matched = loc;
      }
    }
    distKm = Number.isFinite(best) ? best : null;
  }

  const refLat = params.liveCoords?.lat ?? matched.latitude;
  const refLng = params.liveCoords?.lng ?? matched.longitude;

  const nearestEmergency = pack.facilities
    .filter((f) => f.latitude != null && f.longitude != null)
    .map((f) => ({
      ...f,
      distanceKm: haversineKm(refLat, refLng, f.latitude!, f.longitude!),
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  const effectiveConcern: ConcernCategory =
    distKm !== null && distKm > 25 ? 'Insufficient Data' : matched.concernCategory;

  const statusHeading =
    params.userStatus === 'in_danger'
      ? 'URGENT SOS: I may be in immediate danger and need help.'
      : params.userStatus === 'might_be_in_danger'
      ? 'SAFETY ALERT: I feel unsafe in this area—please stay on the line or check on me.'
      : 'SAFETY CHECK-IN: Sharing my current location.';

  const sosMessageTemplate = `${statusHeading}\nCoordinates: ${refLat.toFixed(5)}, ${refLng.toFixed(5)} (near ${matched.areaName}, ${matched.district})\nMap Link: https://www.openstreetmap.org/?mlat=${refLat.toFixed(5)}&mlon=${refLng.toFixed(5)}#map=16/${refLat.toFixed(5)}/${refLng.toFixed(5)}\nOffline Context: ${effectiveConcern}\nHelplines: 999 / 109`;

  return {
    matchedLocation: {
      id: matched.id,
      division: matched.division,
      district: matched.district,
      upazila: matched.upazila,
      areaName: matched.areaName,
      latitude: matched.latitude,
      longitude: matched.longitude,
      distanceKm: distKm,
      usingLiveCoordinates: Boolean(params.liveCoords),
    },
    safetyTrend: {
      locationId: matched.id,
      areaName: matched.areaName,
      upazila: matched.upazila,
      district: matched.district,
      division: matched.division,
      concernCategory: effectiveConcern,
      trendDirection: 'insufficient_data',
      dataCoverage: 'limited',
      evidenceQuality: 'low',
      ruleScore: null,
      analysisPeriod: `Offline Cached Pack (${pack.savedAt.slice(0, 10)})`,
      lastUpdated: pack.savedAt.slice(0, 10),
      dataSources: ['Offline Cached Safety Pack'],
      factorBreakdown: [],
      isDemonstration: true,
    },
    safetyMessage: {
      severity: effectiveConcern === 'Higher Reported Concern' ? 'elevated' : 'caution',
      headline: `Offline Safety Guidance Near ${matched.areaName}, ${matched.district}`,
      message:
        'Internet connection is unavailable. Live map tiles and online feeds are paused, but GPS coordinates, your cached area context, SMS SOS messaging, and 999 / 109 cellular dialing still work.',
      recommendedActions: [
        'Use Call 999 or Call 109 directly over cellular voice (works without internet).',
        'Use Open SMS App to text your GPS coordinates and map link to a trusted contact.',
        nearestEmergency[0]
          ? `Nearest cached facility: ${nearestEmergency[0].name} (${nearestEmergency[0].phoneNumber}).`
          : 'Stay on lit, populated main roads if travelling.',
      ],
    },
    crimeStatsSummary: {
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
      district: matched.district,
      hasData: false,
      isDemonstration: true,
    },
    recentVerifiedIncidents: [],
    recentNews: [],
    lighting: null,
    networkCoverage: [],
    nearestEmergency,
    nationalHelplines: pack.nationalHelplines,
    sosMessageTemplate,
    availableLocations: pack.locations.map((l) => ({
      id: l.id,
      areaName: l.areaName,
      district: l.district,
      division: l.division,
    })),
  };
}

function CompanionMiniMap({
  lat,
  lng,
  areaName,
  concernCategory,
  facilities,
  isOffline,
}: {
  lat: number;
  lng: number;
  areaName: string;
  concernCategory: ConcernCategory;
  facilities: EmergencyHelpline[];
  isOffline: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, { center: [lat, lng], zoom: 13 });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView([lat, lng], 13, { animate: true });

    const group = L.layerGroup().addTo(map);
    L.circleMarker([lat, lng], {
      radius: 10,
      color: '#FFFFFF',
      weight: 3,
      fillColor: '#4C1D95',
      fillOpacity: 0.95,
    })
      .bindPopup(`<strong>You / Selected Area</strong><br/>${areaName}<br/>${concernCategory}`)
      .addTo(group);

    facilities.forEach((f) => {
      if (f.latitude == null || f.longitude == null) return;
      L.circleMarker([f.latitude, f.longitude], {
        radius: 7,
        color: '#FFFFFF',
        weight: 2,
        fillColor: '#2563EB',
        fillOpacity: 0.9,
      })
        .bindPopup(`<strong>${f.name}</strong><br/>${f.phoneNumber}`)
        .addTo(group);
    });

    return () => {
      group.remove();
    };
  }, [lat, lng, areaName, concernCategory, facilities]);

  return (
    <div className="space-y-1.5">
      <div ref={ref} className="h-60 w-full rounded-xl overflow-hidden border border-purple-100 z-0" />
      {isOffline && (
        <p className="text-[11px] text-amber-800">
          Map background tiles require internet, but your GPS coordinates and nearest emergency
          distances remain calculated locally.
        </p>
      )}
    </div>
  );
}

export function SafetyCompanionPage() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [selectedLocationId, setSelectedLocationId] = useState('loc-dhk-dhanmondi');
  const [liveCoords, setLiveCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [trackingActive, setTrackingActive] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [userStatus, setUserStatus] = useState<'safe_checkin' | 'might_be_in_danger' | 'in_danger'>(
    'safe_checkin'
  );
  const [summary, setSummary] = useState<CompanionSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [trustedPhone, setTrustedPhone] = useState('');
  const [trustedContacts] = useState<TrustedContact[]>(() => {
    try {
      const saved = localStorage.getItem('narisafe_trusted_contacts');
      return saved ? (JSON.parse(saved) as TrustedContact[]) : [];
    } catch {
      return [];
    }
  });

  const [sosText, setSosText] = useState('');
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [checkInNote, setCheckInNote] = useState('');
  const [checkInConsent, setCheckInConsent] = useState(false);
  const [checkInFeedback, setCheckInFeedback] = useState<string | null>(null);
  const [queuedCount, setQueuedCount] = useState(() => getQueuedOfflineCheckIns().length);

  useEffect(() => {
    if (trustedContacts.length > 0 && !trustedPhone) {
      setTrustedPhone(trustedContacts[0].phone);
    }
  }, [trustedContacts, trustedPhone]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOffline(false);
      const synced = await flushOfflineCheckIns();
      setQueuedCount(getQueuedOfflineCheckIns().length);
      if (synced > 0) {
        setCheckInFeedback(`Back online: synced ${synced} queued check-in(s) to NariSafe.`);
      }
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('userStatus', userStatus);
    if (liveCoords) {
      params.set('lat', String(liveCoords.lat));
      params.set('lng', String(liveCoords.lng));
    } else if (selectedLocationId) {
      params.set('locationId', selectedLocationId);
    }

    if (!navigator.onLine) {
      setIsOffline(true);
      const fallback = buildOfflineSummary({ liveCoords, selectedLocationId, userStatus });
      setSummary(fallback);
      setSosText(fallback.sosMessageTemplate);
      setLoading(false);
      return;
    }

    setLoading(true);
    apiGet<CompanionSummaryResponse>(`/companion/summary?${params.toString()}`)
      .then((res) => {
        setIsOffline(false);
        setSummary(res);
        setSosText(res.sosMessageTemplate);
        setError(null);

        // Cache latest location & emergency pack for offline use
        saveOfflinePack({
          facilities: res.nearestEmergency,
          nationalHelplines: res.nationalHelplines,
          locations: res.availableLocations.map((l) => ({
            ...l,
            upazila: l.id === res.matchedLocation.id ? res.matchedLocation.upazila : l.district,
            latitude:
              l.id === res.matchedLocation.id
                ? res.matchedLocation.latitude
                : loadOfflinePack().locations.find((x) => x.id === l.id)?.latitude ?? 23.8103,
            longitude:
              l.id === res.matchedLocation.id
                ? res.matchedLocation.longitude
                : loadOfflinePack().locations.find((x) => x.id === l.id)?.longitude ?? 90.4125,
            concernCategory:
              l.id === res.matchedLocation.id
                ? res.safetyTrend.concernCategory
                : loadOfflinePack().locations.find((x) => x.id === l.id)?.concernCategory ??
                  'Insufficient Data',
          })),
        });
      })
      .catch(() => {
        setIsOffline(true);
        const fallback = buildOfflineSummary({ liveCoords, selectedLocationId, userStatus });
        setSummary(fallback);
        setSosText(fallback.sosMessageTemplate);
      })
      .finally(() => setLoading(false));
  }, [liveCoords, selectedLocationId, userStatus]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  function toggleLiveTracking() {
    if (trackingActive) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setTrackingActive(false);
      setLiveCoords(null);
      setGeoMessage('Live GPS tracking stopped.');
      return;
    }

    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }

    setGeoMessage('Starting opt-in live GPS tracking (works via device GPS even without data)...');
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setLiveCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setTrackingActive(true);
        setGeoMessage(
          `Live GPS active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => {
        setTrackingActive(false);
        setGeoMessage('Location permission denied or unavailable. Using manual area selector.');
      },
      { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
    );
    watchIdRef.current = watchId;
  }

  async function handleCopySos() {
    setCopyFeedback(null);
    try {
      await navigator.clipboard.writeText(sosText);
      setCopyFeedback('SOS message copied to clipboard. Paste it into SMS or Messenger.');
    } catch {
      setCopyFeedback('Copy blocked by browser—select the text box above and copy manually.');
    }
  }

  async function handleLogCheckIn(e: FormEvent) {
    e.preventDefault();
    setCheckInFeedback(null);
    setError(null);
    if (!checkInConsent) {
      setError('Please confirm consent to log this check-in.');
      return;
    }

    const lat = liveCoords?.lat ?? summary?.matchedLocation.latitude ?? 23.8103;
    const lng = liveCoords?.lng ?? summary?.matchedLocation.longitude ?? 90.4125;

    if (isOffline || !navigator.onLine) {
      const queued = queueOfflineCheckIn({
        status: userStatus,
        latitude: lat,
        longitude: lng,
        note: checkInNote,
      });
      setQueuedCount(getQueuedOfflineCheckIns().length);
      setCheckInNote('');
      setCheckInFeedback(
        `Offline: Check-in ${queued.id} queued on this device and will sync when internet returns. Use Call 999 / 109 or Open SMS App right now for immediate help.`
      );
      return;
    }

    try {
      const res = await apiPost<{
        checkIn: { id: string; status: string; matchedAreaName: string; createdAt: string };
        honestNotice: string;
      }>('/companion/checkin', {
        status: userStatus,
        latitude: lat,
        longitude: lng,
        note: checkInNote,
        consentGiven: true,
      });
      setCheckInFeedback(
        `Check-in ${res.checkIn.id} logged (${res.checkIn.matchedAreaName}). ${res.honestNotice}`
      );
      setCheckInNote('');
    } catch {
      const queued = queueOfflineCheckIn({
        status: userStatus,
        latitude: lat,
        longitude: lng,
        note: checkInNote,
      });
      setQueuedCount(getQueuedOfflineCheckIns().length);
      setCheckInFeedback(
        `Network unreachable: Check-in ${queued.id} saved locally for auto-sync. Please use SMS or Call 999 / 109 directly.`
      );
    }
  }

  const smsHref = `sms:${encodeURIComponent(trustedPhone.trim())}?body=${encodeURIComponent(sosText)}`;
  const waHref = trustedPhone.trim()
    ? `https://wa.me/${trustedPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(sosText)}`
    : `https://wa.me/?text=${encodeURIComponent(sosText)}`;

  const activeLat = liveCoords?.lat ?? summary?.matchedLocation.latitude ?? 23.8103;
  const activeLng = liveCoords?.lng ?? summary?.matchedLocation.longitude ?? 90.4125;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {isOffline && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-3"
        >
          <WifiOff className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Offline Mode Active — No Internet Detected</p>
            <p className="text-xs leading-relaxed">
              Live server updates and WhatsApp require mobile data,{' '}
              <strong>but Device GPS, Cached Area Guidance, SMS SOS (`Open SMS App`), and 999 / 109 Phone Calls still work over cellular network</strong>.
              {queuedCount > 0 ? ` (${queuedCount} check-in(s) queued to sync when online.)` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Header & Controls */}
      <div className="rounded-2xl border border-purple-200 bg-gradient-to-br from-[#EDE9FE]/80 via-white to-[#FCE7F3]/50 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#4C1D95] px-3 py-1 text-xs font-semibold text-white">
              <Compass className="h-3.5 w-3.5 text-[#F472B6]" />
              <span>Unified Safety Companion &amp; SOS Web Wrapper</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
              Live Area Safety Brief &amp; SOS Helper
            </h1>
            <p className="text-sm text-[#524B69] mt-1">
              Brings together map context, crime stats, lighting, network coverage, news, trend
              indicators, and offline-ready emergency tools for your location.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={toggleLiveTracking}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs cursor-pointer transition-colors ${
                trackingActive
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-[#4C1D95] text-white hover:bg-[#3B0764]'
              }`}
            >
              <MapPin className="h-4 w-4" />
              <span>{trackingActive ? 'Stop Live GPS Tracking' : 'Enable Opt-In Live GPS'}</span>
            </button>
            <a
              href="tel:999"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Call 999</span>
            </a>
            <a
              href="tel:109"
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Call 109</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-purple-100">
          <div>
            <label className="block text-xs font-semibold text-[#1E1B2E] mb-1">
              {liveCoords ? 'Live GPS Active (Override by stopping GPS)' : 'Select Area Manually'}
            </label>
            <select
              disabled={Boolean(liveCoords)}
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-white px-3 py-2 text-sm disabled:opacity-60"
            >
              {(summary?.availableLocations ?? []).map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.areaName} — {loc.district} ({loc.division})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1B2E] mb-1">
              Your Current Situation (Adapts SOS Message)
            </label>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {[
                { id: 'safe_checkin', label: 'Checking In' },
                { id: 'might_be_in_danger', label: 'Might Be in Danger' },
                { id: 'in_danger', label: 'In Danger (SOS)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setUserStatus(opt.id as 'safe_checkin' | 'might_be_in_danger' | 'in_danger')
                  }
                  className={`rounded-xl px-2.5 py-2 font-semibold border cursor-pointer transition-colors ${
                    userStatus === opt.id
                      ? opt.id === 'in_danger'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : opt.id === 'might_be_in_danger'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-[#4C1D95] text-white border-[#4C1D95]'
                      : 'bg-white text-[#524B69] border-purple-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {geoMessage && <p className="text-xs font-medium text-[#4C1D95]">{geoMessage}</p>}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="rounded-2xl border border-purple-100 bg-white p-8 text-center text-sm text-[#524B69]">
          Collecting all area safety intelligence...
        </div>
      ) : summary ? (
        <>
          {/* Per-Location Safety Message Banner */}
          <div
            className={`rounded-2xl border p-5 sm:p-6 shadow-xs space-y-3 ${
              SEVERITY_BOX[summary.safetyMessage.severity] ?? SEVERITY_BOX.insufficient_data
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {summary.safetyMessage.severity === 'elevated' ? (
                  <Siren className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
                ) : summary.safetyMessage.severity === 'caution' ? (
                  <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
                ) : (
                  <Shield className="h-6 w-6 text-[#4C1D95] shrink-0 mt-0.5" />
                )}
                <div>
                  <h2 className="text-lg font-bold">{summary.safetyMessage.headline}</h2>
                  <p className="text-sm mt-1 leading-relaxed">{summary.safetyMessage.message}</p>
                </div>
              </div>
              <SafetyBadge category={summary.safetyTrend.concernCategory} />
            </div>

            <ul className="list-disc pl-6 space-y-1 text-xs">
              {summary.safetyMessage.recommendedActions.map((act) => (
                <li key={act}>{act}</li>
              ))}
            </ul>
          </div>

          <DisclaimerBanner compact />

          {/* SOS Message Builder & Mini Map */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#1E1B2E] flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-rose-600" />
                  <span>SOS &amp; Safety Check-In Message</span>
                </h2>
                <span className="text-xs text-[#524B69]">SMS works without internet</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E1B2E] mb-1">
                    Trusted Contact Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={trustedPhone}
                    onChange={(e) => setTrustedPhone(e.target.value)}
                    placeholder="e.g., +8801XXXXXXXXX"
                    className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                  />
                </div>
                {trustedContacts.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-[#1E1B2E] mb-1">
                      Saved Contacts (Device Local)
                    </label>
                    <select
                      value={trustedPhone}
                      onChange={(e) => setTrustedPhone(e.target.value)}
                      className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm"
                    >
                      {trustedContacts.map((c) => (
                        <option key={c.id} value={c.phone}>
                          {c.name} ({c.relation}) — {c.phone}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <textarea
                rows={5}
                value={sosText}
                onChange={(e) => setSosText(e.target.value)}
                aria-label="SOS message text"
                className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] p-3 text-xs font-mono text-[#1E1B2E]"
              />

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={smsHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Open SMS App (No Internet Needed)</span>
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                    isOffline ? 'bg-slate-400 pointer-events-none' : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  <span>Share via WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopySos}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-purple-200 bg-[#FAF8FC] px-4 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE9FE] cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy SOS Message</span>
                </button>
              </div>

              {copyFeedback && (
                <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{copyFeedback}</span>
                </p>
              )}

              {/* Opt-in NariSafe Check-In Log */}
              <form
                onSubmit={handleLogCheckIn}
                className="border-t border-purple-100 pt-4 space-y-3"
              >
                <p className="text-xs font-semibold text-[#1E1B2E]">
                  Optional: Log Check-In Inside NariSafe (Queues locally when offline)
                </p>
                <input
                  type="text"
                  value={checkInNote}
                  onChange={(e) => setCheckInNote(e.target.value)}
                  placeholder="Optional brief note (avoid personal names/phone numbers)..."
                  className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-xs"
                />
                <label className="flex items-center gap-2 text-xs text-[#524B69] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checkInConsent}
                    onChange={(e) => setCheckInConsent(e.target.checked)}
                  />
                  <span>I consent to logging my approximate check-in status and coordinates in NariSafe.</span>
                </label>
                <button
                  type="submit"
                  className="rounded-xl bg-[#4C1D95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B0764] cursor-pointer"
                >
                  {isOffline ? 'Queue Check-In Locally' : 'Log Safety Check-In'}
                </button>
                {checkInFeedback && (
                  <p className="text-xs text-emerald-700 font-medium">{checkInFeedback}</p>
                )}
              </form>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
                <Hospital className="h-4 w-4 text-[#4C1D95]" />
                <span>Map &amp; Nearest Police / Hospitals</span>
              </h2>
              <CompanionMiniMap
                lat={activeLat}
                lng={activeLng}
                areaName={summary.matchedLocation.areaName}
                concernCategory={summary.safetyTrend.concernCategory}
                facilities={summary.nearestEmergency}
                isOffline={isOffline}
              />
              <div className="space-y-2">
                {summary.nearestEmergency.map((fac) => (
                  <div
                    key={fac.id}
                    className="flex items-center justify-between rounded-xl border border-purple-100 bg-[#FAF8FC] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1E1B2E]">{fac.name}</p>
                      <p className="text-[#524B69]">
                        {fac.district} • ~{fac.distanceKm} km away
                      </p>
                    </div>
                    <a
                      href={`tel:${fac.phoneNumber}`}
                      className="rounded-lg bg-white border border-purple-200 px-2.5 py-1 font-semibold text-[#4C1D95]"
                    >
                      {fac.phoneNumber}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Unified All-Website Details Grid */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-[#4C1D95]" />
                <span>{summary.crimeStatsSummary.district} Crime Stats (Demo)</span>
              </h3>
              {summary.crimeStatsSummary.hasData ? (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="text-[#524B69] block">Incidents</span>
                    <strong className="text-[#4C1D95] text-base">{summary.crimeStatsSummary.reportedIncidents}</strong>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="text-[#524B69] block">Victims</span>
                    <strong className="text-rose-700 text-base">{summary.crimeStatsSummary.victimsCount}</strong>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="text-[#524B69] block">Arrests</span>
                    <strong className="text-amber-700 text-base">{summary.crimeStatsSummary.arrestsCount}</strong>
                  </div>
                  <div className="rounded-lg bg-[#FAF8FC] p-2">
                    <span className="text-[#524B69] block">Pending / Convict.</span>
                    <strong className="text-slate-700 text-base">
                      {summary.crimeStatsSummary.pendingCases} / {summary.crimeStatsSummary.convictionsCount}
                    </strong>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600">Insufficient Data for this district.</p>
              )}
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#4C1D95]" />
                <span>Safety Trend &amp; Lighting Context</span>
              </h3>
              <div className="rounded-lg bg-[#FAF8FC] p-2.5 text-xs space-y-1">
                <p className="font-semibold text-[#1E1B2E] flex items-center gap-1">
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                  <span>
                    Lighting:{' '}
                    {summary.lighting
                      ? summary.lighting.lightingLevel.replace('_', ' ')
                      : 'Insufficient Data'}
                  </span>
                </p>
                {summary.lighting && <p className="text-[#524B69]">{summary.lighting.notes}</p>}
              </div>
              <p className="text-xs text-[#524B69]">
                Coverage: <strong className="capitalize">{summary.safetyTrend.dataCoverage}</strong> •
                Evidence: <strong className="capitalize">{summary.safetyTrend.evidenceQuality}</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-2">
                <Radio className="h-4 w-4 text-[#4C1D95]" />
                <span>Mobile Signal (Demo Telemetry)</span>
              </h3>
              {summary.networkCoverage.length > 0 ? (
                <div className="space-y-1.5 text-xs">
                  {summary.networkCoverage.slice(0, 4).map((net) => (
                    <div
                      key={net.id}
                      className="flex justify-between rounded-lg bg-[#FAF8FC] px-2.5 py-1.5"
                    >
                      <span className="font-semibold">{net.operatorName}</span>
                      <span className="text-[#4C1D95]">
                        {net.availabilityPct}% • {net.downloadMbps} Mbps
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-600">Insufficient Data for mobile coverage.</p>
              )}
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3 md:col-span-1 lg:col-span-1">
              <h3 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#4C1D95]" />
                <span>Verified Incidents Nearby ({summary.recentVerifiedIncidents.length})</span>
              </h3>
              {summary.recentVerifiedIncidents.length > 0 ? (
                <div className="space-y-2 text-xs">
                  {summary.recentVerifiedIncidents.map((inc) => (
                    <div key={inc.id} className="rounded-lg bg-[#FAF8FC] p-2.5 space-y-0.5">
                      <p className="font-semibold text-[#4C1D95]">
                        {inc.categoryName} ({inc.incidentDate})
                      </p>
                      <p className="text-[#1E1B2E] font-medium">{inc.approximateArea}</p>
                      <p className="text-[#524B69]">{inc.description}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#524B69]">No verified incidents in this district.</p>
              )}
            </div>

            <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3 md:col-span-1 lg:col-span-2">
              <h3 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-2">
                <Newspaper className="h-4 w-4 text-[#4C1D95]" />
                <span>Monitored News Signals ({summary.recentNews.length})</span>
              </h3>
              {summary.recentNews.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {summary.recentNews.map((n) => (
                    <div key={n.id} className="rounded-lg bg-[#FAF8FC] p-3 space-y-1">
                      <span className="rounded bg-white border border-purple-200 px-2 py-0.5 text-[10px] font-semibold text-[#4C1D95]">
                        {n.verificationStatus}
                      </span>
                      <p className="font-semibold text-[#1E1B2E]">{n.headline}</p>
                      <p className="text-[#524B69]">
                        {n.sourceName} • {n.publishedAt}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#524B69]">No recent monitored news items in this district.</p>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
