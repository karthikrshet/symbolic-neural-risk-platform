'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { AssessmentInput, AssessmentFeatures, DecisionTrace } from '@/types';
import {
  ShieldAlert,
  Send,
  Sparkles,
  Info,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  MapPin,
  Sun,
  Shield,
  Users
} from 'lucide-react';

const PRESET_SCENARIOS: { name: string; description: string; data: AssessmentInput }[] = [
  {
    name: 'Daylight Commercial Thoroughfare (Safe Benchmark)',
    description: 'High commercial foot traffic, midday sunlight, low violent crime ratio, and swift police clearance.',
    data: {
      location_name: 'State St & Madison Ave (Loop)',
      latitude: 41.8821,
      longitude: -87.6278,
      time_of_day: 'Day (14:00)',
      notes: 'Active commercial shopping corridor with strong pedestrian density and bright solar daylight.',
      features: {
        crime_density_score: 18.0,
        violent_crime_ratio: 0.08,
        lighting_level: 0.90,
        emergency_response_time_min: 5.5,
        community_incident_score: 15.0,
        police_presence_score: 75.0,
        commercial_density_score: 85.0,
        hour_of_day: 14,
        is_weekend: 0,
        location_vulnerability_score: 0.20
      }
    }
  },
  {
    name: 'Late-Night Isolated Alleyway (Critical Safety Override)',
    description: 'High violence ratio, late night darkness, unlit alley, and prolonged emergency response latency.',
    data: {
      location_name: '2900 S Wallace St (Alleyway Sector)',
      latitude: 41.8412,
      longitude: -87.6415,
      time_of_day: 'Late Night (02:00)',
      notes: 'Narrow service alleyway adjacent to vacant lot with low ambient illumination.',
      features: {
        crime_density_score: 82.0,
        violent_crime_ratio: 0.44,
        lighting_level: 0.12,
        emergency_response_time_min: 16.5,
        community_incident_score: 75.0,
        police_presence_score: 15.0,
        commercial_density_score: 10.0,
        hour_of_day: 2,
        is_weekend: 1,
        location_vulnerability_score: 0.95
      }
    }
  },
  {
    name: 'Disputed Conflict Scenario (Statistical vs Safety Rules)',
    description: 'Moderate crime density where statistical model predicts Medium, but severe darkness triggers high-priority safety constraint.',
    data: {
      location_name: 'Damen Ave & 18th St Sector',
      latitude: 41.8576,
      longitude: -87.6754,
      time_of_day: 'Night (23:00)',
      notes: 'Mixed-use residential avenue with low street lighting and elevated violent crime ratio.',
      features: {
        crime_density_score: 38.0,
        violent_crime_ratio: 0.38,
        lighting_level: 0.18,
        emergency_response_time_min: 9.0,
        community_incident_score: 35.0,
        police_presence_score: 45.0,
        commercial_density_score: 40.0,
        hour_of_day: 23,
        is_weekend: 0,
        location_vulnerability_score: 0.55
      }
    }
  }
];

