'use client';

import React, { useState } from 'react';
import { DecisionTrace, RiskLevel } from '@/types';
import {
  CheckCircle2,
  AlertTriangle,
  Cpu,
  BookOpen,
  ShieldCheck,
  GitMerge,
  FileText,
  ChevronDown,
  ChevronUp,
  Info,
  Clock,
  Layers
} from 'lucide-react';

interface DecisionTimelineProps {
  trace: DecisionTrace;
}

export function DecisionTimeline({ trace }: DecisionTimelineProps) {
  const [expandedStep, setExpandedStep] = useState<number | null>(null);

  const toggleStep = (step: number) => {
    setExpandedStep(expandedStep === step ? null : step);
  };

  const getRiskBadge = (level: RiskLevel) => {
    switch (level) {
      case 'CRITICAL':
        return <span className="bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold px-2.5 py-0.5 rounded-full">CRITICAL RISK</span>;
      case 'HIGH':
        return <span className="bg-red-100 text-red-800 border border-red-200 text-xs font-bold px-2.5 py-0.5 rounded-full">HIGH RISK</span>;
      case 'MEDIUM':
        return <span className="bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold px-2.5 py-0.5 rounded-full">MEDIUM RISK</span>;
      case 'LOW':
        return <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full">LOW RISK</span>;
      default:
        return <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2.5 py-0.5 rounded-full">{level}</span>;
    }
  };

  const steps = [
    {
      order: 1,
      name: 'Input Feature Vector & Domain Sanity Check',
      agent: 'System Ingestion',
      icon: Layers,
      color: 'blue',
      summary: `${Object.keys(trace.input_features || {}).length} domain variables validated against empirical bounds.`,
      renderDetails: () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs mt-3">
          {Object.entries(trace.input_features || {}).map(([key, val]) => (
            <div key={key} className="bg-slate-50 border border-slate-200 rounded p-2 flex justify-between items-center">
              <span className="text-slate-600 font-medium">{key.replace(/_/g, ' ')}:</span>
              <span className="font-mono font-bold text-slate-900">{typeof val === 'number' ? val.toFixed(2) : String(val)}</span>
            </div>
          ))}
        </div>
      )
    },
    {
      order: 2,
      name: 'Neural Analysis Agent (Tabular MLP)',
      agent: 'NeuralAnalysisAgent',
      icon: Cpu,
      color: 'indigo',
      summary: `Predicted ${trace.neural_prediction.predicted_class} with ${(trace.neural_prediction.confidence * 100).toFixed(1)}% confidence.`,
      renderDetails: () => (
        <div className="space-y-3 mt-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">Neural Class:</span>
            {getRiskBadge(trace.neural_prediction.predicted_class)}
            <span className="text-slate-500 font-medium">Certainty: {(trace.neural_prediction.confidence * 100).toFixed(1)}%</span>
          </div>

          <div>
            <p className="font-semibold text-slate-700 mb-1.5">Top Contributing Features (Local Attribution):</p>
            <div className="space-y-1">
              {trace.neural_prediction.feature_contributions?.slice(0, 4).map((f) => (
                <div key={f.feature_name} className="flex justify-between items-center bg-indigo-50/50 border border-indigo-100 rounded px-2.5 py-1.5">
                  <span className="font-medium text-slate-800">{f.feature_name.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Val: {f.feature_value}</span>
                    <span className="font-mono font-bold text-indigo-700">+{f.importance_score.toFixed(3)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )
    },
    {
      order: 3,
      name: 'Symbolic Reasoning Agent (Deterministic Rules)',
      agent: 'SymbolicReasoningAgent',
      icon: BookOpen,
      color: 'amber',
      summary: `${trace.symbolic_reasoning.triggered_rules?.length || 0} safety rules triggered out of ${trace.symbolic_reasoning.total_rules_evaluated || 7} active knowledge constraints.`,
      renderDetails: () => (
        <div className="space-y-3 mt-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">Symbolic Outcome:</span>
            {getRiskBadge(trace.symbolic_reasoning.symbolic_decision)}
            <span className="text-slate-500 font-medium">Max Priority: {trace.symbolic_reasoning.max_priority}</span>
          </div>

          <div>
            <p className="font-semibold text-slate-700 mb-1.5">Triggered Safety Rules:</p>
            {trace.symbolic_reasoning.triggered_rules?.length > 0 ? (
              <div className="space-y-2">
                {trace.symbolic_reasoning.triggered_rules.map((rule) => (
                  <div key={rule.rule_code} className="bg-amber-50/60 border border-amber-200 rounded p-2.5">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-amber-900">{rule.rule_name}</span>
                      <span className="bg-amber-200 text-amber-900 font-mono text-[10px] px-1.5 py-0.5 rounded font-bold">
                        Priority {rule.priority}
                      </span>
                    </div>
                    <p className="text-slate-600 mb-1">{rule.description}</p>
                    {rule.condition_details && rule.condition_details.length > 0 && (
                      <div className="bg-white/80 border border-amber-100 rounded p-1.5 space-y-0.5 font-mono text-[11px] text-slate-700">
                        {rule.condition_details.map((c, i) => (
                          <div key={i} className="flex justify-between">
                            <span>{c.field} {c.operator} {c.threshold}</span>
                            <span className="text-amber-800 font-bold">Actual: {c.actual_value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 italic">No adverse safety rules triggered.</p>
            )}
          </div>
        </div>
      )
    },
    {
      order: 4,
      name: 'Validation Agent (Conflict & Consistency Check)',
      agent: 'ValidationAgent',
      icon: ShieldCheck,
      color: 'emerald',
      summary: `Validation Status: ${trace.validation.validation_status}. ${
        trace.validation.requires_override ? 'Safety Rule Override Required!' : 'No fatal conflicts detected.'
      }`,
      renderDetails: () => (
        <div className="space-y-2 mt-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">Agreement Check:</span>
            {trace.validation.is_agreement ? (
              <span className="text-emerald-700 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Direct Agreement between Neural and Symbolic models
              </span>
            ) : (
              <span className="text-amber-700 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Discrepancy detected between models
              </span>
            )}
          </div>

          {trace.validation.conflicts?.length > 0 && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-2.5 rounded space-y-1">
              <span className="font-bold">Active Conflicts:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {trace.validation.conflicts.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {trace.validation.warnings?.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 p-2.5 rounded space-y-1">
              <span className="font-bold">Cautionary Warnings:</span>
              <ul className="list-disc pl-4 space-y-0.5">
                {trace.validation.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )
    },
    {
      order: 5,
      name: 'Decision Fusion Agent (Policy Execution)',
      agent: 'DecisionFusionAgent',
      icon: GitMerge,
      color: 'blue',
      summary: `Fused into final decision ${trace.final_decision} via '${trace.fusion_strategy}'.`,
      renderDetails: () => (
        <div className="space-y-2 mt-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-700">Final Fused Decision:</span>
            {getRiskBadge(trace.final_decision)}
            <span className="font-medium text-slate-500">Calibrated Confidence: {(trace.final_confidence * 100).toFixed(1)}%</span>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded p-2.5 text-blue-900 leading-relaxed font-medium">
            {trace.fusion_rationale}
          </div>
        </div>
      )
    },
    {
      order: 6,
      name: 'Explanation Agent (Grounded Synthesis)',
      agent: 'ExplanationAgent',
      icon: FileText,
      color: 'teal',
      summary: 'Synthesized plain-language explanation strictly grounded in verified evidence.',
      renderDetails: () => (
        <div className="space-y-3 mt-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded p-3 text-slate-800 leading-relaxed font-medium">
            {trace.explanation.summary_text}
          </div>

          <div>
            <p className="font-semibold text-slate-700 mb-1">Actionable Recommendations:</p>
            <ul className="list-disc pl-4 space-y-1 text-slate-600">
              {trace.explanation.actionable_recommendations?.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        </div>
      )
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-900 text-sm">Step-by-Step Decision Pipeline Trace</h3>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Clock className="w-3.5 h-3.5" />
          <span>Total Pipeline Execution: {trace.total_duration_ms} ms</span>
        </div>
      </div>

      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
        {steps.map((step) => {
          const Icon = step.icon;
          const isExpanded = expandedStep === step.order;

          return (
            <div key={step.order} className="relative">
              {/* Bullet Node */}
              <div
                className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold text-white shadow-xs ${
                  step.order === 5
                    ? 'bg-blue-600 ring-2 ring-blue-100'
                    : 'bg-slate-700'
                }`}
              >
                {step.order}
              </div>

              {/* Step Card */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs hover:border-slate-300 transition-colors">
                <div
                  className="flex items-start justify-between cursor-pointer select-none"
                  onClick={() => toggleStep(step.order)}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-blue-600" />
                      <h4 className="font-bold text-sm text-slate-900">{step.name}</h4>
                      <span className="text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded">
                        {step.agent}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 pl-6 leading-relaxed">{step.summary}</p>
                  </div>

                  <button className="text-slate-400 hover:text-slate-600 p-1">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {/* Expanded Details */}
                {isExpanded && <div className="pt-2 pl-6">{step.renderDetails()}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
