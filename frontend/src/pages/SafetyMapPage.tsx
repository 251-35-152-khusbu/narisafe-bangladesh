import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Filter,
  Hospital,
  Layers,
  Lightbulb,
  MapPin,
  PhoneCall,
  RotateCcw,
  Search,
  Signal,
} from 'lucide-react';
import { apiGet } from '../services/api';
import type { MapLocationDetail, SafetyMapResponse } from '../types/domain';
import { InteractiveSafetyMap } from '../components/InteractiveSafetyMap';
import { SafetyBadge } from '../components/ui/SafetyBadge';
import { DisclaimerBanner } from '../components/ui/DisclaimerBanner';
import { DataSourceTag } from '../components/ui/DataSourceTag';

const LIGHTING_LABELS: Record<string, string> = {
  well_lit: 'Well Lit (Demo)',
  moderate: 'Moderate Lighting (Demo)',
  poorly_lit: 'Poorly Lit (Demo)',
  insufficient_data: 'Insufficient Data',
};

export function SafetyMapPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [division, setDivision] = useState(searchParams.get('division') ?? '');
  const [district, setDistrict] = useState(searchParams.get('district') ?? '');
  const [upazila, setUpazila] = useState(searchParams.get('upazila') ?? '');
  const [category, setCategory] = useState(searchParams.get('category') ?? '');
  const [fromDate, setFromDate] = useState(searchParams.get('fromDate') ?? '');
  const [toDate, setToDate] = useState(searchParams.get('toDate') ?? '');

  const [showAreas, setShowAreas] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showEmergency, setShowEmergency] = useState(true);

  const [mapData, setMapData] = useState<SafetyMapResponse | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<MapLocationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (division) params.set('division', division);
    if (district) params.set('district', district);
    if (upazila) params.set('upazila', upazila);
    if (category) params.set('category', category);
    if (fromDate) params.set('fromDate', fromDate);
    if (toDate) params.set('toDate', toDate);

    setSearchParams(params, { replace: true });
    setLoading(true);

    apiGet<SafetyMapResponse>(`/map?${params.toString()}`)
      .then((data) => {
        setMapData(data);
        setError(null);
        setSelectedLocation((prev) => {
          if (prev && data.locations.some((l) => l.id === prev.id)) {
            return data.locations.find((l) => l.id === prev.id) ?? null;
          }
          return data.locations[0] ?? null;
        });
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to load safety map data.');
      })
      .finally(() => setLoading(false));
  }, [q, division, district, upazila, category, fromDate, toDate, setSearchParams]);

  function resetFilters() {
    setQ('');
    setDivision('');
    setDistrict('');
    setUpazila('');
    setCategory('');
    setFromDate('');
    setToDate('');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#4C1D95]">
            <MapPin className="h-3.5 w-3.5" />
            <span>Geospatial Explorer • Leaflet &amp; OpenStreetMap</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E1B2E] mt-2">
            Bangladesh Women&apos;s Safety Map
          </h1>
          <p className="text-sm text-[#524B69] mt-1">
            Search divisions, districts, upazilas, and areas to inspect historical demo records,
            lighting observations, emergency services, and mobile connectivity.
          </p>
        </div>

        {mapData && (
          <DataSourceTag
            label={mapData.meta.dataSource}
            isDemonstration={mapData.meta.isDemonstration}
            date={mapData.meta.lastUpdated}
          />
        )}
      </div>

      <DisclaimerBanner />

      {/* Search & Filter Toolbar */}
      <div className="rounded-2xl border border-purple-100 bg-white p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1E1B2E] flex items-center gap-2">
            <Filter className="h-4 w-4 text-[#4C1D95]" />
            <span>Location &amp; Incident Filters</span>
          </h2>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-medium text-[#4C1D95] hover:bg-[#EDE9FE]/50 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search text */}
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search area, upazila, district..."
              aria-label="Search area, upazila, or district"
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] pl-9 pr-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
            />
          </div>

          {/* Division */}
          <select
            value={division}
            onChange={(e) => {
              setDivision(e.target.value);
              setDistrict('');
              setUpazila('');
            }}
            aria-label="Filter by division"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Divisions</option>
            {(mapData?.filterOptions.divisions ?? []).map((div) => (
              <option key={div} value={div}>
                {div}
              </option>
            ))}
          </select>

          {/* District */}
          <select
            value={district}
            onChange={(e) => {
              setDistrict(e.target.value);
              setUpazila('');
            }}
            aria-label="Filter by district"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Districts</option>
            {(mapData?.filterOptions.districts ?? []).map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>

          {/* Upazila */}
          <select
            value={upazila}
            onChange={(e) => setUpazila(e.target.value)}
            aria-label="Filter by upazila"
            className="rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
          >
            <option value="">All Upazilas</option>
            {(mapData?.filterOptions.upazilas ?? []).map((upz) => (
              <option key={upz} value={upz}>
                {upz}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
          {/* Incident Category */}
          <div>
            <label className="block text-xs font-medium text-[#524B69] mb-1">
              Incident Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by incident category"
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
            >
              <option value="">All Categories</option>
              {(mapData?.categories ?? []).map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="block text-xs font-medium text-[#524B69] mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-xs font-medium text-[#524B69] mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-purple-200 bg-[#FAF8FC] px-3 py-2 text-sm focus:border-[#4C1D95] focus:outline-none"
            />
          </div>

          {/* Map Layer Toggles */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-[#524B69] mr-1">
              <Layers className="h-3.5 w-3.5 text-[#4C1D95]" /> Layers:
            </span>
            <label className="inline-flex items-center gap-1 cursor-pointer rounded-lg border border-purple-100 bg-[#FAF8FC] px-2.5 py-1.5">
              <input
                type="checkbox"
                checked={showAreas}
                onChange={(e) => setShowAreas(e.target.checked)}
              />
              <span>Areas</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer rounded-lg border border-purple-100 bg-[#FAF8FC] px-2.5 py-1.5">
              <input
                type="checkbox"
                checked={showIncidents}
                onChange={(e) => setShowIncidents(e.target.checked)}
              />
              <span>Incidents</span>
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer rounded-lg border border-purple-100 bg-[#FAF8FC] px-2.5 py-1.5">
              <input
                type="checkbox"
                checked={showEmergency}
                onChange={(e) => setShowEmergency(e.target.checked)}
              />
              <span>Emergency</span>
            </label>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Map + Area Detail Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <InteractiveSafetyMap
            locations={mapData?.locations ?? []}
            incidents={mapData?.incidents ?? []}
            emergencyFacilities={mapData?.emergencyFacilities ?? []}
            selectedLocationId={selectedLocation?.id ?? null}
            onSelectLocation={setSelectedLocation}
            showAreas={showAreas}
            showIncidents={showIncidents}
            showEmergency={showEmergency}
          />

          {/* Quick Location List */}
          <div className="rounded-2xl border border-purple-100 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E1B2E]">
                Matching Areas ({mapData?.locations.length ?? 0})
              </h2>
              <span className="text-xs text-[#524B69]">Click an area to inspect details</span>
            </div>

            {loading ? (
              <p className="text-sm text-[#524B69]">Loading map areas...</p>
            ) : (mapData?.locations.length ?? 0) === 0 ? (
              <p className="text-sm text-[#524B69]">
                No matching areas found for the selected filters.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {mapData?.locations.map((loc) => {
                  const active = selectedLocation?.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setSelectedLocation(loc)}
                      className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                        active
                          ? 'border-[#4C1D95] bg-[#EDE9FE]/55 shadow-xs'
                          : 'border-purple-100 bg-[#FAF8FC] hover:border-[#C4B5FD]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#1E1B2E]">{loc.areaName}</p>
                      <p className="text-xs text-[#524B69] mb-2">
                        {loc.upazila}, {loc.district}
                      </p>
                      <SafetyBadge category={loc.concernCategory} size="sm" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Selected Area Detail Panel */}
        <div className="lg:col-span-5 space-y-4">
          {selectedLocation ? (
            <div className="rounded-2xl border border-purple-100 bg-white p-5 sm:p-6 shadow-xs space-y-5">
              <div className="space-y-2 border-b border-purple-100 pb-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-[#1E1B2E]">{selectedLocation.areaName}</h2>
                    <p className="text-xs text-[#524B69]">
                      {selectedLocation.upazila} Upazila • {selectedLocation.district} District •{' '}
                      {selectedLocation.division} Division
                    </p>
                  </div>
                  <SafetyBadge category={selectedLocation.concernCategory} />
                </div>
                <p className="text-xs text-[#524B69] leading-relaxed">
                  {selectedLocation.methodologyNote}
                </p>
                <DataSourceTag
                  label={selectedLocation.dataSource}
                  isDemonstration={selectedLocation.isDemonstration}
                  date={selectedLocation.lastUpdated.slice(0, 10)}
                />
              </div>

              {/* Lighting Info */}
              <div className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 space-y-1.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4C1D95] flex items-center gap-1.5">
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>Street Lighting Context</span>
                </h3>
                {selectedLocation.lighting ? (
                  <>
                    <p className="text-sm font-semibold text-[#1E1B2E]">
                      {LIGHTING_LABELS[selectedLocation.lighting.lightingLevel] ??
                        'Insufficient Data'}
                    </p>
                    <p className="text-xs text-[#524B69]">{selectedLocation.lighting.notes}</p>
                    <p className="text-[11px] text-slate-500">
                      Source: {selectedLocation.lighting.dataSource} • Observed{' '}
                      {selectedLocation.lighting.lastObservedAt}
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-medium text-slate-600">Insufficient Data</p>
                )}
              </div>

              {/* Mobile Network Coverage */}
              <div className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4C1D95] flex items-center gap-1.5">
                  <Signal className="h-3.5 w-3.5" />
                  <span>Mobile Network Availability</span>
                </h3>
                {selectedLocation.networkMeasurements.length > 0 ? (
                  <div className="space-y-2">
                    {selectedLocation.networkMeasurements.map((net) => (
                      <div
                        key={net.id}
                        className="flex items-center justify-between rounded-lg bg-white border border-purple-100 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#1E1B2E]">{net.operatorName}</span>
                          <span className="text-[#524B69] ml-2">
                            {net.has5g ? '2G–5G' : net.has4g ? '2G–4G' : '2G/3G'}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-[#4C1D95]">
                            {net.availabilityPct}%
                          </span>
                          <span className="text-[#524B69] ml-2">
                            {net.downloadMbps} Mbps ({net.signalStrengthDbm} dBm)
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium text-slate-600">
                    Insufficient Data (No sample network measurement recorded for this area yet)
                  </p>
                )}
              </div>

              {/* Nearby Emergency Facilities */}
              <div className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-4 space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4C1D95] flex items-center gap-1.5">
                  <Hospital className="h-3.5 w-3.5" />
                  <span>Nearby Emergency Facilities</span>
                </h3>
                {selectedLocation.nearbyEmergencyServices.length > 0 ? (
                  <div className="space-y-2">
                    {selectedLocation.nearbyEmergencyServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="rounded-lg bg-white border border-purple-100 p-2.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#1E1B2E]">{svc.name}</span>
                          {svc.distanceKm !== undefined && (
                            <span className="text-[#4C1D95] font-medium shrink-0">
                              ~{svc.distanceKm} km
                            </span>
                          )}
                        </div>
                        <p className="text-[#524B69]">{svc.address}</p>
                        <p className="inline-flex items-center gap-1 font-semibold text-blue-700">
                          <PhoneCall className="h-3 w-3" /> {svc.phoneNumber}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-medium text-slate-600">
                    Insufficient Data (National helplines 999 and 109 remain available 24/7)
                  </p>
                )}
              </div>

              {/* Historical Verified Incidents */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4C1D95]">
                  Historical Verified Reports ({selectedLocation.matchingIncidentsCount})
                </h3>
                {(mapData?.incidents ?? []).filter(
                  (inc) =>
                    inc.locationId === selectedLocation.id ||
                    inc.district.toLowerCase() === selectedLocation.district.toLowerCase()
                ).length > 0 ? (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {(mapData?.incidents ?? [])
                      .filter(
                        (inc) =>
                          inc.locationId === selectedLocation.id ||
                          inc.district.toLowerCase() === selectedLocation.district.toLowerCase()
                      )
                      .map((inc) => (
                        <div
                          key={inc.id}
                          className="rounded-xl border border-purple-100 bg-[#FAF8FC] p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#4C1D95]">{inc.categoryName}</span>
                            <span className="text-[#524B69]">{inc.incidentDate}</span>
                          </div>
                          <p className="font-medium text-[#1E1B2E]">{inc.approximateArea}</p>
                          <p className="text-[#524B69]">{inc.description}</p>
                          <p className="text-[11px] text-slate-500">
                            {inc.dataSource} • Origin: {inc.recordOrigin.replace('_', ' ')}
                          </p>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#524B69]">
                    No verified incident reports match the active category/date filters in this
                    area.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-purple-100 bg-white p-6 text-sm text-[#524B69]">
              Select an area from the map or list to view safety context, lighting, network
              availability, and emergency facilities.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
