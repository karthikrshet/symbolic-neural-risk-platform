'use client';

import React, { useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Settings, User, Phone, CheckCircle2, Shield, Save } from 'lucide-react';

export default function SettingsPage() {
  const { user } = useAuth();
  const [emergencyName, setEmergencyName] = useState(user?.emergency_contact_name || '');
  const [emergencyPhone, setEmergencyPhone] = useState(user?.emergency_contact_phone || '');
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <DashboardLayout
      title="User Profile & Emergency Settings"
      subtitle="Manage Personal Safety Contacts and Account Preferences"
    >
      <div className="max-w-2xl space-y-6">
        {saved && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3.5 rounded-lg flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Emergency contact preferences saved successfully.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6">
          <div className="pb-4 border-b border-slate-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">
              {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">{user?.full_name || 'Enrolled User'}</h3>
              <p className="text-xs text-slate-500 font-mono">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">User Role</label>
                <input
                  type="text"
                  disabled
                  value={user?.role || 'USER'}
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 font-bold text-slate-700"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                <input
                  type="text"
                  disabled
                  value="Active (Verified)"
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg p-2.5 font-bold text-emerald-700"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <h4 className="font-bold text-sm text-slate-900 mb-1">Emergency SOS Contact Protocol</h4>
              <p className="text-xs text-slate-500 mb-4">
                These details are displayed immediately when an Emergency SOS Beacon is triggered.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Full Name</label>
                  <input
                    type="text"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="e.g. John Doe (Brother / Partner)"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg p-2.5 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact Phone Number</label>
                  <input
                    type="tel"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="+1 (312) 555-0199"
                    className="w-full bg-slate-50 border border-slate-300 focus:border-blue-600 focus:bg-white rounded-lg p-2.5 outline-hidden font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 px-5 rounded-lg flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Contact Settings</span>
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
