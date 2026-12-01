import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Eye, MapPin } from 'lucide-react';
import { CHENNAI_MAP_CENTER, CHENNAI_MAP_DEFAULT_ZOOM } from '../config/constants';
import { DispatchPlan, EmergencyFacility, PrioritizedZone } from '../types';
import { SEVERITY_META } from '../utils/formatters';
import { escapeHtml } from '../utils/sanitization';
import { SeverityBadge } from './AccessibilityBar';

interface FloodMapProps {
  zones: PrioritizedZone[];
  facilities: EmergencyFacility[];
  dispatchPlans: DispatchPlan[];
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string) => void;
  highContrast?: boolean;
}

/**
 * Interactive Leaflet/OpenStreetMap visualization of flood zones, shelters, hospitals,
 * and dispatch routes, paired with a WCAG 2.1 AA accessible text/table alternative.
 */
export const FloodMap: React.FC<FloodMapProps> = React.memo(
  ({ zones, facilities, dispatchPlans, selectedZoneId, onSelectZone, highContrast = false }) => {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const layerGroupRef = useRef<L.LayerGroup | null>(null);
    const [showAccessibleTable, setShowAccessibleTable] = useState(false);

    useEffect(() => {
      const container = mapContainerRef.current;
      if (!container || mapInstanceRef.current) {
        return;
      }

      const map = L.map(container, {
        center: CHENNAI_MAP_CENTER,
        zoom: CHENNAI_MAP_DEFAULT_ZOOM,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      layerGroupRef.current = group;

      return () => {
        map.remove();
        mapInstanceRef.current = null;
        layerGroupRef.current = null;
      };
    }, []);

    useEffect(() => {
      const group = layerGroupRef.current;
      const map = mapInstanceRef.current;
      if (!group || !map) {
        return;
      }

      group.clearLayers();

      for (const zone of zones) {
        const meta = SEVERITY_META[zone.severity];
        const isSelected = zone.zoneId === selectedZoneId;
        const radiusMetres =
          zone.severity === 'Destroyed'
            ? 1450
            : zone.severity === 'Major'
              ? 1100
              : zone.severity === 'Minor'
                ? 800
                : 600;

        const circle = L.circle([zone.coordinates.lat, zone.coordinates.lng], {
          color: isSelected ? '#0f172a' : meta.strokeColor,
          weight: isSelected ? 3 : 2,
          fillColor: meta.fillColor,
          fillOpacity: 0.36,
          radius: radiusMetres,
        });

        circle.bindPopup(
          `<div>
            <strong>#${zone.rank} ${escapeHtml(zone.zoneName)} (Ward ${zone.wardNumber})</strong><br/>
            Severity: <strong>${escapeHtml(zone.severity)}</strong> (${Math.round(zone.confidence * 100)}%)<br/>
            Depth: ${zone.waterDepthCm} cm · Georef Error: ${zone.georefErrorMetres} m
          </div>`
        );
        circle.on('click', () => onSelectZone(zone.zoneId));
        circle.addTo(group);
      }

      for (const facility of facilities) {
        const isHospital = facility.type === 'hospital';
        const marker = L.circleMarker([facility.lat, facility.lng], {
          radius: 7,
          color: isHospital ? '#7c3aed' : '#0369a1',
          weight: 2,
          fillColor: isHospital ? '#ddd6fe' : '#bae6fd',
          fillOpacity: 0.95,
        });

        marker.bindPopup(
          `<div>
            <strong>${escapeHtml(facility.name)}</strong><br/>
            Type: ${isHospital ? 'Hospital' : 'Relief Shelter'}<br/>
            Available Capacity: ${facility.available} / ${facility.capacity}
          </div>`
        );
        marker.addTo(group);
      }

      for (const plan of dispatchPlans) {
        if (plan.severity === 'None' || plan.routeWaypoints.length < 2) {
          continue;
        }
        const isHighlighted = plan.zoneId === selectedZoneId;
        const routeLine = L.polyline(plan.routeWaypoints, {
          color: isHighlighted ? '#0f172a' : '#0284c7',
          weight: isHighlighted ? 4 : 2.5,
          dashArray: '6 5',
          opacity: isHighlighted ? 0.95 : 0.7,
        });
        routeLine.bindPopup(
          `<div>
            <strong>Evacuation Corridor: ${escapeHtml(plan.zoneName)}</strong><br/>
            Destination: ${escapeHtml(plan.assignedShelter.name)}<br/>
            Distance: ${plan.routeDistanceKm} km · ETA: ${plan.etaMinutes} min
          </div>`
        );
        routeLine.addTo(group);
      }

      if (selectedZoneId) {
        const selected = zones.find((z) => z.zoneId === selectedZoneId);
        if (selected) {
          map.setView([selected.coordinates.lat, selected.coordinates.lng], 12);
        }
      }
    }, [zones, facilities, dispatchPlans, selectedZoneId, onSelectZone]);

    return (
      <section
        aria-labelledby="flood-map-heading"
        className={`rounded-lg border p-4 ${
          highContrast
            ? 'border-yellow-300 bg-black text-white'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2
              id="flood-map-heading"
              className={`text-base font-semibold ${highContrast ? 'text-yellow-300' : 'text-slate-900'}`}
            >
              Greater Chennai Operational Map (OpenStreetMap)
            </h2>
            <p className={`text-xs ${highContrast ? 'text-slate-200' : 'text-slate-600'}`}>
              Flood severity zones, relief shelters, hospitals, and active dispatch corridors
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAccessibleTable((prev) => !prev)}
            aria-expanded={showAccessibleTable}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 ${
              highContrast
                ? 'border-yellow-300 bg-black text-yellow-300 focus-visible:outline-yellow-300'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100 focus-visible:outline-sky-700'
            }`}
          >
            <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {showAccessibleTable ? 'Hide Accessible Table' : 'Show Accessible Map Table'}
            </span>
          </button>
        </div>

        {/* Map Legend with explicit text labels (never color alone) */}
        <div
          className={`mb-3 flex flex-wrap items-center gap-4 text-xs ${
            highContrast ? 'text-slate-200' : 'text-slate-700'
          }`}
          aria-label="Map legend"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full bg-red-500 border border-red-800 inline-block"
              aria-hidden="true"
            />
            Destroyed (&gt;110 cm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full bg-amber-500 border border-amber-800 inline-block"
              aria-hidden="true"
            />
            Major (60–110 cm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full bg-sky-500 border border-sky-800 inline-block"
              aria-hidden="true"
            />
            Minor (&lt;60 cm)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-full bg-emerald-500 border border-emerald-800 inline-block"
              aria-hidden="true"
            />
            None
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
            Shelter / Hospital
          </span>
        </div>

        <div
          ref={mapContainerRef}
          className="h-[360px] w-full rounded-md border border-slate-300 z-0"
          role="region"
          aria-label="Interactive OpenStreetMap displaying Chennai flood severity zones, shelters, hospitals, and evacuation routes"
        />

        {showAccessibleTable && (
          <div className="mt-4 overflow-x-auto border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold mb-2">
              Accessible Map Data Alternative (Georeferenced Coordinates &amp; Routes)
            </h3>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200">
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Zone
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Severity
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Coordinates (Lat, Lng)
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Georef Error
                  </th>
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    Assigned Shelter
                  </th>
                  <th scope="col" className="py-2 font-semibold">
                    Assigned Hospital
                  </th>
                </tr>
              </thead>
              <tbody>
                {zones.map((zone) => {
                  const plan = dispatchPlans.find((d) => d.zoneId === zone.zoneId);
                  return (
                    <tr key={zone.zoneId} className="border-b border-slate-100">
                      <td className="py-2 pr-3 font-medium">
                        {zone.zoneName} (Ward {zone.wardNumber})
                      </td>
                      <td className="py-2 pr-3">
                        <SeverityBadge severity={zone.severity} highContrast={highContrast} />
                      </td>
                      <td className="py-2 pr-3 font-mono tabular-nums">
                        {zone.coordinates.lat.toFixed(4)}, {zone.coordinates.lng.toFixed(4)}
                      </td>
                      <td className="py-2 pr-3 font-mono tabular-nums">
                        {zone.georefErrorMetres.toFixed(2)} m
                      </td>
                      <td className="py-2 pr-3">{plan?.assignedShelter.name ?? 'N/A'}</td>
                      <td className="py-2">{plan?.assignedHospital.name ?? 'N/A'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }
);
FloodMap.displayName = 'FloodMap';
