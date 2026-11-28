import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type {
  ConcernCategory,
  EmergencyHelpline,
  MapLocationDetail,
  PublicIncidentItem,
} from '../types/domain';

interface InteractiveSafetyMapProps {
  locations: MapLocationDetail[];
  incidents: PublicIncidentItem[];
  emergencyFacilities: EmergencyHelpline[];
  selectedLocationId: string | null;
  onSelectLocation: (loc: MapLocationDetail) => void;
  showAreas: boolean;
  showIncidents: boolean;
  showEmergency: boolean;
}

const CONCERN_COLORS: Record<ConcernCategory, string> = {
  'Lower Reported Concern': '#059669',
  'Moderate Reported Concern': '#D97706',
  'Higher Reported Concern': '#E11D48',
  'Insufficient Data': '#64748B',
};

export function InteractiveSafetyMap({
  locations,
  incidents,
  emergencyFacilities,
  selectedLocationId,
  onSelectLocation,
  showAreas,
  showIncidents,
  showEmergency,
}: InteractiveSafetyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.8103, 90.4125],
      zoom: 7,
      scrollWheelZoom: true,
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

  // Pan smoothly to selected location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedLocationId) return;
    const selected = locations.find((l) => l.id === selectedLocationId);
    if (selected) {
      map.setView([selected.latitude, selected.longitude], Math.max(map.getZoom(), 11), {
        animate: true,
      });
    }
  }, [selectedLocationId, locations]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const layerGroup = L.layerGroup().addTo(map);

    if (showAreas) {
      locations.forEach((loc) => {
        const isSelected = loc.id === selectedLocationId;
        const fill = CONCERN_COLORS[loc.concernCategory] ?? '#64748B';
        const marker = L.circleMarker([loc.latitude, loc.longitude], {
          radius: isSelected ? 12 : 9,
          color: isSelected ? '#4C1D95' : '#FFFFFF',
          weight: isSelected ? 3 : 2,
          fillColor: fill,
          fillOpacity: 0.9,
        });

        marker.on('click', () => onSelectLocation(loc));
        marker.bindPopup(
          `<div style="font-family: Inter, sans-serif; min-width: 210px;">
            <strong style="color:#1E1B2E; font-size:13px;">${loc.areaName}</strong><br/>
            <span style="color:#524B69; font-size:12px;">${loc.upazila}, ${loc.district} (${loc.division})</span><br/>
            <span style="display:inline-block; margin-top:6px; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; background:#EDE9FE; color:#4C1D95;">
              ${loc.concernCategory}
            </span><br/>
            <span style="color:#64748B; font-size:11px;">Demo Data • ${loc.matchingIncidentsCount} verified incident(s)</span>
          </div>`
        );
        marker.addTo(layerGroup);
      });
    }

    if (showIncidents) {
      incidents.forEach((inc) => {
        const marker = L.circleMarker([inc.approximateLat, inc.approximateLng], {
          radius: 7,
          color: '#4C1D95',
          weight: 2,
          fillColor: '#F472B6',
          fillOpacity: 0.9,
        });

        marker.bindPopup(
          `<div style="font-family: Inter, sans-serif; min-width: 210px;">
            <strong style="color:#4C1D95; font-size:12px;">${inc.categoryName} (Approx.)</strong><br/>
            <span style="color:#1E1B2E; font-size:12px; font-weight:500;">${inc.approximateArea}</span><br/>
            <span style="color:#524B69; font-size:11px;">Date: ${inc.incidentDate} (${inc.timeOfDay})</span><br/>
            <p style="color:#524B69; font-size:11px; margin:4px 0;">${inc.description}</p>
            <span style="color:#64748B; font-size:10px;">Source: ${inc.dataSource}</span>
          </div>`
        );
        marker.addTo(layerGroup);
      });
    }

    if (showEmergency) {
      emergencyFacilities.forEach((svc) => {
        if (svc.latitude == null || svc.longitude == null) return;
        const marker = L.circleMarker([svc.latitude, svc.longitude], {
          radius: 8,
          color: '#FFFFFF',
          weight: 2,
          fillColor: '#2563EB',
          fillOpacity: 0.95,
        });

        marker.bindPopup(
          `<div style="font-family: Inter, sans-serif; min-width: 210px;">
            <strong style="color:#1D4ED8; font-size:12px;">${svc.name}</strong><br/>
            <span style="color:#524B69; font-size:11px;">Type: ${svc.serviceType.replace('_', ' ')}</span><br/>
            <span style="color:#1E1B2E; font-size:12px; font-weight:600;">Phone: ${svc.phoneNumber}</span><br/>
            <span style="color:#524B69; font-size:11px;">${svc.address}</span>
          </div>`
        );
        marker.addTo(layerGroup);
      });
    }

    return () => {
      layerGroup.remove();
    };
  }, [
    locations,
    incidents,
    emergencyFacilities,
    selectedLocationId,
    onSelectLocation,
    showAreas,
    showIncidents,
    showEmergency,
  ]);

  return (
    <div className="rounded-2xl overflow-hidden border border-purple-100 bg-white shadow-sm">
      <div ref={containerRef} className="w-full h-[420px] sm:h-[520px] z-0" />
      <div className="border-t border-purple-100 bg-[#FAF8FC] px-4 py-3 text-xs text-[#524B69] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Lower Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Moderate Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Higher Concern
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" /> Insufficient Data
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F472B6] border border-[#4C1D95]" /> Verified Incident (Approx.)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Police / Hospital
          </span>
        </div>
        <span className="font-medium text-[#4C1D95]">OpenStreetMap • Demonstration Layer</span>
      </div>
    </div>
  );
}
