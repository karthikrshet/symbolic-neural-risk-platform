'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { RuleItem, RiskLevel } from '@/types';
import {
  BookOpen,
  Plus,
  Play,
  CheckCircle2,
  AlertTriangle,
  ToggleLeft,
  ToggleRight,
  Code,
  Shield,
  Loader2,
  X
} from 'lucide-react';

export default function RulesPage() {
  const queryClient = useQueryClient();

  // Test Rule Sandbox State
  const [selectedRuleForTest, setSelectedRuleForTest] = useState<RuleItem | null>(null);
  const [testFeatures, setTestFeatures] = useState({
    crime_density_score: 72.0,
    violent_crime_ratio: 0.42,
    lighting_level: 0.18,
    emergency_response_time_min: 15.0,
    community_incident_score: 65.0,
    police_presence_score: 18.0,
    commercial_density_score: 20.0,
    hour_of_day: 23,
    is_weekend: 1,
    location_vulnerability_score: 0.90,
  });
  const [testResult, setTestResult] = useState<any | null>(null);
  const [testing, setTesting] = useState(false);

  // New Rule Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newRuleCode, setNewRuleCode] = useState('');
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRuleOutcome, setNewRuleOutcome] = useState<RiskLevel>('HIGH');
  const [newRulePriority, setNewRulePriority] = useState(80);
  const [newRuleConditionsJson, setNewRuleConditionsJson] = useState(
    JSON.stringify(
      {
        logic: 'AND',
        conditions: [
          { field: 'crime_density_score', operator: '>=', value: 70.0 },
          { field: 'lighting_level', operator: '<=', value: 0.30 },
        ],
      },
      null,
      2
    )
  );
  const [createError, setCreateError] = useState<string | null>(null);

  const { data: rules, isLoading } = useQuery<RuleItem[]>({
    queryKey: ['rules-list'],
    queryFn: () => apiClient<RuleItem[]>('/rules/'),
  });

  const handleTestRule = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await apiClient<any>('/rules/test', {
        method: 'POST',
        body: JSON.stringify({
          rule_id: selectedRuleForTest ? selectedRuleForTest.id : undefined,
          features: testFeatures,
        }),
      });
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ error: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleCreateRuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    try {
      const parsedCond = JSON.parse(newRuleConditionsJson);
      await apiClient<RuleItem>('/rules/', {
        method: 'POST',
        body: JSON.stringify({
          code: newRuleCode,
          name: newRuleName,
          description: newRuleDesc,
          conditions: parsedCond,
          outcome: newRuleOutcome,
          priority: newRulePriority,
          is_active: true,
        }),
      });
      queryClient.invalidateQueries({ queryKey: ['rules-list'] });
      setIsCreateOpen(false);
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create rule.');
    }
  };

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

  return (
    <DashboardLayout
      title="Symbolic Rule Management & Verification"
      subtitle="Deterministic Domain Knowledge Constraints & Real-time Rule Execution Engine"
    >
      <div className="space-y-6">
        {/* Header Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Active Knowledge Base Rules</h3>
            <p className="text-xs text-slate-500">
              Deterministic AST conditions evaluated by the Symbolic Reasoning Agent during every prediction.
            </p>
          </div>

          <button
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-3.5 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Rule</span>
          </button>
        </div>

        {/* Rules Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-xs text-slate-500 font-medium">Loading Symbolic Rules...</p>
            </div>
          ) : rules && rules.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px] bg-slate-50/75">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Name & Description</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Outcome</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Interactive Test</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-blue-700">{rule.code}</td>
                      <td className="py-3 px-4 max-w-md">
                        <p className="font-semibold text-slate-900">{rule.name}</p>
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{rule.description}</p>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-700">{rule.priority}</td>
                      <td className="py-3 px-4">{getRiskBadge(rule.outcome)}</td>
                      <td className="py-3 px-4">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded">
                          Active
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedRuleForTest(rule);
                            setTestResult(null);
                          }}
                          className="bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-bold text-[11px] px-2.5 py-1 rounded transition-colors"
                        >
                          Test in Sandbox →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-8 text-center text-xs text-slate-500">No symbolic rules found.</p>
          )}
        </div>

        {/* Interactive "Test Rule" Sandbox Panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Code className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">
                Rule Execution Sandbox: {selectedRuleForTest ? selectedRuleForTest.code : 'All Active Rules'}
              </h3>
            </div>
            {selectedRuleForTest && (
              <button
                onClick={() => setSelectedRuleForTest(null)}
                className="text-xs text-slate-500 hover:underline"
              >
                Clear Selection (Test General Engine)
              </button>
            )}
          </div>

          <p className="text-xs text-slate-600">
            Provide feature values below to test whether condition logic evaluates to satisfied without affecting
            production data.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-slate-600 font-medium mb-1">Crime Density Score</label>
              <input
                type="number"
                value={testFeatures.crime_density_score}
                onChange={(e) =>
                  setTestFeatures({ ...testFeatures, crime_density_score: parseFloat(e.target.value) })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded p-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Violent Crime Ratio</label>
              <input
                type="number"
                step="0.05"
                value={testFeatures.violent_crime_ratio}
                onChange={(e) =>
                  setTestFeatures({ ...testFeatures, violent_crime_ratio: parseFloat(e.target.value) })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded p-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Lighting Level (0-1)</label>
              <input
                type="number"
                step="0.05"
                value={testFeatures.lighting_level}
                onChange={(e) =>
                  setTestFeatures({ ...testFeatures, lighting_level: parseFloat(e.target.value) })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded p-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-medium mb-1">Location Vulnerability</label>
              <input
                type="number"
                step="0.05"
                value={testFeatures.location_vulnerability_score}
                onChange={(e) =>
                  setTestFeatures({ ...testFeatures, location_vulnerability_score: parseFloat(e.target.value) })
                }
                className="w-full bg-slate-50 border border-slate-300 rounded p-1.5 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={handleTestRule}
              disabled={testing}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              {testing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>Execute Condition Verification</span>
            </button>
          </div>

          {testResult && (
            <div
              className={`p-4 rounded-lg border text-xs space-y-2 ${
                testResult.is_satisfied
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm">
                {testResult.is_satisfied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Rule Triggered Successfully (Outcome: {testResult.outcome})</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Rule Did Not Trigger (Conditions Not Satisfied)</span>
                  </>
                )}
              </div>

              {testResult.condition_evidence && (
                <div className="bg-white/80 border rounded p-2.5 space-y-1 font-mono text-[11px] text-slate-800">
                  {testResult.condition_evidence.map((ev: any, i: number) => (
                    <div key={i} className="flex justify-between">
                      <span>
                        {ev.field} {ev.operator} {ev.threshold}
                      </span>
                      <span className={ev.satisfied ? 'text-emerald-700 font-bold' : 'text-red-700'}>
                        Actual: {ev.actual_value} ({ev.satisfied ? 'PASSED' : 'FAILED'})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Create Rule Modal */}
        {isCreateOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-bold text-base text-slate-900">Define New Symbolic Rule</h3>
                <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {createError && (
                <div className="bg-red-50 text-red-700 text-xs p-2.5 rounded border border-red-200">
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateRuleSubmit} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rule Code (Unique)</label>
                  <input
                    type="text"
                    required
                    value={newRuleCode}
                    onChange={(e) => setNewRuleCode(e.target.value)}
                    placeholder="RULE-CUSTOM-DENSITY-HIGH"
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rule Name</label>
                  <input
                    type="text"
                    required
                    value={newRuleName}
                    onChange={(e) => setNewRuleName(e.target.value)}
                    placeholder="Severe Commercial Disturbance Constraint"
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Description</label>
                  <input
                    type="text"
                    required
                    value={newRuleDesc}
                    onChange={(e) => setNewRuleDesc(e.target.value)}
                    placeholder="Triggers High risk if density exceeds threshold."
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Outcome</label>
                    <select
                      value={newRuleOutcome}
                      onChange={(e) => setNewRuleOutcome(e.target.value as RiskLevel)}
                      className="w-full bg-slate-50 border border-slate-300 rounded p-2"
                    >
                      <option value="CRITICAL">CRITICAL</option>
                      <option value="HIGH">HIGH</option>
                      <option value="MEDIUM">MEDIUM</option>
                      <option value="LOW">LOW</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Priority (1-100)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={newRulePriority}
                      onChange={(e) => setNewRulePriority(parseInt(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Conditions JSON AST</label>
                  <textarea
                    rows={4}
                    value={newRuleConditionsJson}
                    onChange={(e) => setNewRuleConditionsJson(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded p-2 font-mono text-[11px]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg shadow-xs"
                  >
                    Save Rule
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