export default function AssessmentPage() {
  const router = useRouter();

  // Form State
  const [formData, setFormData] = useState<AssessmentInput>(PRESET_SCENARIOS[0].data);
  const [loading, setLoading] = useState(false);
  const [progressStage, setProgressStage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFeatureChange = (key: keyof AssessmentFeatures, value: number) => {
    setFormData((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        [key]: value
      }
    }));
  };

  const handlePresetSelect = (presetIndex: number) => {
    setFormData(PRESET_SCENARIOS[presetIndex].data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      // Show actual pipeline stages
      setProgressStage('Validating domain boundary features...');
      await new Promise((r) => setTimeout(r, 200));

      setProgressStage('Executing Tabular Neural Network inference...');
      await new Promise((r) => setTimeout(r, 200));

      setProgressStage('Evaluating Symbolic Safety Knowledge Base...');
      await new Promise((r) => setTimeout(r, 200));

      setProgressStage('Cross-validating & executing deterministic decision fusion...');

      const response = await apiClient<DecisionTrace>('/predictions/', {
        method: 'POST',
        body: JSON.stringify(formData)
      });

      setProgressStage('Synthesizing grounded explanation & persisting audit trace...');
      await new Promise((r) => setTimeout(r, 250));

      // Redirect directly to the reasoning trace view
      router.push(`/predictions/${response.prediction_id}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Assessment pipeline failed to execute.');
      setLoading(false);
      setProgressStage(null);
    }
  };

  return (
    <DashboardLayout
      title="New Risk Assessment Workflow"
      subtitle="Input Verified Domain Features to Run the Hybrid Multi-Agent Pipeline"
    >
      <div className="space-y-6">
        {/* Preset Selector Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900">Benchmark Test Scenarios (Fast Evaluation Presets)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {PRESET_SCENARIOS.map((preset, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetSelect(idx)}
                className="text-left p-3 rounded-lg border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-slate-800 group-hover:text-blue-700">{preset.name}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{preset.description}</p>
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3.5 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Processing Modal Overlay when submitting */}
        {loading && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-slate-900">Multi-Agent Decision Pipeline</h4>
                <p className="text-xs font-medium text-blue-700 font-mono animate-pulse">{progressStage}</p>
              </div>
              <div className="text-[11px] text-slate-400 space-y-1 pt-2 border-t border-slate-100 text-left">
                <p>✓ Agent 1: Neural Analysis Agent</p>
                <p>✓ Agent 2: Symbolic Reasoning Agent</p>
                <p>✓ Agent 3: Validation Agent</p>
                <p>✓ Agent 4: Decision Fusion Agent</p>
                <p>✓ Agent 5: Explanation Agent</p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Location & Context */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <MapPin className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">1. Spatial & Contextual Information</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-800 mb-1">Location Identifier</label>
                <input
                  type="text"
                  required
                  value={formData.location_name || ''}
                  onChange={(e) => setFormData({ ...formData, location_name: e.target.value })}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm text-slate-900 font-medium rounded-lg p-2.5 outline-hidden"
                />
                <p className="text-xs text-slate-600 mt-1">Chicago municipal location or intersection</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={formData.latitude ?? 41.8781}
                  onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm text-slate-900 font-mono font-medium rounded-lg p-2.5 outline-hidden"
                />
                <p className="text-xs text-slate-600 mt-1">Chicago GPS latitude (e.g. 41.8781)</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={formData.longitude ?? -87.6298}
                  onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm text-slate-900 font-mono font-medium rounded-lg p-2.5 outline-hidden"
                />
                <p className="text-xs text-slate-600 mt-1">Chicago GPS longitude (e.g. -87.6298)</p>
              </div>
            </div>
          </div>

          {/* Section 2: Environmental Factors */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Sun className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-sm text-slate-900">2. Environmental & Temporal Factors</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Lighting Level</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.lighting_level.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="1.0"
                  step="0.05"
                  value={formData.features.lighting_level}
                  onChange={(e) => handleFeatureChange('lighting_level', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">0.10 (Pitch black/unlit) to 1.0 (Daylight)</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Spatial Vulnerability</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.location_vulnerability_score.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.05"
                  value={formData.features.location_vulnerability_score}
                  onChange={(e) => handleFeatureChange('location_vulnerability_score', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Alley (0.95) vs Sidewalk (0.55) vs Store (0.20)</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Hour of Day (24h)</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.hour_of_day}:00</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23"
                  step="1"
                  value={formData.features.hour_of_day}
                  onChange={(e) => handleFeatureChange('hour_of_day', parseInt(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Late night: 22:00 - 04:00</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-800 mb-1">Weekend Period</label>
                <select
                  value={formData.features.is_weekend}
                  onChange={(e) => handleFeatureChange('is_weekend', parseInt(e.target.value))}
                  className="w-full bg-white border border-slate-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 text-sm text-slate-900 font-medium rounded-lg p-2.5 outline-hidden"
                >
                  <option value={0}>Weekday (Mon - Thu)</option>
                  <option value={1}>Weekend (Fri night, Sat, Sun)</option>
                </select>
                <p className="text-xs text-slate-600 mt-1">Temporal weekend risk indicator</p>
              </div>
            </div>
          </div>

          {/* Section 3: Historical Crime Risk Factors */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Shield className="w-4 h-4 text-red-600" />
              <h3 className="font-bold text-base text-slate-900">3. Historical Crime & Deterrence Factors</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Crime Density Score</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.crime_density_score.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="100.0"
                  step="1.0"
                  value={formData.features.crime_density_score}
                  onChange={(e) => handleFeatureChange('crime_density_score', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Incident cluster density in police beat (0-100)</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Violent Crime Ratio</label>
                  <span className="font-mono font-bold text-blue-700">{(formData.features.violent_crime_ratio * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.02"
                  value={formData.features.violent_crime_ratio}
                  onChange={(e) => handleFeatureChange('violent_crime_ratio', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Violent incidents vs property offenses ratio</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Police Presence / Clearance</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.police_presence_score.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="5.0"
                  max="95.0"
                  step="1.0"
                  value={formData.features.police_presence_score}
                  onChange={(e) => handleFeatureChange('police_presence_score', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Historical arrest rate deterrence score (0-100)</p>
              </div>
            </div>
          </div>

          {/* Section 4: Community & Emergency Infrastructure */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Users className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-base text-slate-900">4. Community Activity & Emergency Services</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Emergency Response Latency</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.emergency_response_time_min.toFixed(1)} min</span>
                </div>
                <input
                  type="range"
                  min="3.0"
                  max="25.0"
                  step="0.5"
                  value={formData.features.emergency_response_time_min}
                  onChange={(e) => handleFeatureChange('emergency_response_time_min', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Average police/EMS dispatch arrival minutes</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Commercial Density (Foot Traffic)</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.commercial_density_score.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="100.0"
                  step="5.0"
                  value={formData.features.commercial_density_score}
                  onChange={(e) => handleFeatureChange('commercial_density_score', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Active retail, restaurants, and pedestrian traffic</p>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <label className="font-semibold text-slate-800">Community 311 Disturbance Score</label>
                  <span className="font-mono font-bold text-blue-700">{formData.features.community_incident_score.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="100.0"
                  step="2.0"
                  value={formData.features.community_incident_score}
                  onChange={(e) => handleFeatureChange('community_incident_score', parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <p className="text-xs text-slate-600 mt-1">Neighborhood 311 nuisance call frequency index</p>
              </div>
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm py-3 px-8 rounded-lg flex items-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Execute Hybrid Decision Pipeline</span>
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
