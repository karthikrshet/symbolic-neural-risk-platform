'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ComparativeEvaluationData } from '@/types';
import { ConfusionMatrix } from '@/components/ConfusionMatrix';
import {
  BarChart3,
  Play,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  GitMerge,
  Layers,
  Activity,
  Loader2,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';

export default function EvaluationsPage() {
  const queryClient = useQueryClient();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data: evaluation, isLoading } = useQuery<ComparativeEvaluationData>({
    queryKey: ['comparative-evaluation'],
    queryFn: () => apiClient<ComparativeEvaluationData>('/evaluations/current'),
  });

  const handleRunEvaluation = async () => {
    setRunning(true);
    setMessage(null);
    try {
      const res = await apiClient<ComparativeEvaluationData>('/evaluations/run', {
        method: 'POST',
      });
      queryClient.setQueryData(['comparative-evaluation'], res);
      setMessage(`Successfully re-evaluated on ${res.sample_size} test samples.`);
    } catch (err: any) {
      setMessage(`Evaluation failed: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  // Prepare comparison chart data
  const comparisonData = evaluation
    ? [
        {
          metric: 'Accuracy',
          Baseline: +(evaluation.neural_baseline.accuracy * 100).toFixed(1),
          Hybrid: +(evaluation.hybrid_system.accuracy * 100).toFixed(1),
        },
        {
          metric: 'F1 Weighted',
          Baseline: +(evaluation.neural_baseline.f1_weighted * 100).toFixed(1),
          Hybrid: +(evaluation.hybrid_system.f1_weighted * 100).toFixed(1),
        },
        {
          metric: 'Precision',
          Baseline: +(evaluation.neural_baseline.precision_weighted * 100).toFixed(1),
          Hybrid: +(evaluation.hybrid_system.precision_weighted * 100).toFixed(1),
        },
        {
          metric: 'Recall',
          Baseline: +(evaluation.neural_baseline.recall_weighted * 100).toFixed(1),
          Hybrid: +(evaluation.hybrid_system.recall_weighted * 100).toFixed(1),
        },
      ]
    : [];

  return (
    <DashboardLayout
      title="Empirical Model Evaluation"
      subtitle="Benchmark Assessment: Conventional Neural Baseline vs Hybrid Symbolic-Neural System"
    >
      <div className="space-y-6">
        {/* Header Action Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Held-Out Test Set Benchmark</h3>
            <p className="text-xs text-slate-500">
              Evaluated strictly on {evaluation?.sample_size || 744} held-out Chicago crime incident test records.
            </p>
          </div>

          <button
            onClick={handleRunEvaluation}
            disabled={running}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs py-2.5 px-4 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            <span>Run Live Evaluation</span>
          </button>
        </div>

        {message && (
          <div className="bg-blue-50 border border-blue-200 text-blue-800 text-xs p-3 rounded-lg flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center gap-2 bg-white rounded-xl border border-slate-200">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-xs font-semibold text-slate-500">Loading Evaluation Metrics...</p>
          </div>
        ) : evaluation ? (
          <>
            {/* Model Comparison Metric Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Neural Baseline Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-5 h-5 text-slate-700" />
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">Conventional Neural Baseline</h4>
                      <p className="text-[11px] text-slate-500">Pure Statistical Tabular Neural Network</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded uppercase">
                    Baseline
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500 font-medium">Accuracy</span>
                    <h5 className="text-xl font-bold font-mono text-slate-900 mt-1">
                      {(evaluation.neural_baseline.accuracy * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500 font-medium">F1 Score (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-slate-900 mt-1">
                      {(evaluation.neural_baseline.f1_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500 font-medium">Precision (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-slate-900 mt-1">
                      {(evaluation.neural_baseline.precision_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <span className="text-slate-500 font-medium">Recall (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-slate-900 mt-1">
                      {(evaluation.neural_baseline.recall_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed italic">
                  Note: Conventional neural networks optimize unconstrained loss functions without deterministic safety guarantees or traceable reasoning.
                </p>
              </div>

              {/* Hybrid System Card */}
              <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-2xs space-y-4 ring-1 ring-blue-100">
                <div className="flex items-center justify-between pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2">
                    <GitMerge className="w-5 h-5 text-blue-600" />
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">Hybrid Symbolic-Neural System</h4>
                      <p className="text-[11px] text-blue-600 font-medium">Multi-Agent Decision Architecture</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded uppercase">
                    Proposed System
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                    <span className="text-slate-600 font-medium">Accuracy</span>
                    <h5 className="text-xl font-bold font-mono text-blue-700 mt-1">
                      {(evaluation.hybrid_system.accuracy * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                    <span className="text-slate-600 font-medium">F1 Score (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-blue-700 mt-1">
                      {(evaluation.hybrid_system.f1_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                    <span className="text-slate-600 font-medium">Precision (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-blue-700 mt-1">
                      {(evaluation.hybrid_system.precision_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                  <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100">
                    <span className="text-slate-600 font-medium">Recall (Weighted)</span>
                    <h5 className="text-xl font-bold font-mono text-blue-700 mt-1">
                      {(evaluation.hybrid_system.recall_weighted * 100).toFixed(2)}%
                    </h5>
                  </div>
                </div>

                <p className="text-[11px] text-blue-900 leading-relaxed font-medium bg-blue-50/70 p-2.5 rounded-lg border border-blue-100">
                  The hybrid system introduces deterministic safety constraints. When high-priority safety rules trigger in high-violence or unlit sectors, the system conservatively elevates risk to protect users.
                </p>
              </div>
            </div>

            {/* Hybrid-Specific Quality & Observability Metrics */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900">Hybrid-Specific Governance Metrics</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Rule Consistency Rate</span>
                  <h4 className="text-xl font-bold font-mono text-slate-900 mt-1">
                    {(evaluation.hybrid_specific_metrics.rule_consistency_rate * 100).toFixed(1)}%
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Decisions supported by symbolic rules</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Safety Conflict Rate</span>
                  <h4 className="text-xl font-bold font-mono text-amber-600 mt-1">
                    {(evaluation.hybrid_specific_metrics.validation_conflict_rate * 100).toFixed(1)}%
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {evaluation.hybrid_specific_metrics.total_conflicts_resolved} overrides enforced
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Decision Agreement</span>
                  <h4 className="text-xl font-bold font-mono text-slate-900 mt-1">
                    {(evaluation.hybrid_specific_metrics.decision_agreement_rate * 100).toFixed(1)}%
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">Direct baseline & hybrid concurrence</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Explanation Coverage</span>
                  <h4 className="text-xl font-bold font-mono text-emerald-600 mt-1">
                    {(evaluation.hybrid_specific_metrics.explanation_coverage * 100).toFixed(1)}%
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">100% grounded explanations generated</p>
                </div>
              </div>
            </div>

            {/* Performance Comparison Bar Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
              <h3 className="font-bold text-sm text-slate-900">Comparative Performance Visualizer (%)</h3>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(val: any) => [`${val}%`, '']}
                      contentStyle={{ backgroundColor: '#0F172A', color: '#FFF', borderRadius: '6px', fontSize: '11px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} name="Conventional Neural Baseline" />
                    <Bar dataKey="Hybrid" fill="#155EEF" radius={[4, 4, 0, 0]} name="Hybrid Symbolic-Neural System" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Side-by-Side Confusion Matrices */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ConfusionMatrix
                matrix={evaluation.neural_baseline.confusion_matrix}
                classes={evaluation.classes}
                title="Conventional Neural Baseline: Confusion Matrix (Held-out Test Split)"
              />
              <ConfusionMatrix
                matrix={evaluation.hybrid_system.confusion_matrix}
                classes={evaluation.classes}
                title="Hybrid System: Confusion Matrix with Safety Overrides"
              />
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}
