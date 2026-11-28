import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Hospital,
  MapPin,
  Navigation,
  PhoneCall,
  Plus,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { apiGet } from '../services/api';
import type { EmergencyHelpline } from '../types/domain';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { haversineKm, loadOfflinePack, saveOfflinePack } from '../utils/offlineSafetyPack';

interface EmergencyDirectoryResponse {
  nationalHelplines: EmergencyHelpline[];
  facilities: EmergencyHelpline[];
  districts: string[];
  guidance: string[];
  locationSharingDesignNote: string;
}

interface TrustedContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

const TRUSTED_CONTACTS_KEY = 'narisafe_trusted_contacts';

export function EmergencyPage() {
  const [district, setDistrict] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);

  const [data, setData] = useState<EmergencyDirectoryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [trustedContacts, setTrustedContacts] = useState<TrustedContact[]>(() => {
    try {
      const saved = localStorage.getItem(TRUSTED_CONTACTS_KEY);
      return saved ? (JSON.parse(saved) as TrustedContact[]) : [];
    } catch {
      return [];
    }
  });
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (district) params.set('district', district);
    if (coords) {
      params.set('lat', String(coords.lat));
      params.set('lng', String(coords.lng));
    }

    setLoading(true);
    apiGet<EmergencyDirectoryResponse>(`/emergency?${params.toString()}`)
      .then((res) => {
        setData(res);
        saveOfflinePack({
          nationalHelplines: res.nationalHelplines,
          facilities: res.facilities,
        });
      })
      .catch(() => {
        const pack = loadOfflinePack();
        const facilities = pack.facilities
          .filter((f) => !district || f.district === district)
          .map((f) => ({
            ...f,
            distanceKm:
              coords && f.latitude != null && f.longitude != null
                ? haversineKm(coords.lat, coords.lng, f.latitude, f.longitude)
                : undefined,
          }));
        setData({
          nationalHelplines: pack.nationalHelplines,
          facilities,
          districts: Array.from(new Set(pack.facilities.map((f) => f.district))).sort(),
          guidance: [
            'Call 999 or 109 directly over cellular voice—works even when mobile internet is off.',
            'Share your location via SMS using the SOS Companion page when data is unavailable.',
          ],
          locationSharingDesignNote:
            'Offline fallback active: showing cached verified helplines and facilities.',
        });
      })
      .finally(() => setLoading(false));
  }, [district, coords]);

  function handleLocateMe() {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported by this browser.');
      return;
    }
    setGeoStatus('Requesting device location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setGeoStatus('Device location obtained locally (never stored on server).');
      },
      () => {
        setGeoStatus('Location permission declined or unavailable.');
      }
    );
  }

  async function handleCopyLocation() {
    if (!coords) return;
    const text = `My current location: https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg('Location link copied to clipboard. Paste it into your chosen messaging app.');
    } catch {
      setCopiedMsg(`Copy manually: ${text}`);
    }
  }

  function addTrustedContact(e: FormEvent) {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim()) return;
    const updated = [
      ...trustedContacts,
      {
        id: String(Date.now()),
        name: contactName.trim(),
        relation: contactRelation.trim() || 'Trusted Contact',
        phone: contactPhone.trim(),
      },
    ];
    setTrustedContacts(updated);
    localStorage.setItem(TRUSTED_CONTACTS_KEY, JSON.stringify(updated));
    setContactName('');
    setContactRelation('');
    setContactPhone('');
  }

  function removeTrustedContact(id: string) {
    const updated = trustedContacts.filter((c) => c.id !== id);
    setTrustedContacts(updated);
    localStorage.setItem(TRUSTED_CONTACTS_KEY, JSON.stringify(updated));
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700">
          <PhoneCall className="h-3.5 w-3.5" />
          <span>Verified National Helplines &amp; Local Facilities</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
          Emergency Support Directory
        </h1>
        <p className="text-sm text-[#524B69] mt-1">
          Verified 24/7 emergency contacts across Bangladesh, nearby police stations and hospitals,
          personal trusted contacts, and preparedness guidance.
        </p>
      </div>

      {/* National Helplines */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(data?.nationalHelplines ?? []).map((help) => (
          <a
            key={help.id}
            href={`tel:${help.phoneNumber}`}
            className="rounded-2xl border border-rose-200 bg-white p-5 shadow-xs hover:border-rose-400 hover:shadow-md transition-all space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl font-extrabold text-rose-700">{help.phoneNumber}</span>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                24/7 Verified
              </span>
            </div>
            <h2 className="text-sm font-bold text-[#1E1B2E]">{help.name}</h2>
            <p className="text-xs text-[#524B69]">{help.address}</p>
            <p className="text-[11px] text-slate-500">Source: {help.verificationSource}</p>
          </a>
        ))}
      </div>

      <DisclaimerBanner />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Police Stations & Hospitals */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#1E1B2E] flex items-center gap-2">
                <Hospital className="h-5 w-5 text-[#4C1D95]" />
                <span>Nearby Police Stations &amp; Hospitals</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  aria-label="Filter emergency facilities by district"
                  className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-1.5 text-xs"
                >
                  <option value="">All Districts</option>
                  {(data?.districts ?? []).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleLocateMe}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EDE9FE] px-3 py-1.5 text-xs font-semibold text-[#4C1D95] hover:bg-[#C4B5FD]/50 cursor-pointer"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  <span>Sort by My Location</span>
                </button>
              </div>
            </div>

            {geoStatus && <p className="text-xs text-[#4C1D95]">{geoStatus}</p>}

            {loading ? (
              <p className="text-sm text-[#524B69]">Loading facilities...</p>
            ) : (
              <div className="space-y-3">
                {(data?.facilities ?? []).map((fac) => (
                  <div
                    key={fac.id}
                    className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#EDE9FE] px-2 py-0.5 text-[11px] font-semibold text-[#4C1D95] capitalize">
                          {fac.serviceType.replace('_', ' ')}
                        </span>
                        {fac.distanceKm !== undefined && (
                          <span className="text-xs font-semibold text-[#4C1D95]">
                            ~{fac.distanceKm} km away
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[#1E1B2E]">{fac.name}</h3>
                      <p className="text-xs text-[#524B69]">{fac.address}</p>
                      <p className="text-[11px] text-slate-500">
                        Source: {fac.verificationSource}
                      </p>
                    </div>
                    <a
                      href={`tel:${fac.phoneNumber}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-purple-200 px-3.5 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#EDE9FE] shrink-0"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>{fac.phoneNumber}</span>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Location Sharing Design Card */}
          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#4C1D95]" />
              <span>Manual Location Link Helper &amp; Future SOS Design</span>
            </h2>
            <p className="text-xs text-[#524B69] leading-relaxed">
              {data?.locationSharingDesignNote}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLocateMe}
                className="rounded-xl border border-purple-200 px-3 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#FAF8FC] cursor-pointer"
              >
                1. Read Browser Coordinates
              </button>
              <button
                type="button"
                disabled={!coords}
                onClick={handleCopyLocation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4C1D95] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>2. Copy OpenStreetMap Link</span>
              </button>
            </div>
            {copiedMsg && (
              <p className="text-xs text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                <span>{copiedMsg}</span>
              </p>
            )}
          </div>
        </div>

        {/* Trusted Contacts & Guidance */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#4C1D95]" />
              <span>Your Personal Trusted Contacts (Device Only)</span>
            </h2>
            <p className="text-xs text-[#524B69]">
              Saved only in your local browser for quick dialing—never uploaded to NariSafe servers.
            </p>

            <form onSubmit={addTrustedContact} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Contact Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Relation (e.g., Sister)"
                  value={contactRelation}
                  onChange={(e) => setContactRelation(e.target.value)}
                  className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  placeholder="Phone number"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="flex-1 rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#4C1D95] px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Save
                </button>
              </div>
            </form>

            {trustedContacts.length === 0 ? (
              <p className="text-xs text-slate-500">No personal contacts saved yet.</p>
            ) : (
              <div className="space-y-2">
                {trustedContacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-purple-100 bg-[#FAF8FC] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1E1B2E]">
                        {c.name}{' '}
                        <span className="font-normal text-[#524B69]">({c.relation})</span>
                      </p>
                      <a href={`tel:${c.phone}`} className="text-[#4C1D95] font-medium">
                        {c.phone}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeTrustedContact(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-bold text-[#1E1B2E] flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#4C1D95]" />
              <span>Emergency Guidance</span>
            </h2>
            <ul className="list-disc pl-4 space-y-2 text-xs text-[#524B69] leading-relaxed">
              {(data?.guidance ?? []).map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
