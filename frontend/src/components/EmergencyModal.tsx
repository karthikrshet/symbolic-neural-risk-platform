'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, MapPin, Phone, X } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CALL = 'w-full text-white font-bold text-sm py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors';

/** Only shows numbers to call. It must never look as if help is on its way, because this app cannot send any. */
export function EmergencyModal({ isOpen, onClose }: EmergencyModalProps) {
  const { user } = useAuth();
  const [position, setPosition] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPosition(`${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`),
      () => setPosition(null),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="emergency-title" className="bg-white rounded-xl shadow-2xl border border-red-200 max-w-lg w-full overflow-hidden">
        <div className="bg-red-600 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <h3 id="emergency-title" className="font-bold text-base">In danger? Call now</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-red-100 hover:text-white p-1 rounded-md">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-800 font-semibold">This app does not contact anybody for you. You have to call.</p>
          <a href="tel:112" className={`${CALL} bg-red-600 hover:bg-red-700`}>
            <Phone className="w-4 h-4" /> Call 112 (India, Europe)
          </a>
          <a href="tel:911" className={`${CALL} bg-red-600 hover:bg-red-700`}>
            <Phone className="w-4 h-4" /> Call 911 (USA, Canada)
          </a>
          {user?.emergency_contact_phone && (
            <a href={`tel:${user.emergency_contact_phone}`} className={`${CALL} bg-slate-800 hover:bg-slate-900`}>
              <Phone className="w-4 h-4" /> Call {user.emergency_contact_name || 'my contact'}
            </a>
          )}
          {position && (
            <p className="text-xs text-slate-600 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-600" /> To read out on the phone: {position}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
