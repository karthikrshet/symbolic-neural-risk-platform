'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { RouteData, RiskLevel } from '@/types';
import {
  Route as RouteIcon,
  Navigation,
  MapPin,
  Clock,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Send,
  Loader2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

// Dynamically import Leaflet Map to avoid SSR window errors
const RouteMap = dynamic(
  () => import('@/components/RouteMap').then((mod) => mod.RouteMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[480px] w-full bg-slate-100 rounded-xl flex flex-col items-center justify-center gap-2 border border-slate-200">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-xs font-semibold text-slate-500">Loading Geospatial OpenStreetMap Tiles...</p>
      </div>
    ),
  }
);

const ROUTE_PRESETS = [
  {
    name: 'Downtown Loop to Lincoln Park (Northbound Corridor)',
    origin: { name: 'Chicago Loop (Jackson Blvd)', lat: 41.8781, lon: -87.6298 },
    dest: { name: 'Lincoln Park Zoo (Clark St)', lat: 41.9214, lon: -87.6359 },
  },
  {
    name: 'West Loop to Pilsen (Southwest Corridor)',
    origin: { name: 'West Loop (Fulton Market)', lat: 41.8867, lon: -87.6483 },
    dest: { name: 'Pilsen Arts District (18th St)', lat: 41.8576, lon: -87.6754 },
  },
  {
    name: 'Magnificent Mile to Hyde Park (South Shore)',
    origin: { name: 'Michigan Ave & Chicago Ave', lat: 41.8972, lon: -87.6244 },
    dest: { name: 'University of Chicago (57th St)', lat: 41.7901, lon: -87.5997 },
  },
];

