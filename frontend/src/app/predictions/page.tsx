'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PredictionListItem, RiskLevel } from '@/types';
import { History, Filter, ArrowRight, Layers, MapPin, Plus } from 'lucide-react';

export default function PredictionsHistoryPage() {
  const [filterRisk, setFilterRisk] = useState<string>('ALL');

  const { data: predictions, isLoading } = useQuery<PredictionListItem[]>({
    queryKey: ['predictions-list'],
    queryFn: () => apiClient<PredictionListItem[]>('/predictions/?limit=100'),
  });

  const getRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold px-2 py-0.5 rounded">CRITICAL</span>;
      case 'HIGH':
        return <span className="bg-red-100 text-red-800 border border-red-200 text-xs font-bold px-2 py-0.5 rounded">HIGH</span>;
      case 'MEDIUM':
        return <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold px-2 py-0.5 rounded">MEDIUM</span>;
      case 'LOW':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold px-2 py-0.5 rounded">LOW</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2 py-0.5 rounded">{level}</span>;
    }
  };

  const filteredPredictions = (predictions || []).filter((item) => {
    if (filterRisk === 'ALL') return true;
    return item.final_decision === filterRisk;
  });

  return (
    <DashboardLayout
      title="Decision Trace History"
      subtitle="Complete Relational Archive of Dual-Paradigm Risk Decisions"
    >
      <div className="space-y-6">
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold text-slate-700">Filter by Final Risk:</span>
            <div className="flex gap-1.5">
              {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilterRisk(lvl)}
                  className={`text-xs px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    filterRisk === lvl
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <Link
            href="/assessment"
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-3.5 rounded-lg shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Assessment</span>
          </Link>
        </div>

        {/* Decisions Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs text-slate-500 font-medium">Loading Decision Traces...</p>
            </div>
          ) : filteredPredictions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px] bg-slate-50/75">
                    <th className="py-3 px-4">Date & Time</th>
                    <th className="py-3 px-4">Assessed Location</th>
                    <th className="py-3 px-4">Neural Pred</th>
                    <th className="py-3 px-4">Symbolic Pred</th>
                    <th className="py-3 px-4">Validation Status</th>
                    <th className="py-3 px-4">Final Decision</th>
                    <th className="py-3 px-4">Confidence</th>
                    <th className="py-3 px-4 text-right">Reasoning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPredictions.map((pred) => (
                    <tr key={pred.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {new Date(pred.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}{' '}
                        <span className="text-slate-400">
                          {new Date(pred.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{pred.location_name || 'Chicago Sector'}</span>
                      </td>
                      <td className="py-3 px-4">{getRiskBadge(pred.neural_predicted_class)}</td>
                      <td className="py-3 px-4">
                        {pred.symbolic_risk_class ? getRiskBadge(pred.symbolic_risk_class) : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          pred.validation_status === 'AGREEMENT'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : pred.validation_status === 'CONFLICT_DETECTED'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {pred.validation_status}
                        </span>
                      </td>
                      <td className="py-3 px-4">{getRiskBadge(pred.final_decision)}</td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {(pred.final_confidence * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/predictions/${pred.id}`}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold text-xs hover:underline"
                        >
                          <span>Trace</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 text-center space-y-3">
              <Layers className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">No matching decision traces</p>
              <p className="text-xs text-slate-500">Run a risk assessment to add records to the database.</p>
              <Link
                href="/assessment"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-4 rounded-lg shadow-xs"
              >
                <span>New Risk Assessment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
