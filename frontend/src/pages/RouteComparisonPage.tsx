import { FormEvent, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ArrowRight,
  Compass,
  Hospital,
  Lightbulb,
  Route as RouteIcon,
  ShieldAlert,
  Signal,
} from 'lucide-react';
import { apiGet, apiPost } from '../services/api';
import type { LocationSummary, RouteComparisonResponse } from '../types/domain';
import { SafetyBadge } from '../components/ui/SafetyBadge';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';

function RouteMap({ comparison }: { comparison: RouteComparisonResponse }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { center: [23.8103, 90.4125], zoom: 11 });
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

    const group = L.layerGroup().addTo(map);
    const allCoords: L.LatLngExpression[] = [];

    comparison.routes.forEach((route, idx) => {
      const coords = route.waypoints.map((w) => [w.latitude, w.longitude] as [number, number]);
      coords.forEach((c) => allCoords.push(c));

      L.polyline(coords, {
        color: idx === 0 ? '#4C1D95' : '#F472B6',
        weight: idx === 0 ? 5 : 4,
        dashArray: idx === 0 ? undefined : '8 6',
      })
        .bindPopup(`<strong>${route.label}</strong><br/>${route.concernCategory}`)
        .addTo(group);

      route.waypoints.forEach((w) => {
        L.circleMarker([w.latitude, w.longitude], {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: idx === 0 ? '#4C1D95' : '#DB2777',
          fillOpacity: 0.9,
        })
          .bindPopup(`<strong>${w.areaName}</strong><br/>${w.district}`)
          .addTo(group);
      });
    });

    if (allCoords.length > 0) {
      map.fitBounds(L.latLngBounds(allCoords), { padding: [32, 32] });
    }

    return () => {
      group.remove();
    };
  }, [comparison]);

  return (
    <div className="rounded-2xl overflow-hidden border border-purple-100 bg-white shadow-xs">
      <div ref={containerRef} className="h-72 sm:h-80 w-full z-0" />
      <div className="border-t border-purple-100 bg-[#FAF8FC] px-4 py-2.5 text-xs text-[#524B69] flex flex-wrap gap-4">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-1.5 w-6 rounded bg-[#4C1D95]" /> Route A (Primary Corridor)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-1.5 w-6 rounded border-b-2 border-dashed border-[#F472B6]" /> Route B (Alternate Connector)
        </span>
      </div>
    </div>
  );
}

export function RouteComparisonPage() {
  const [locations, setLocations] = useState<LocationSummary[]>([]);
  const [originId, setOriginId] = useState('loc-dhk-dhanmondi');
  const [destId, setDestId] = useState('loc-dhk-mirpur');
  const [transportType, setTransportType] = useState('rickshaw');

  const [comparison, setComparison] = useState<RouteComparisonResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<LocationSummary[]>('/locations/search')
      .then((locs) => {
        setLocations(locs);
        if (locs.length >= 2) {
          setOriginId(locs[0].id);
          setDestId(locs[1].id);
        }
      })
      .catch(() => {});
  }, []);

  async function handleCompare(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await apiPost<RouteComparisonResponse>('/routes/compare', {
        originLocationId: originId,
        destinationLocationId: destId,
        transportType,
      });
      setComparison(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to compare routes.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
          <RouteIcon className="h-3.5 w-3.5" />
          <span>Journey Context Comparison</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
          Safety Route Comparison
        </h1>
        <p className="text-sm text-[#524B69] mt-1">
          Compare corridor options using reported incident context, street lighting, emergency
          facility availability, and mobile network continuity. No route is ever labelled guaranteed safe.
        </p>
      </div>

      <DisclaimerBanner />

      {/* Input Form */}
      <form
        onSubmit={handleCompare}
        className="rounded-2xl border border-purple-100 bg-white p-5 shadow-xs grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
      >
        <div>
          <label htmlFor="originId" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
            Starting Location
          </label>
          <select
            id="originId"
            value={originId}
            onChange={(e) => setOriginId(e.target.value)}
            className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.areaName} ({loc.district})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="destId" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
            Destination
          </label>
          <select
            id="destId"
            value={destId}
            onChange={(e) => setDestId(e.target.value)}
            className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.areaName} ({loc.district})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="transportType" className="block text-xs font-semibold text-[#1E1B2E] mb-1.5">
            Transportation Type
          </label>
          <select
            id="transportType"
            value={transportType}
            onChange={(e) => setTransportType(e.target.value)}
            className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2.5 text-sm"
          >
            <option value="walking">Walking</option>
            <option value="rickshaw">Rickshaw</option>
            <option value="bus">Public Bus</option>
            <option value="cng">CNG Auto-Rickshaw</option>
            <option value="ride_share">Ride-Share</option>
            <option value="private_car">Private Car</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4C1D95] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3B0764] disabled:opacity-60 cursor-pointer"
        >
          <span>{loading ? 'Comparing...' : 'Compare Routes'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {comparison && (
        <div className="space-y-6">
          <div className="rounded-xl border border-purple-200 bg-[#EDE9FE]/50 p-4 text-sm text-[#1E1B2E] flex items-start gap-2.5">
            <Compass className="h-5 w-5 text-[#4C1D95] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#4C1D95]">Comparison Insight (Demonstration Data)</p>
              <p className="text-xs text-[#524B69] mt-0.5">{comparison.comparisonSummary}</p>
            </div>
          </div>

          <RouteMap comparison={comparison} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {comparison.routes.map((route) => (
              <div
                key={route.id}
                className="rounded-2xl border border-purple-100 bg-white p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-[#1E1B2E]">{route.label}</h2>
                    <p className="text-xs text-[#524B69]">
                      {route.corridorType} • ~{route.estimatedDistanceKm} km (~
                      {route.estimatedDurationMinutes} min by {comparison.transportType.replace('_', ' ')})
                    </p>
                  </div>
                  <SafetyBadge category={route.concernCategory} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-[#FAF8FC] border border-purple-100 p-3 space-y-1">
                    <span className="font-semibold text-[#4C1D95] flex items-center gap-1">
                      <ShieldAlert className="h-3.5 w-3.5" /> Incident Context
                    </span>
                    <p className="text-[#524B69]">{route.reportedIncidentContext}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FC] border border-purple-100 p-3 space-y-1">
                    <span className="font-semibold text-[#4C1D95] flex items-center gap-1">
                      <Lightbulb className="h-3.5 w-3.5" /> Street Lighting
                    </span>
                    <p className="text-[#524B69]">{route.lightingSummary}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FC] border border-purple-100 p-3 space-y-1">
                    <span className="font-semibold text-[#4C1D95] flex items-center gap-1">
                      <Hospital className="h-3.5 w-3.5" /> Emergency Access
                    </span>
                    <p className="text-[#524B69]">{route.emergencyAvailability}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF8FC] border border-purple-100 p-3 space-y-1">
                    <span className="font-semibold text-[#4C1D95] flex items-center gap-1">
                      <Signal className="h-3.5 w-3.5" /> Mobile Network
                    </span>
                    <p className="text-[#524B69]">{route.networkCoverageSummary}</p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#1E1B2E]">Why This Context Matters</p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#524B69]">
                    {route.explanationReasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <p className="text-[11px] text-slate-500 pt-1 border-t border-purple-50">
                  Waypoints: {route.waypoints.map((w) => w.areaName).join(' → ')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