export default function SafeRoutesPage() {
  const [selectedPreset, setSelectedPreset] = useState(0);
  const [originName, setOriginName] = useState(ROUTE_PRESETS[0].origin.name);
  const [originLat, setOriginLat] = useState(ROUTE_PRESETS[0].origin.lat);
  const [originLon, setOriginLon] = useState(ROUTE_PRESETS[0].origin.lon);

  const [destName, setDestName] = useState(ROUTE_PRESETS[0].dest.name);
  const [destLat, setDestLat] = useState(ROUTE_PRESETS[0].dest.lat);
  const [destLon, setDestLon] = useState(ROUTE_PRESETS[0].dest.lon);

  const [travelHour, setTravelHour] = useState(22);
  const [isWeekend, setIsWeekend] = useState(1);

  const [loading, setLoading] = useState(false);
  const [routeResult, setRouteResult] = useState<RouteData | null>(null);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Auto-fetch initial route on mount
  useEffect(() => {
    fetchRoute(
      ROUTE_PRESETS[0].origin.lat,
      ROUTE_PRESETS[0].origin.lon,
      ROUTE_PRESETS[0].dest.lat,
      ROUTE_PRESETS[0].dest.lon,
      ROUTE_PRESETS[0].origin.name,
      ROUTE_PRESETS[0].dest.name,
      22,
      1
    );
  }, []);

  const handleApplyPreset = (index: number) => {
    setSelectedPreset(index);
    const p = ROUTE_PRESETS[index];
    setOriginName(p.origin.name);
    setOriginLat(p.origin.lat);
    setOriginLon(p.origin.lon);
    setDestName(p.dest.name);
    setDestLat(p.dest.lat);
    setDestLon(p.dest.lon);
    fetchRoute(p.origin.lat, p.origin.lon, p.dest.lat, p.dest.lon, p.origin.name, p.dest.name, travelHour, isWeekend);
  };

  const fetchRoute = async (
    oLat: number,
    oLon: number,
    dLat: number,
    dLon: number,
    oName: string,
    dName: string,
    hour: number,
    wk: number
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiClient<RouteData>('/routes/calculate', {
        method: 'POST',
        body: JSON.stringify({
          origin_name: oName,
          origin_lat: oLat,
          origin_lon: oLon,
          dest_name: dName,
          dest_lat: dLat,
          dest_lon: dLon,
          travel_hour: hour,
          is_weekend: wk,
        }),
      });
      setRouteResult(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to compute route risks.');
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRoute(originLat, originLon, destLat, destLon, originName, destName, travelHour, isWeekend);
  };

  const getRiskBadge = (level?: RiskLevel) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="bg-purple-600 text-white font-bold text-xs px-2.5 py-0.5 rounded">CRITICAL</span>;
      case 'HIGH':
        return <span className="bg-red-600 text-white font-bold text-xs px-2.5 py-0.5 rounded">HIGH</span>;
      case 'MEDIUM':
        return <span className="bg-amber-500 text-white font-bold text-xs px-2.5 py-0.5 rounded">MEDIUM</span>;
      case 'LOW':
        return <span className="bg-emerald-600 text-white font-bold text-xs px-2.5 py-0.5 rounded">LOW</span>;
      default:
        return <span className="bg-slate-500 text-white font-bold text-xs px-2.5 py-0.5 rounded">{level}</span>;
    }
  };

  return (
    <DashboardLayout
      title="Predictive Safe Route Recommendation"
      subtitle="Segment-by-Segment Risk Calculation Using OpenStreetMap Geometries & Multi-Agent Inference"
    >
      <div className="space-y-6">
        {/* Preset Selector */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <RouteIcon className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900">Municipal Corridor Presets</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ROUTE_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplyPreset(idx)}
                className={`text-left p-3 rounded-lg border text-xs transition-all cursor-pointer ${
                  selectedPreset === idx
                    ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <p className="font-bold text-slate-900 mb-1">{preset.name}</p>
                <p className="text-[11px] text-slate-500">
                  {preset.origin.name} → {preset.dest.name}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Route Configuration Form */}
        <form onSubmit={handleCalculateSubmit} className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Origin Landmark / Sector</label>
              <input
                type="text"
                required
                value={originName}
                onChange={(e) => setOriginName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg p-2 outline-hidden"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Destination Landmark</label>
              <input
                type="text"
                required
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg p-2 outline-hidden"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="font-semibold text-slate-700">Departure Hour</label>
                <span className="font-mono font-bold text-blue-700">{travelHour}:00</span>
              </div>
              <input
                type="range"
                min="0"
                max="23"
                value={travelHour}
                onChange={(e) => setTravelHour(parseInt(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block font-semibold text-slate-700 mb-1">Temporal Period</label>
                <select
                  value={isWeekend}
                  onChange={(e) => setIsWeekend(parseInt(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg p-2 outline-hidden"
                >
                  <option value={0}>Weekday</option>
                  <option value={1}>Weekend Night</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                <span>Calculate</span>
              </button>
            </div>
          </div>
        </form>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Route Summary KPI Cards */}
        {routeResult && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Overall Route Risk</span>
              <div className="mt-2 flex items-center gap-2">
                {getRiskBadge(routeResult.overall_risk_level)}
                <span className="text-xs font-mono font-bold text-slate-500">
                  Index: {routeResult.overall_risk_score.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Trajectory Distance</span>
              <div className="mt-2">
                <h4 className="text-xl font-bold font-mono text-slate-900">{routeResult.total_distance_km} km</h4>
                <p className="text-[11px] text-slate-500">Official OSRM driving length</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Estimated Transit Duration</span>
              <div className="mt-2">
                <h4 className="text-xl font-bold font-mono text-slate-900">{routeResult.estimated_duration_min} min</h4>
                <p className="text-[11px] text-slate-500">Dynamic traffic baseline</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Analyzed Segments</span>
              <div className="mt-2">
                <h4 className="text-xl font-bold font-mono text-blue-700">{routeResult.segments.length} sectors</h4>
                <p className="text-[11px] text-slate-500">Individual risk evaluated</p>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Leaflet Route Map */}
        {routeResult && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Geospatial Risk Polyline Map</h3>
                <p className="text-xs text-slate-500">
                  Segments are dynamically color-coded by local neural and symbolic risk calculations.
                </p>
              </div>
            </div>

            <RouteMap
              route={routeResult}
              activeSegmentIndex={activeSegmentIndex}
              onSelectSegment={(idx) => setActiveSegmentIndex(idx)}
            />
          </div>
        )}

        {/* Segment Breakdown Accordion Table */}
        {routeResult && routeResult.segments && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Evaluated Route Segments & Risk Factors</h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                    <th className="py-2.5 px-3">Segment #</th>
                    <th className="py-2.5 px-3">Coordinates (Start → End)</th>
                    <th className="py-2.5 px-3">Length</th>
                    <th className="py-2.5 px-3">Risk Assessment</th>
                    <th className="py-2.5 px-3">Detected Environmental Hazards</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {routeResult.segments.map((seg) => (
                    <tr
                      key={seg.segment_index}
                      onClick={() => setActiveSegmentIndex(seg.segment_index)}
                      className={`cursor-pointer transition-colors ${
                        activeSegmentIndex === seg.segment_index ? 'bg-blue-50/70 font-semibold' : 'hover:bg-slate-50/60'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">Sector {seg.segment_index}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">
                        ({seg.start_lat.toFixed(4)}, {seg.start_lon.toFixed(4)}) → ({seg.end_lat.toFixed(4)}, {seg.end_lon.toFixed(4)})
                      </td>
                      <td className="py-2.5 px-3 font-mono">{seg.distance_m} m</td>
                      <td className="py-2.5 px-3">{getRiskBadge(seg.segment_risk_level)}</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {seg.risk_factors.join('; ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
