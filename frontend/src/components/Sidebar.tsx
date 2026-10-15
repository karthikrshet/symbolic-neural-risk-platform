'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  ShieldAlert,
  History,
  Route,
  BarChart3,
  BookOpen,
  Bot,
  Cpu,
  Database,
  ShieldCheck,
  Settings,
  LogOut,
  AlertTriangle,
  UserCheck
} from 'lucide-react';

import { Logo } from '@/components/Logo';

interface SidebarProps {
  onTriggerEmergency?: () => void;
}

export function Sidebar({ onTriggerEmergency }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const mainLinks = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/assessment', label: 'New Risk Assessment', icon: ShieldAlert },
    { href: '/predictions', label: 'Decision History', icon: History },
    { href: '/routes', label: 'Safe Routes', icon: Route },
    { href: '/evaluations', label: 'Model Evaluations', icon: BarChart3 },
  ];

  const adminLinks = [
    { href: '/rules', label: 'Symbolic Rules', icon: BookOpen },
    { href: '/agents', label: 'Multi-Agent System', icon: Bot },
    { href: '/models', label: 'Neural Models', icon: Cpu },
    { href: '/datasets', label: 'Datasets & Quality', icon: Database },
    { href: '/admin', label: 'Audit Logs & Admin', icon: ShieldCheck },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen fixed left-0 top-0 z-30 select-none">
      {/* Brand Header with Logo */}
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <Logo size="md" href="/" />
      </div>

      {/* Navigation Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Core Capabilities */}
        <div>
          <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Decision Workflows
          </p>
          <nav className="space-y-1">
            {mainLinks.map((item) => {
              const Icon = item.icon;
              const isActive = mounted && (pathname === item.href || (item.href !== '/dashboard' && pathname?.startsWith(item.href)));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-100'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* System & Architecture */}
        <div>
          <p className="px-3 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            System & Knowledge Base
          </p>
          <nav className="space-y-1">
            {adminLinks.map((item) => {
              const Icon = item.icon;
              const isActive = mounted && (pathname === item.href || pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-100'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Emergency Beacon Action */}
        <div className="pt-2 px-1">
          <button
            onClick={onTriggerEmergency}
            className="w-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs py-3 px-3 rounded-lg flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <span>Emergency SOS Beacon</span>
          </button>
        </div>
      </div>

      {/* Footer Profile & Logout */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between px-2 py-2 mb-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-bold shrink-0">
              {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
            </div>
            <div className="truncate">
              <p className="text-sm font-bold text-slate-900 truncate">{user?.full_name || 'Active Session'}</p>
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                <p className="text-xs text-slate-500 uppercase font-semibold">{user?.role || 'Guest'}</p>
              </div>
            </div>
          </div>
          <Link href="/settings" className="text-slate-500 hover:text-slate-800 p-1.5 rounded-md">
            <Settings className="w-4 h-4" />
          </Link>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 text-xs text-slate-700 hover:text-red-700 hover:bg-red-50 py-2 rounded-md transition-colors font-semibold"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
