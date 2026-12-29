'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { AlertCircle, Shield, CheckCircle2 } from 'lucide-react';

interface NavbarProps {
  title?: string;
  subtitle?: string;
  onTriggerEmergency?: () => void;
}

export function Navbar({ title = 'System Overview', subtitle, onTriggerEmergency }: NavbarProps) {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-20">
      <div>
        <h2 className="text-base font-bold text-slate-900 tracking-tight">{title}</h2>
        {subtitle && <p className="text-xs text-slate-500 font-medium">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-4">
        {/* Real-time System Status Indicator */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 py-1.5 px-3 rounded-full text-xs font-medium text-slate-600">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Decision Pipeline: Online</span>
        </div>

        {/* Emergency Beacon Header Button */}
        <button
          onClick={onTriggerEmergency}
          className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-1.5 px-3 rounded-md flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <AlertCircle className="w-3.5 h-3.5" />
          <span>Emergency numbers</span>
        </button>

        {/* User Identity Chip */}
        <div className="hidden sm:flex items-center gap-2 border-l border-slate-200 pl-4 text-xs">
          <Shield className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-700">{user?.full_name || 'Guest User'}</span>
          <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-1.5 py-0.5 rounded">
            {user?.role || 'ANONYMOUS'}
          </span>
        </div>
      </div>
    </header>
  );
}
