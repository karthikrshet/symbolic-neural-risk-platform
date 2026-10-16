'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import { DecisionTrace, RiskLevel } from '@/types';
import { DecisionTimeline } from '@/components/DecisionTimeline';
import { FeatureImportanceChart } from '@/components/FeatureImportanceChart';
import {
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  MapPin,
  Cpu,
  BookOpen,
  GitMerge,
  Info,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export default function PredictionDetailsPage() {
  const params = useParams();
  const id = params?.id as string;

  const { data: trace, isLoading, isError } = useQuery<DecisionTrace>({
    queryKey: ['prediction-trace', id],
    queryFn: () => apiClient<DecisionTrace>(`/predictions/${id}`),
    enabled: !!id,
  });

  const getRiskBadge = (level?: RiskLevel) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="bg-purple-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">CRITICAL RISK</span>;
      case 'HIGH':
        return <span className="bg-red-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">HIGH RISK</span>;
      case 'MEDIUM':
        return <span className="bg-amber-500 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">MEDIUM RISK</span>;
      case 'LOW':
        return <span className="bg-emerald-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">LOW RISK</span>;
      default:
        return <span className="bg-slate-600 text-white font-bold text-xs px-3 py-1 rounded-full uppercase tracking-wider">{level || 'UNKNOWN'}</span>;
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout title="Decision Reasoning Trace">
        <div className="h-96 flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-semibold text-slate-600">Reconstructing Multi-Agent Reasoning Trace...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (isError || !trace) {
    return (
      <DashboardLayout title="Decision Trace Not Found">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center max-w-lg mx-auto space-y-4">
          <AlertTriangle className="w-10 h-10 text-red-600 mx-auto" />
          <h3 className="font-bold text-base text-red-900">Decision Record Unavailable</h3>
          <p className="text-xs text-red-700">The requested decision trace ID could not be loaded from the database.</p>
          <Link
            href="/predictions"
            className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs py-2 px-4 rounded-lg shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to History</span>
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Interpretable Decision Reasoning Trace"
      subtitle={`Run ID: ${trace.run_id} | Assessed: ${new Date(trace.timestamp).toLocaleString()}`}
    >
      <div className="space-y-6">
        {/* Navigation Back */}
        <div className="flex items-center justify-between">
          <Link
            href="/predictions"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Decision History</span>
          </Link>

          <Link
            href="/assessment"
            className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
          >
            <span>Run Another Assessment</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* HERO DECISION CARD */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm relative overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Final Decision</span>
                {getRiskBadge(trace.final_decision)}
                <span className="text-xs font-bold text-slate-500 font-mono">
                  {(trace.final_confidence * 100).toFixed(1)}% Confidence
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {trace.assessment_metadata?.location_name || 'Chicago Urban Sector'}
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  GPS: {trace.assessment_metadata?.latitude?.toFixed(4)}, {trace.assessment_metadata?.longitude?.toFixed(4)}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Time: {trace.assessment_metadata?.time_of_day || 'Nominal'}
                </span>
              </div>
            </div>

            {/* Reconciliation State Badge */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-right space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Validation Protocol</span>
              <div className="flex items-center justify-end gap-1.5 font-bold text-xs">
                {trace.validation.validation_status === 'AGREEMENT' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Consensus Agreement</span>
                  </>
                ) : trace.validation.validation_status === 'CONFLICT_DETECTED' ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span className="text-amber-700">Safety Rule Override</span>
                  </>
                ) : (
                  <>
                    <Info className="w-4 h-4 text-blue-600" />
                    <span className="text-blue-700">{trace.validation.validation_status}</span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-mono">{trace.fusion_strategy}</p>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="pt-4 space-y-2">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-600">Why was this decision selected?</h4>
            <p className="text-sm text-slate-800 leading-relaxed font-medium bg-slate-50/70 border border-slate-200/80 rounded-lg p-3.5">
              {trace.explanation.summary_text}
            </p>
          </div>
        </div>

        {/* PARADIGM COMPARISON: NEURAL VS SYMBOLIC EVIDENCE */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Neural Evidence Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">Neural Model Evidence</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                MLP 64x32
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                <span className="font-semibold text-slate-700">Statistical Prediction:</span>
                <span className="font-bold text-slate-900">{trace.neural_prediction.predicted_class}</span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                <span className="font-semibold text-slate-700">Certainty / Softmax Probability:</span>
                <span className="font-bold text-indigo-700 font-mono">{(trace.neural_prediction.confidence * 100).toFixed(1)}%</span>
              </div>

              <p className="text-slate-600 leading-relaxed">{trace.explanation.neural_evidence}</p>
            </div>
          </div>

          {/* Symbolic Evidence Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-600" />
                <h3 className="font-bold text-sm text-slate-900">Symbolic Rule Evidence</h3>
              </div>
              <span className="text-xs font-mono font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded">
                Deterministic AST
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                <span className="font-semibold text-slate-700">Symbolic Constraint Risk:</span>
                <span className="font-bold text-slate-900">{trace.symbolic_reasoning.symbolic_decision}</span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded border border-slate-100">
                <span className="font-semibold text-slate-700">Safety Rules Fired:</span>
                <span className="font-bold text-amber-700 font-mono">{trace.symbolic_reasoning.triggered_rules?.length || 0} active rules</span>
              </div>

              <div className="bg-slate-50 p-2.5 rounded border border-slate-100 text-slate-700 whitespace-pre-line leading-relaxed font-mono text-[11px]">
                {trace.explanation.symbolic_evidence}
              </div>
            </div>
          </div>
        </div>

        {/* LOCAL FEATURE ATTRIBUTION CHART */}
        <FeatureImportanceChart
          features={trace.neural_prediction.feature_contributions || []}
          title="Local Feature Attribution Scores (Model Sensitivity)"
        />

        {/* DECISION REASONING PIPELINE TIMELINE */}
        <DecisionTimeline trace={trace} />

        {/* ACTIONABLE RECOMMENDATIONS CARD */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900">Recommended Safety Protocols & Actions</h3>
          </div>

          <ul className="space-y-2 text-xs text-slate-700">
            {trace.explanation.actionable_recommendations?.map((rec, i) => (
              <li key={i} className="flex items-start gap-2 bg-emerald-50/50 border border-emerald-100 rounded-lg p-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
