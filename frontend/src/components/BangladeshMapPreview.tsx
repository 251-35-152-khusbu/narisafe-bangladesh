import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { ConcernCategory, LocationSummary } from '../types/domain';

interface BangladeshMapPreviewProps {
  locations: LocationSummary[];
  heightClass?: string;
}

const CONCERN_COLOR: Record<ConcernCategory, string> = {
  'Lower Reported Concern': '#059669',
  'Moderate Reported Concern': '#D97706',
  'Higher Reported Concern': '#E11D48',
  'Insufficient Data': '#64748B',
};

export function BangladeshMapPreview({
  locations,
  heightClass = 'h-80 md:h-96',
}: BangladeshMapPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.8103, 90.4125],
      zoom: 7,
      scrollWheelZoom: false,
    });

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

    const layerGroup = L.layerGroup().addTo(map);

    locations.forEach((loc) => {
      const color = CONCERN_COLOR[loc.concernCategory] ?? '#64748B';
      const marker = L.circleMarker([loc.latitude, loc.longitude], {
        radius: 9,
        color: '#FFFFFF',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.9,
      });

      marker.bindPopup(
        `<div style="font-family: Inter, sans-serif; min-width: 190px;">
          <strong style="color:#1E1B2E; font-size:13px;">${loc.areaName}</strong><br/>
          <span style="color:#524B69; font-size:12px;">${loc.upazila}, ${loc.district} (${loc.division})</span><br/>
          <span style="display:inline-block; margin-top:6px; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; background:#EDE9FE; color:#4C1D95;">
            ${loc.concernCategory}
          </span><br/>
          <span style="color:#64748B; font-size:11px;">Demonstration Data • Lighting: ${loc.lightingLevel.replace('_', ' ')}</span>
        </div>`
      );

      marker.addTo(layerGroup);
    });

    return () => {
      layerGroup.remove();
    };
  }, [locations]);

  return (
    <div className="rounded-2xl overflow-hidden border border-purple-100 bg-white shadow-sm">
      <div ref={containerRef} className={`w-full ${heightClass} z-0`} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-purple-100 bg-[#FAF8FC] px-4 py-2.5 text-xs text-[#524B69]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Lower Reported Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Moderate Reported Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Higher Reported Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Insufficient Data
          </span>
        </div>
        <span className="font-medium text-[#4C1D95]">OpenStreetMap • Demonstration Markers</span>
      </div>
    </div>
  );
}
