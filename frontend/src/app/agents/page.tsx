'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  Bot,
  Cpu,
  BookOpen,
  ShieldCheck,
  GitMerge,
  FileText,
  Activity,
  Layers,
  ArrowRight
} from 'lucide-react';

export default function AgentsPage() {
  const { data: agentsData, isLoading } = useQuery<any>({
    queryKey: ['agents-monitoring'],
    queryFn: () => apiClient<any>('/dashboard/agents'),
  });

  const agentDefinitions = [
    {
      name: 'Agent 1 — Neural Analysis Agent',
      code: 'NeuralAnalysisAgent',
      role: 'Tabular MLP continuous probability estimation and local perturbation sensitivity calculation.',
      icon: Cpu,
      color: 'indigo',
      paradigm: 'Connectionist (Neural Network)',
      inputs: '10 normalized continuous/discrete domain features',
      outputs: 'Predicted risk class, softmax confidence, local feature attributions'
    },
    {
      name: 'Agent 2 — Symbolic Reasoning Agent',
      code: 'SymbolicReasoningAgent',
      role: 'Deductive constraint checking using deterministic Abstract Syntax Tree (AST) evaluation.',
      icon: BookOpen,
      color: 'amber',
      paradigm: 'Symbolic (Rule-Based Expert System)',
      inputs: 'Domain feature values & active knowledge base rules',
      outputs: 'Triggered safety rules, symbolic risk outcome, condition verification evidence'
    },
    {
      name: 'Agent 3 — Validation Agent',
      code: 'ValidationAgent',
      role: 'Cross-paradigm consistency checking and safety constraint violation detection.',
      icon: ShieldCheck,
      color: 'emerald',
      paradigm: 'Meta-Validation & Anomaly Detection',
      inputs: 'Neural prediction vector + Symbolic rule evaluation outputs',
      outputs: 'Validation status (Agreement / Conflict / Warning), override flags'
    },
    {
      name: 'Agent 4 — Decision Fusion Agent',
      code: 'DecisionFusionAgent',
      role: 'Deterministic, transparent, and reproducible decision fusion policy execution.',
      icon: GitMerge,
      color: 'blue',
      paradigm: 'Deterministic Decision Fusion',
      inputs: 'Validated multi-paradigm outputs & rule priority hierarchy',
      outputs: 'Final fused decision, calibrated confidence, explicit logical rationale'
    },
    {
      name: 'Agent 5 — Explanation Agent',
      code: 'ExplanationAgent',
      role: 'Fact-grounded natural language synthesis reconciling model and rule evidence.',
      icon: FileText,
      color: 'teal',
      paradigm: 'Grounded Narrative Generation',
      inputs: 'Complete multi-agent evidence trace (No unverified facts permitted)',
      outputs: 'Executive summary, neural evidence, symbolic evidence, actionable safety protocols'
    },
  ];

  return (
    <DashboardLayout
      title="Multi-Agent System Architecture & Monitoring"
      subtitle="Collaborative Agent Topology Executing the Interpretable Hybrid Decision Pipeline"
    >
      <div className="space-y-6">
        {/* System Topology Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900">Multi-Agent Pipeline Architecture</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Rather than relying on an opaque single model or an unconstrained LLM, the framework orchestrates 5
            specialized agents operating under strict mathematical, symbolic, and validation responsibilities.
          </p>
        </div>

        {/* Agents Grid */}
        <div className="grid grid-cols-1 gap-4">
          {agentDefinitions.map((agent, idx) => {
            const Icon = agent.icon;
            // Lookup runtime stats if available
            const runtimeStat = agentsData?.agents?.find?.((a: any) => a.agent_name === agent.code);

            return (
              <div
                key={agent.code}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{agent.name}</h4>
                      <p className="text-xs font-mono text-slate-400 font-semibold">{agent.code}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <span className="bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded">
                      {agent.paradigm}
                    </span>
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-2.5 py-1 rounded flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>{runtimeStat?.status || 'ONLINE'}</span>
                    </span>
                  </div>
                </div>

                <div className="pt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Functional Role:</span>
                    <p className="text-slate-700 mt-1 leading-relaxed">{agent.role}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Inputs:</span>
                    <p className="text-slate-700 mt-1 font-mono text-[11px]">{agent.inputs}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Outputs:</span>
                    <p className="text-slate-700 mt-1 font-mono text-[11px]">{agent.outputs}</p>
                  </div>
                </div>

                {runtimeStat && runtimeStat.total_runs > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-6 text-[11px] text-slate-500 font-mono">
                    <span>Total Runs: {runtimeStat.total_runs}</span>
                    <span>Avg Latency: {runtimeStat.avg_duration_ms} ms</span>
                    <span>Success Rate: {runtimeStat.success_rate}%</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
}
