'use client';

import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { FeatureContribution } from '@/types';

interface FeatureImportanceChartProps {
  features: FeatureContribution[];
  title?: string;
}

export function FeatureImportanceChart({ features, title = 'Local Feature Attribution (Model Evidence)' }: FeatureImportanceChartProps) {
  if (!features || features.length === 0) return null;

  // Format data for Recharts
  const data = features.slice(0, 8).map((f) => ({
    name: f.feature_name.replace(/_/g, ' '),
    score: parseFloat(f.importance_score.toFixed(4)),
    value: f.feature_value,
    direction: f.direction,
  }));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">{title}</h4>
        <div className="flex items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-blue-600 rounded-xs"></span>
            <span className="text-slate-600">Risk Increasing</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-slate-400 rounded-xs"></span>
            <span className="text-slate-600">Risk Decreasing / Neutral</span>
          </div>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 120, bottom: 5 }}>
            <XAxis type="number" domain={[0, 'auto']} tick={{ fontSize: 11, fill: '#64748B' }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#334155' }} width={110} />
            <Tooltip
              formatter={(val: any, name: any, item: any) => [
                `Impact: +${val} (Feature Value: ${item.payload.value})`,
                'Attribution Score',
              ]}
              contentStyle={{ backgroundColor: '#0F172A', color: '#FFF', borderRadius: '6px', fontSize: '11px' }}
            />
            <Bar dataKey="score" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.direction === 'RISK_INCREASING' ? '#155EEF' : '#94A3B8'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
