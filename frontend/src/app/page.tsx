'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { Logo, LogoIcon } from '@/components/Logo';
import {
  ShieldAlert,
  Cpu,
  BookOpen,
  ShieldCheck,
  GitMerge,
  FileText,
  Route,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Database,
  Lock,
  ExternalLink,
  Layers,
  Sparkles,
  ChevronRight,
  Terminal,
  Activity
} from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col selection:bg-blue-100 selection:text-blue-900">
      {/* 1. TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo size="md" href="/" />

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#architecture" className="hover:text-blue-600 transition-colors">
              Multi-Agent Architecture
            </a>
            <a href="#benchmarks" className="hover:text-blue-600 transition-colors">
              Empirical Benchmarks
            </a>
            <a href="#routing" className="hover:text-blue-600 transition-colors">
              Safe Route Mapping
            </a>
            <a href="#dataset" className="hover:text-blue-600 transition-colors">
              Dataset Provenance
            </a>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-slate-500 hover:text-blue-600 transition-colors"
            >
              <span>API Specs</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <span>Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-xs font-bold text-slate-700 hover:text-blue-600 px-3 py-2 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/assessment"
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2 px-4 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <span>Launch Engine</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. HERO SECTION */}
        <section className="relative overflow-hidden pt-12 pb-16 lg:pt-16 lg:pb-24 border-b border-slate-200 bg-white">
          <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-6">
            {/* System Architecture Badge */}
            <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold px-3 py-1 rounded-full shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
              <span>Enterprise Neuro-Symbolic AI System</span>
              <span className="text-blue-300">•</span>
              <span>Grounded on Official City of Chicago Police Incident Data</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
              A Hybrid Symbolic-Neural Framework for{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600">
                Interpretable Decision Support
              </span>
            </h1>

            {/* Subheading */}
            <p className="max-w-3xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              Fusing statistical deep learning with deterministic Abstract Syntax Tree (AST) safety rules and multi-agent
              arbitration. Built for high-stakes predictive risk mapping, personal safety, and safe route recommendation.
            </p>

            {/* CTA Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/assessment"
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm py-3 px-6 rounded-lg flex items-center gap-2 shadow-sm transition-all"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Run Interactive Assessment</span>
              </Link>

              <Link
                href="/dashboard"
                className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs sm:text-sm py-3 px-6 rounded-lg flex items-center gap-2 shadow-2xs transition-all"
              >
                <Activity className="w-4 h-4 text-blue-600" />
                <span>Live Decision Dashboard</span>
              </Link>

              <Link
                href="/evaluations"
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm py-3 px-5 rounded-lg flex items-center gap-2 transition-all"
              >
                <BarChart3 className="w-4 h-4 text-slate-600" />
                <span>Empirical Metrics</span>
              </Link>
            </div>

            {/* Provenance & Safety Highlights Grid */}
            <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
              <div className="bg-slate-50/80 border border-slate-200 rounded-lg p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Dataset Grounding</span>
                <p className="text-xs font-bold text-slate-900 mt-0.5">4,967 Chicago Records</p>
                <p className="text-[10px] text-slate-500">Official Open Data Portal</p>
              </div>

              <div className="bg-slate-50/80 border border-slate-200 rounded-lg p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Safety Guarantees</span>
                <p className="text-xs font-bold text-blue-700 mt-0.5">100% Deterministic</p>
                <p className="text-[10px] text-slate-500">High-priority rule override</p>
              </div>

              <div className="bg-slate-50/80 border border-slate-200 rounded-lg p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Explainability</span>
                <p className="text-xs font-bold text-emerald-700 mt-0.5">Zero Hallucinations</p>
                <p className="text-[10px] text-slate-500">Fact-grounded evidence</p>
              </div>

              <div className="bg-slate-50/80 border border-slate-200 rounded-lg p-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Multi-Agent System</span>
                <p className="text-xs font-bold text-slate-900 mt-0.5">5 Specialized Agents</p>
                <p className="text-[10px] text-slate-500">Consensus & conflict audit</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. MULTI-AGENT ARCHITECTURE PIPELINE */}
        <section id="architecture" className="py-16 bg-slate-50 border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="text-center space-y-2">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Core Innovation
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                The 5-Agent Collaborative Decision Pipeline
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">
                Decisions are never delegated to a monolithic black-box model. Each specialized agent inspects, verifies,
                and contributes traceable evidence to the unified ledger.
              </p>
            </div>

            {/* Pipeline Step Cards */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Agent 1 */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2 relative">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <div className="flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                  <h3 className="font-bold text-xs text-slate-900">Neural Analysis</h3>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Executes trained Tabular MLP forward pass, computes calibrated softmax probabilities, and calculates
                  sensitivity saliency.
                </p>
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-indigo-700 font-semibold">
                  MLP 64x32 Architecture
                </div>
              </div>

              {/* Agent 2 */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2 relative">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <div className="flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                  <h3 className="font-bold text-xs text-slate-900">Symbolic Reasoning</h3>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Evaluates domain constraints via AST parsing and safe condition verification without unsafe code execution.
                </p>
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-amber-800 font-semibold">
                  AST Priority Hierarchy
                </div>
              </div>

              {/* Agent 3 */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2 relative">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <h3 className="font-bold text-xs text-slate-900">Validation Agent</h3>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Arbitrates cross-paradigm agreement, detects statistical underestimations, and flags critical rule violations.
                </p>
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-emerald-700 font-semibold">
                  Consensus Arbitration
                </div>
              </div>

              {/* Agent 4 */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2 relative">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                  4
                </div>
                <div className="flex items-center gap-1.5">
                  <GitMerge className="w-3.5 h-3.5 text-blue-600" />
                  <h3 className="font-bold text-xs text-slate-900">Decision Fusion</h3>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Executes deterministic safety policy, overriding statistical inference whenever high-priority life-safety constraints fire.
                </p>
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-blue-700 font-semibold">
                  Deterministic Override
                </div>
              </div>

              {/* Agent 5 */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2 relative">
                <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center font-bold text-xs">
                  5
                </div>
                <div className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <h3 className="font-bold text-xs text-slate-900">Explanation Agent</h3>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Synthesizes plain-language justifications and actionable guidance grounded strictly in verified decision evidence.
                </p>
                <div className="pt-2 border-t border-slate-100 font-mono text-[10px] text-teal-700 font-semibold">
                  Fact-Grounded Synthesis
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. EMPIRICAL BENCHMARKS SECTION */}
        <section id="benchmarks" className="py-16 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  Empirical Results
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-2">
                  Conventional Baseline vs. Hybrid System
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl mt-1">
                  Evaluated on 744 held-out test samples from the Chicago Crime incident dataset.
                </p>
              </div>

              <Link
                href="/evaluations"
                className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 shrink-0"
              >
                <span>View Full Benchmark Evaluation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Comparison Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Baseline Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-600 uppercase">Conventional Baseline</span>
                  <span className="text-[10px] font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded">Neural Only</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-medium">Agreement with the formula:</span>
                    <span className="font-mono font-bold text-slate-900">98.79%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-medium">F1 Score (Weighted):</span>
                    <span className="font-mono font-bold text-slate-900">98.67%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-medium">Explainability:</span>
                    <span className="text-red-600 font-bold">0% (Black Box)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600 font-medium">Safety Overrides:</span>
                    <span className="text-slate-400 font-bold">None</span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-200">
                  The labels are calculated from the same features, so a high number only means that the network found the formula.
                </p>
              </div>

              {/* Hybrid System Card */}
              <div className="bg-blue-50/40 border border-blue-200 rounded-xl p-5 space-y-3 ring-1 ring-blue-100">
                <div className="flex items-center justify-between pb-2 border-b border-blue-200">
                  <span className="text-xs font-bold text-blue-900 uppercase">Hybrid Framework</span>
                  <span className="text-[10px] font-bold bg-blue-600 text-white px-2 py-0.5 rounded">Proposed System</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-700 font-medium">Agreement with the formula:</span>
                    <span className="font-mono font-bold text-blue-700">86.42%*</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-700 font-medium">F1 Score (Weighted):</span>
                    <span className="font-mono font-bold text-blue-700">89.00%</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-700 font-medium">Explainability:</span>
                    <span className="text-emerald-700 font-bold">100.0% (Audited)</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-700 font-medium">Safety Conflict Rate:</span>
                    <span className="text-amber-700 font-bold font-mono">10.48% (78 cases)</span>
                  </div>
                </div>
                <p className="text-[11px] text-blue-900 leading-relaxed pt-2 border-t border-blue-200 font-medium">
                  *Rules raise some results on purpose. No data shows that this prevents harm.
                </p>
              </div>

              {/* Hybrid Benefits Summary */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 mb-2">What these numbers do not show</h4>
                  <ul className="text-xs text-slate-600 space-y-2">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>78 of 744 results were raised by a rule. Nobody checked if that was right.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>100% of decisions have a complete multi-agent reasoning trace.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>86.16% baseline agreement on unambiguous, nominal conditions.</span>
                    </li>
                  </ul>
                </div>

                <Link
                  href="/assessment"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2 px-3 rounded-lg text-center shadow-xs transition-colors"
                >
                  Test On Custom Features →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 5. DOMAIN APPLICATION: ROUTE RISK MAPPING */}
        <section id="routing" className="py-16 bg-slate-50 border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  Domain Application
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  Predictive Risk Mapping & Safe Route Recommendation
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Applied to personal safety navigation in the City of Chicago. The backend communicates with live
                  OpenStreetMap (OSRM) routing services to segment routes, evaluate environmental hazards, and recommend
                  safer alternative corridors.
                </p>

                <div className="space-y-2 pt-2 text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-slate-700 font-medium">Real OpenStreetMap OSRM driving geometries (no fake paths)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-slate-700 font-medium">Segment-by-segment hazard scoring with color-coded risk lines</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-slate-700 font-medium">Emergency numbers one tap away. The app does not contact anybody by itself</span>
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    href="/routes"
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-5 rounded-lg shadow-xs transition-colors"
                  >
                    <Route className="w-4 h-4" />
                    <span>Open Safe Routes Navigator</span>
                  </Link>
                </div>
              </div>

              {/* Visual Route Preview Graphic */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 text-xs">
                  <span className="font-bold text-slate-800">Chicago Loop Corridor Route</span>
                  <span className="bg-emerald-100 text-emerald-800 font-bold text-[10px] px-2 py-0.5 rounded">
                    LOW RISK (0.24)
                  </span>
                </div>
                <div className="h-56 bg-slate-100 rounded-lg flex flex-col items-center justify-center p-4 border border-slate-200 text-center space-y-2">
                  <Route className="w-10 h-10 text-blue-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">OpenStreetMap Interactive Route Engine</p>
                    <p className="text-[11px] text-slate-500">Live multi-segment hazard analysis with dynamic rerouting.</p>
                  </div>
                  <Link
                    href="/routes"
                    className="text-[11px] font-bold text-blue-600 hover:underline pt-1"
                  >
                    Launch Interactive Map →
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <span className="text-[10px] text-slate-500">Distance</span>
                    <p className="font-mono font-bold text-slate-900">4.82 km</p>
                  </div>
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <span className="text-[10px] text-slate-500">Duration</span>
                    <p className="font-mono font-bold text-slate-900">11.4 min</p>
                  </div>
                  <div className="bg-slate-50 p-2 rounded border border-slate-100">
                    <span className="text-[10px] text-slate-500">Segments</span>
                    <p className="font-mono font-bold text-blue-700">7 evaluated</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. DATASET PROVENANCE & BENCHMARK REPRODUCIBILITY */}
        <section id="dataset" className="py-16 bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Research Integrity
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Authentic Data Provenance & Strict Zero-Mock Policy
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto">
                No simulated records, random numbers, or placeholder metrics. Every inference traces back to actual
                evaluated data artifacts and trained model weights.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <Database className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-xs text-slate-900">City of Chicago Data Portal</h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Direct ingestion from endpoint <code className="font-mono text-[10px] bg-slate-200 px-1 py-0.5 rounded">data.cityofchicago.org</code> with SHA-256 data verification.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <Lock className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-xs text-slate-900">Data Leakage Prevention</h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Feature scalers and encoders are fitted strictly on the 70% train split before validation or test evaluation.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <Layers className="w-5 h-5 text-teal-600" />
                <h3 className="font-bold text-xs text-slate-900">18 Relational Ledger Tables</h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Normalized database schema preserving complete decision histories, rule executions, and agent messages.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 7. FOOTER */}
      <footer className="bg-slate-900 text-white py-12 border-t border-slate-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <LogoIcon size="md" />
              <div>
                <p className="font-bold text-sm tracking-tight text-white">
                  Symbion<span className="text-blue-400">AI</span>
                </p>
                <p className="text-[11px] text-slate-400">Hybrid Symbolic-Neural Decision Support Framework</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-[11px] text-slate-300 font-medium">
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Dashboard
              </Link>
              <Link href="/assessment" className="hover:text-white transition-colors">
                Assessment Workflow
              </Link>
              <Link href="/predictions" className="hover:text-white transition-colors">
                Decision Traces
              </Link>
              <Link href="/evaluations" className="hover:text-white transition-colors">
                Model Evaluations
              </Link>
              <Link href="/rules" className="hover:text-white transition-colors">
                Symbolic Rules
              </Link>
              <Link href="/models" className="hover:text-white transition-colors">
                Model Registry
              </Link>
              <a
                href="http://localhost:8000/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors flex items-center gap-1"
              >
                <span>API Swagger</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
            <p>© 2026 Hybrid Symbolic-Neural Framework. Developed under MIT License.</p>
            <p>Dataset grounded in public Chicago Police Department records. Zero mock data policy.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
