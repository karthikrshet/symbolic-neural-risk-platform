'use client';

import React from 'react';
import { RiskLevel } from '@/types';

interface ConfusionMatrixProps {
  matrix: number[][];
  classes: RiskLevel[];
  title?: string;
}

export function ConfusionMatrix({ matrix, classes, title }: ConfusionMatrixProps) {
  if (!matrix || matrix.length === 0) return null;

  // Find max value in matrix for relative color intensity
  const flatVals = matrix.flat();
  const maxVal = Math.max(...flatVals, 1);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-2xs">
      {title && <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-3">{title}</h4>}

      <div className="overflow-x-auto">
        <div className="inline-block min-w-full">
          <div className="text-center text-[11px] font-bold text-slate-500 mb-1">
            Predicted Risk Class →
          </div>

          <table className="border-collapse mx-auto text-xs">
            <thead>
              <tr>
                <th className="p-2 text-right text-slate-400 font-semibold text-[11px]">Actual ↓</th>
                {classes.map((cls) => (
                  <th key={cls} className="p-2 font-bold text-slate-700 min-w-[70px] text-center">
                    {cls}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map((row, rowIdx) => {
                const actualClass = classes[rowIdx];
                return (
                  <tr key={rowIdx}>
                    <td className="p-2 font-bold text-slate-700 text-right pr-3">{actualClass}</td>
                    {row.map((val, colIdx) => {
                      const isDiagonal = rowIdx === colIdx;
                      const intensity = val > 0 ? Math.min(Math.max(val / maxVal, 0.15), 0.95) : 0;
                      const bgColor = isDiagonal
                        ? `rgba(21, 94, 239, ${intensity})`
                        : val > 0
                        ? `rgba(240, 68, 56, ${intensity * 0.7})`
                        : '#F8FAFC';
                      const textColor = intensity > 0.4 ? '#FFFFFF' : '#0F172A';

                      return (
                        <td
                          key={colIdx}
                          style={{ backgroundColor: bgColor, color: textColor }}
                          className={`p-2.5 text-center font-mono font-bold border border-slate-200 rounded-xs transition-colors`}
                          title={`Actual: ${actualClass}, Predicted: ${classes[colIdx]} (${val} samples)`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex items-center justify-center gap-4 mt-3 text-[11px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-blue-600 rounded-xs"></span>
              <span>Correct Classifications (Diagonal)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-red-400 rounded-xs"></span>
              <span>Misclassifications (Off-diagonal)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
