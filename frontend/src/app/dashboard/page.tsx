'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  DashboardOverviewData,
  RiskDistributionItem,
  PredictionsOverTimeItem,
  RuleTriggerFrequencyItem,
  RiskLevel
} from '@/types';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Clock,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Layers,
  Activity,
  Plus
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from 'recharts';

export default function DashboardPage() {
  // 1. Overview Query
  const { data: overview, isLoading: loadingOverview } = useQuery<DashboardOverviewData>({
    queryKey: ['dashboard-overview'],
    queryFn: () => apiClient<DashboardOverviewData>('/dashboard/overview'),
  });

  // 2. Risk Distribution Query
  const { data: riskDist } = useQuery<RiskDistributionItem[]>({
    queryKey: ['dashboard-risk-dist'],
    queryFn: () => apiClient<RiskDistributionItem[]>('/dashboard/risk-distribution'),
  });

  // 3. Predictions Over Time Query
  const { data: trends } = useQuery<PredictionsOverTimeItem[]>({
    queryKey: ['dashboard-trends'],
    queryFn: () => apiClient<PredictionsOverTimeItem[]>('/dashboard/predictions-over-time?days=14'),
  });

  // 4. Rule Trigger Frequency Query
  const { data: ruleTriggers } = useQuery<RuleTriggerFrequencyItem[]>({
    queryKey: ['dashboard-rule-triggers'],
    queryFn: () => apiClient<RuleTriggerFrequencyItem[]>('/dashboard/rule-triggers'),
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

  const getRiskBarColor = (name: string) => {
    switch (name) {
      case 'CRITICAL':
        return '#9333EA';
      case 'HIGH':
        return '#EF4444';
      case 'MEDIUM':
        return '#F59E0B';
      case 'LOW':
        return '#10B981';
      default:
        return '#3B82F6';
    }
  };

  return (
    <DashboardLayout
      title="Personal Safety Decision Support System"
      subtitle="Hybrid Symbolic-Neural Risk Analytics & Multi-Agent Observability"
    >
      {/* Top Banner Action */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-xl p-6 sm:p-8 text-white shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            Production Research Environment
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">AI Predictive Risk Mapping & Safe Routes</h2>
          <p className="text-sm text-blue-100 max-w-2xl leading-relaxed">
            Combining a trained Tabular Multi-Layer Perceptron neural network with deterministic symbolic safety rules.
            Every decision generates a fully verifiable, multi-agent reasoning trace.
          </p>
        </div>
        <Link
          href="/assessment"
          className="bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm py-3 px-6 rounded-lg flex items-center justify-center gap-2 shrink-0 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Risk Assessment</span>
        </Link>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Assessments */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Total Assessments</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold text-slate-900 font-mono">
              {loadingOverview ? '—' : overview?.total_assessments ?? 0}
            </h3>
            <p className="text-xs text-slate-600 mt-1 font-medium">Logged to decision trace repository</p>
          </div>
        </div>

        {/* High & Critical Cases */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">High & Critical Risk</span>
            <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold text-red-600 font-mono">
              {loadingOverview ? '—' : overview?.high_critical_risk_count ?? 0}
            </h3>
            <p className="text-xs text-slate-600 mt-1 font-medium">Requiring safety intervention / rerouting</p>
          </div>
        </div>

        {/* Average Confidence */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Average Confidence</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold text-slate-900 font-mono">
              {loadingOverview ? '—' : `${((overview?.average_confidence ?? 0) * 100).toFixed(1)}%`}
            </h3>
            <p className="text-xs text-slate-600 mt-1 font-medium">Calibrated dual-paradigm certainty</p>
          </div>
        </div>

        {/* Conflicts & Overrides */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Rule Conflicts Overridden</span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-3xl font-extrabold text-amber-600 font-mono">
              {loadingOverview ? '—' : overview?.conflict_count ?? 0}
            </h3>
            <p className="text-xs text-slate-600 mt-1 font-medium">High-priority safety rule overrides</p>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Risk Distribution Chart */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Database Risk Distribution</h3>
              <p className="text-xs text-slate-500">Live target distribution from evaluated decisions</p>
            </div>
            <Activity className="w-4 h-4 text-slate-400" />
          </div>

          <div className="h-60 w-full">
            {riskDist && riskDist.some((d) => d.count > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskDist} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    formatter={(val: any) => [`${val} assessments`, 'Count']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#FFF', borderRadius: '6px', fontSize: '11px' }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {riskDist.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={getRiskBarColor(entry.name)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No decision records yet to calculate distribution.
              </div>
            )}
          </div>
        </div>

        {/* Predictions Over Time Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Assessment Trajectory (Past 14 Days)</h3>
              <p className="text-xs text-slate-500">Daily assessment frequency and elevated hazard flags</p>
            </div>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>

          <div className="h-60 w-full">
            {trends && trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0F172A', color: '#FFF', borderRadius: '6px', fontSize: '11px' }}
                  />
                  <Line type="monotone" dataKey="count" stroke="#155EEF" strokeWidth={2} name="Total Decisions" />
                  <Line type="monotone" dataKey="high_risk_count" stroke="#EF4444" strokeWidth={2} name="High Risk Alerts" />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No time-series data yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top Triggered Symbolic Rules Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Active Symbolic Safety Rules</h3>
            <p className="text-xs text-slate-500">Trigger frequencies logged across historical predictions</p>
          </div>
          <Link href="/rules" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            <span>Manage Rules</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {ruleTriggers && ruleTriggers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-2.5 px-3">Rule Code</th>
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Severity Outcome</th>
                  <th className="py-2.5 px-3 text-right">Fired Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ruleTriggers.map((rule) => (
                  <tr key={rule.rule_code} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 font-mono font-bold text-blue-700">{rule.rule_code}</td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">{rule.rule_name}</td>
                    <td className="py-2.5 px-3 font-mono">{rule.priority}</td>
                    <td className="py-2.5 px-3">{getRiskBadge(rule.outcome)}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{rule.trigger_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic py-2">
            No rule executions recorded yet. Rules are evaluated dynamically during each risk assessment.
          </p>
        )}
      </div>

      {/* Recent Decisions Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Decision Traces</h3>
            <p className="text-xs text-slate-500">Real records persisted in database with full audit trails</p>
          </div>
          <Link href="/predictions" className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1">
            <span>View Full History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {overview?.recent_decisions && overview.recent_decisions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-xs">
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Assessed Location</th>
                  <th className="py-3 px-3">Neural Prediction</th>
                  <th className="py-3 px-3">Symbolic Outcome</th>
                  <th className="py-3 px-3">Validation</th>
                  <th className="py-3 px-3">Final Decision</th>
                  <th className="py-3 px-3">Confidence</th>
                  <th className="py-3 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.recent_decisions.map((dec) => (
                  <tr key={dec.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 px-3 text-slate-600 font-mono text-xs">
                      {new Date(dec.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-slate-900">{dec.location_name || 'Downtown Sector'}</td>
                    <td className="py-3.5 px-3">{getRiskBadge(dec.neural_predicted_class)}</td>
                    <td className="py-3.5 px-3">{dec.symbolic_risk_class ? getRiskBadge(dec.symbolic_risk_class) : '—'}</td>
                    <td className="py-3.5 px-3">
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded ${
                        dec.validation_status === 'AGREEMENT'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : dec.validation_status === 'CONFLICT_DETECTED'
                          ? 'bg-amber-50 text-amber-900 border border-amber-200'
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        {dec.validation_status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">{getRiskBadge(dec.final_decision)}</td>
                    <td className="py-3.5 px-3 font-mono font-bold text-slate-900">
                      {(dec.final_confidence * 100).toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <Link
                        href={`/predictions/${dec.id}`}
                        className="text-blue-600 hover:text-blue-800 font-bold text-xs hover:underline"
                      >
                        View Reasoning →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10 space-y-3 bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">No decisions recorded yet</p>
              <p className="text-xs text-slate-500">Run your first hybrid risk assessment to generate real decision traces.</p>
            </div>
            <Link
              href="/assessment"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs py-2 px-3.5 rounded-lg shadow-xs transition-colors"
            >
              <span>Run First Assessment</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
