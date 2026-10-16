'use client';

import React, { useEffect, useRef } from 'react';
import { RouteData, RouteSegment, RiskLevel } from '@/types';

interface RouteMapProps {
  route: RouteData;
  activeSegmentIndex?: number | null;
  onSelectSegment?: (index: number) => void;
}

export function RouteMap({ route, activeSegmentIndex, onSelectSegment }: RouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);

  const getRiskColor = (level: RiskLevel): string => {
    switch (level) {
      case 'CRITICAL':
        return '#9333EA'; // Purple
      case 'HIGH':
        return '#EF4444'; // Red
      case 'MEDIUM':
        return '#F59E0B'; // Amber
      case 'LOW':
        return '#10B981'; // Emerald
      default:
        return '#3B82F6';
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    let isMounted = true;

    // Dynamically load leaflet
    import('leaflet').then((L) => {
      if (!isMounted || !mapContainerRef.current) return;

      // Fix missing leaflet marker icons in Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      // Initialize map instance if not already created
      if (!mapInstanceRef.current) {
        const initialCoords = route.geometry?.[0] || [41.8781, -87.6298];
        const map = L.map(mapContainerRef.current, {
          center: [initialCoords[0], initialCoords[1]],
          zoom: 13,
          zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        const layerGroup = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;
        layerGroupRef.current = layerGroup;
      }

      // Clear previous layers and re-render route
      const layerGroup = layerGroupRef.current;
      layerGroup.clearLayers();

      if (!route.geometry || route.geometry.length === 0) return;

      // 1. Draw overall polyline
      const fullCoords = route.geometry.map((pt) => [pt[0], pt[1]] as [number, number]);
      const mainLine = L.polyline(fullCoords, {
        color: '#155EEF',
        weight: 5,
        opacity: 0.7,
      }).addTo(layerGroup);

      // Fit map bounds to route
      mapInstanceRef.current.fitBounds(mainLine.getBounds(), { padding: [40, 40] });

      // 2. Add Origin and Destination Markers
      const originPt = fullCoords[0];
      const destPt = fullCoords[fullCoords.length - 1];

      const originMarker = L.circleMarker(originPt, {
        radius: 8,
        fillColor: '#10B981',
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 1,
      }).addTo(layerGroup);
      originMarker.bindPopup(`<strong>Origin:</strong> ${route.origin_name}`);

      const destMarker = L.circleMarker(destPt, {
        radius: 8,
        fillColor: '#EF4444',
        color: '#FFFFFF',
        weight: 2,
        fillOpacity: 1,
      }).addTo(layerGroup);
      destMarker.bindPopup(`<strong>Destination:</strong> ${route.dest_name}`);

      // 3. Highlight Segments with color-coded risk polylines
      if (route.segments && route.segments.length > 0) {
        route.segments.forEach((seg: RouteSegment) => {
          const segColor = getRiskColor(seg.segment_risk_level);
          const isSelected = activeSegmentIndex === seg.segment_index;

          const segLine = L.polyline(
            [
              [seg.start_lat, seg.start_lon],
              [seg.end_lat, seg.end_lon],
            ],
            {
              color: segColor,
              weight: isSelected ? 8 : 6,
              opacity: isSelected ? 1.0 : 0.85,
            }
          ).addTo(layerGroup);

          segLine.bindTooltip(
            `<strong>Segment ${seg.segment_index}</strong> (${seg.segment_risk_level} Risk)<br/>Distance: ${seg.distance_m}m<br/>Factors: ${seg.risk_factors.join(', ')}`,
            { sticky: true }
          );

          if (onSelectSegment) {
            segLine.on('click', () => onSelectSegment(seg.segment_index));
          }
        });
      }

      // 4. Render alternative route if available
      if (route.alternative_route?.geometry) {
        const altCoords = route.alternative_route.geometry.map((pt) => [pt[0], pt[1]] as [number, number]);
        L.polyline(altCoords, {
          color: '#10B981',
          weight: 4,
          dashArray: '6, 8',
          opacity: 0.8,
        })
          .addTo(layerGroup)
          .bindTooltip(`<strong>Alternative Safer Route</strong> (${route.alternative_route.overall_risk_level} Risk)`);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [route, activeSegmentIndex, onSelectSegment]);

  return (
    <div className="relative w-full h-[480px] rounded-xl overflow-hidden border border-slate-200 shadow-xs">
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
      />
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Map Legend Overlay */}
      <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg p-3 text-xs shadow-md space-y-1.5 pointer-events-none">
        <p className="font-bold text-slate-800 text-[11px] uppercase tracking-wider mb-1">Route Risk Legend</p>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
          <span className="text-slate-700">Low Risk Corridor</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-amber-500"></span>
          <span className="text-slate-700">Medium Risk Corridor</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500"></span>
          <span className="text-slate-700">High Risk Hazard Segment</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-purple-600"></span>
          <span className="text-slate-700">Critical Safety Alert Segment</span>
        </div>
        {route.alternative_available && (
          <div className="flex items-center gap-2 pt-1 border-t border-slate-200 text-emerald-700 font-semibold">
            <span className="w-3 h-0.5 bg-emerald-500 border-dashed border-t"></span>
            <span>Recommended Alternative</span>
          </div>
        )}
      </div>
    </div>
  );
}
